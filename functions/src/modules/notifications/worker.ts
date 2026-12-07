import { FieldValue } from "firebase-admin/firestore";
import { logger } from "firebase-functions/logger";
import { db } from "../../shared/firebase.js";
import {
  MAX_NOTIFICATION_ATTEMPTS,
  toNotificationJob,
  type NotificationJob,
} from "./jobs.js";
import { getNotificationProvider, type NotificationProvider } from "./provider.js";

export type NotificationOutcome = "sent" | "failed" | "skipped";

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Claims a pending job and attempts delivery with a bounded retry budget.
 *
 * The status guard makes redelivered events idempotent: a job that is already
 * processing, sent or failed is skipped rather than sent twice.
 */
export async function processNotificationJob(
  jobId: string,
  options: {
    provider?: NotificationProvider;
    retryDelayMs?: number;
  } = {},
): Promise<NotificationOutcome> {
  const provider = options.provider ?? getNotificationProvider();
  const retryDelayMs = options.retryDelayMs ?? 200;
  const ref = db.doc(`notificationJobs/${jobId}`);

  for (let attempt = 1; attempt <= MAX_NOTIFICATION_ATTEMPTS; attempt += 1) {
    const claimed = await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);
      if (!snapshot.exists) return undefined;
      if (snapshot.data()?.status !== "pending") return undefined;

      transaction.update(ref, {
        status: "processing",
        attempts: attempt,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return toNotificationJob(snapshot.id, snapshot.data() ?? {});
    });

    if (!claimed) return "skipped";

    try {
      await provider.send(claimed);
      await ref.update({
        status: "sent",
        lastError: FieldValue.delete(),
        processedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      logger.info("notification.sent", {
        jobId,
        provider: provider.name,
        attempts: attempt,
        type: claimed.type,
      });
      return "sent";
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (attempt >= MAX_NOTIFICATION_ATTEMPTS) {
        await ref.update({
          status: "failed",
          lastError: message,
          updatedAt: FieldValue.serverTimestamp(),
        });
        logger.error("notification.failed", {
          jobId,
          provider: provider.name,
          attempts: attempt,
          type: claimed.type,
          error: message,
        });
        return "failed";
      }

      await ref.update({
        status: "pending",
        lastError: message,
        updatedAt: FieldValue.serverTimestamp(),
      });
      logger.warn("notification.retrying", {
        jobId,
        attempt,
        error: message,
      });
      await delay(retryDelayMs * attempt);
    }
  }

  return "failed";
}

export type { NotificationJob };
