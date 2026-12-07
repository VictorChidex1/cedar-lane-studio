import { db } from "../../shared/firebase.js";

export type ScheduleException = {
  id: string;
  staffId: string;
  date: string;
  type: string;
  startAtMs?: number;
  endAtMs?: number;
};

/** Full-day exceptions have no time bounds; partial ones block a window. */
export function isFullDayException(exception: ScheduleException): boolean {
  return exception.startAtMs === undefined || exception.endAtMs === undefined;
}

export async function listExceptions(
  staffId: string,
  fromDate: string,
  toDate: string,
): Promise<ScheduleException[]> {
  const snapshot = await db
    .collection("scheduleExceptions")
    .where("staffId", "==", staffId)
    .where("date", ">=", fromDate)
    .where("date", "<=", toDate)
    .get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      staffId: String(data.staffId ?? ""),
      date: String(data.date ?? ""),
      type: String(data.type ?? ""),
      startAtMs: data.startAt?.toMillis(),
      endAtMs: data.endAt?.toMillis(),
    };
  });
}
