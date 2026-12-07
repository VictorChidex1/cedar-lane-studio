import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";
import {
  toNotificationJob,
  type NotificationJob,
} from "../notifications/jobs.js";
import { processNotificationJob } from "../notifications/worker.js";
import { getCustomerIdentities } from "../users/service.js";

export type AdminNotificationJob = {
  id: string;
  type: string;
  status: string;
  attempts: number;
  lastError?: string;
  createdAt?: string;
  processedAt?: string;
  appointmentId: string;
  serviceName: string;
  staffName: string;
  customerName: string;
  customerEmail: string;
  startAt?: string;
};

/** Adds appointment and customer context to raw job documents. */
async function hydrate(jobs: NotificationJob[]): Promise<AdminNotificationJob[]> {
  const appointmentIds = Array.from(
    new Set(jobs.map((job) => job.appointmentId).filter(Boolean)),
  );
  const appointmentDocs =
    appointmentIds.length > 0
      ? await db.getAll(...appointmentIds.map((id) => db.doc(`appointments/${id}`)))
      : [];
  const appointments = new Map(
    appointmentDocs
      .filter((snapshot) => snapshot.exists)
      .map((snapshot) => [snapshot.id, snapshot.data() ?? {}]),
  );

  const identities = await getCustomerIdentities(jobs.map((job) => job.recipientId));

  return jobs.map((job) => {
    const appointment = appointments.get(job.appointmentId);
    const identity = identities.get(job.recipientId);
    const start = appointment?.startAt as Timestamp | undefined;

    return {
      id: job.id,
      type: job.type,
      status: job.status,
      attempts: job.attempts,
      lastError: job.lastError,
      createdAt: job.createdAt?.toDate().toISOString(),
      processedAt: job.processedAt?.toDate().toISOString(),
      appointmentId: job.appointmentId,
      serviceName: String(
        (appointment?.serviceSnapshot as { name?: string } | undefined)?.name ?? "",
      ),
      staffName: String(
        (appointment?.staffSnapshot as { name?: string } | undefined)?.name ?? "",
      ),
      customerName: identity?.name ?? "",
      customerEmail: identity?.email ?? "",
      startAt: start?.toDate().toISOString(),
    };
  });
}

export async function adminListNotificationJobs(input: {
  status?: string;
  limit?: number;
  appointmentId?: string;
}): Promise<AdminNotificationJob[]> {
  const limit = Math.min(Math.max(Number(input.limit ?? 100), 1), 200);

  const snapshot = input.appointmentId
    ? await db
        .collection("notificationJobs")
        .where("appointmentId", "==", input.appointmentId)
        .limit(50)
        .get()
    : await db
        .collection("notificationJobs")
        .orderBy("createdAt", "desc")
        .limit(limit)
        .get();

  const jobs = snapshot.docs
    .map((doc) => toNotificationJob(doc.id, doc.data()))
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));

  const filtered = input.status
    ? jobs.filter((job) => job.status === input.status)
    : jobs;

  return hydrate(filtered);
}

export async function adminRetryNotificationJob(jobId: string): Promise<{
  outcome: string;
  notification: AdminNotificationJob;
}> {
  if (!jobId) {
    throw new BookingError("invalid-argument", "A notification is required.");
  }

  const ref = db.doc(`notificationJobs/${jobId}`);
  const snapshot = await ref.get();
  if (!snapshot.exists) {
    throw new BookingError("not-found", "That notification could not be found.");
  }

  const job = toNotificationJob(snapshot.id, snapshot.data() ?? {});
  if (job.status === "sent") {
    throw new BookingError("failed-precondition", "That notification was already delivered.");
  }
  if (job.status === "processing") {
    throw new BookingError(
      "failed-precondition",
      "That notification is being delivered right now.",
    );
  }

  await db.runTransaction(async (transaction) => {
    const current = await transaction.get(ref);
    if (!current.exists) {
      throw new BookingError("not-found", "That notification could not be found.");
    }
    if (current.data()?.status !== job.status) {
      throw new BookingError(
        "failed-precondition",
        "That notification changed state. Refresh and try again.",
      );
    }

    transaction.update(ref, {
      status: "pending",
      attempts: 0,
      lastError: FieldValue.delete(),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  const outcome = await processNotificationJob(jobId);
  const after = await ref.get();
  const [notification] = await hydrate([
    toNotificationJob(after.id, after.data() ?? {}),
  ]);

  return { outcome, notification };
}
