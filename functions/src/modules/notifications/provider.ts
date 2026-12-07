import { logger } from "firebase-functions/logger";
import type { NotificationJob } from "./jobs.js";

export type NotificationProvider = {
  name: string;
  send(job: NotificationJob): Promise<void>;
};

/**
 * Development provider: writes the notification to Cloud Logging and succeeds.
 * No credentials, no external calls. Swapping in an email/SMS provider means
 * implementing this interface and returning it from `getNotificationProvider`.
 */
export const logNotificationProvider: NotificationProvider = {
  name: "log",
  async send(job) {
    logger.info("notification.delivered", {
      provider: "log",
      jobId: job.id,
      type: job.type,
      appointmentId: job.appointmentId,
      recipientId: job.recipientId,
    });
  },
};

export function getNotificationProvider(): NotificationProvider {
  return logNotificationProvider;
}
