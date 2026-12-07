import {
  FieldValue,
  type Timestamp,
  type Transaction,
} from "firebase-admin/firestore";
import { db } from "../../shared/firebase.js";

export type NotificationJobType =
  | "booking_confirmed"
  | "booking_cancelled"
  | "booking_reassigned";

export type NotificationStatus = "pending" | "processing" | "sent" | "failed";

export type NotificationJob = {
  id: string;
  appointmentId: string;
  recipientId: string;
  type: NotificationJobType;
  status: NotificationStatus;
  attempts: number;
  lastError?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  processedAt?: Timestamp;
};

/** A bounded retry budget: three attempts, then the job is marked failed. */
export const MAX_NOTIFICATION_ATTEMPTS = 3;

export function toNotificationJob(
  id: string,
  data: Record<string, unknown>,
): NotificationJob {
  return {
    id,
    appointmentId: String(data.appointmentId ?? ""),
    recipientId: String(data.recipientId ?? ""),
    type: (data.type as NotificationJobType) ?? "booking_confirmed",
    status: (data.status as NotificationStatus) ?? "pending",
    attempts: Number(data.attempts ?? 0),
    lastError:
      typeof data.lastError === "string" ? data.lastError : undefined,
    createdAt: data.createdAt as Timestamp | undefined,
    updatedAt: data.updatedAt as Timestamp | undefined,
    processedAt: data.processedAt as Timestamp | undefined,
  };
}

export async function getNotificationJob(
  jobId: string,
): Promise<NotificationJob | undefined> {
  const snapshot = await db.doc(`notificationJobs/${jobId}`).get();
  if (!snapshot.exists) return undefined;
  return toNotificationJob(snapshot.id, snapshot.data() ?? {});
}

/**
 * The job document is the handoff to the worker. It is written inside the
 * booking/cancellation transaction so it can never diverge from the appointment,
 * but delivery never blocks the transaction.
 */
export function createNotificationJob(
  transaction: Transaction,
  input: {
    appointmentId: string;
    recipientId: string;
    type: NotificationJobType;
  },
): string {
  const ref = db.collection("notificationJobs").doc();
  transaction.create(ref, {
    appointmentId: input.appointmentId,
    recipientId: input.recipientId,
    type: input.type,
    status: "pending",
    attempts: 0,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return ref.id;
}
