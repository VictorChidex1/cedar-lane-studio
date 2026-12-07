import { FieldValue, type Transaction } from "firebase-admin/firestore";
import { db } from "../../shared/firebase.js";

export type NotificationJobType =
  | "booking_confirmed"
  | "booking_cancelled"
  | "booking_reassigned";

/**
 * The job document is the handoff to the async notification worker (Phase 7).
 * It is written inside the booking/cancellation transaction so it can never
 * diverge from the appointment, but delivery never blocks the transaction.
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
