import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { SLOT_STEP_MINUTES, STUDIO_TIME_ZONE } from "../../config/booking.js";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";
import { addDays, compareDateKeys, toDateKey, zonedTimeToDate } from "../../shared/time.js";

export const EXCEPTION_TYPES = [
  "annual-leave",
  "sick-leave",
  "public-holiday",
  "unavailable",
  "modified-hours",
] as const;

export type ExceptionType = (typeof EXCEPTION_TYPES)[number];

export type ScheduleExceptionDto = {
  id: string;
  staffId: string;
  staffName: string;
  date: string;
  type: string;
  startAt?: string;
  endAt?: string;
  isFullDay: boolean;
};

export type ScheduleExceptionInput = {
  staffId: string;
  type: string;
  fromDate: string;
  toDate?: string;
  startTime?: string;
  endTime?: string;
};

const MAX_RANGE_DAYS = 31;

function parseClock(value: string, field: string): number {
  if (!/^\d{2}:\d{2}$/.test(value)) {
    throw new BookingError("invalid-argument", `${field} must use HH:MM.`);
  }
  const [hour, minute] = value.split(":").map(Number);
  if (hour > 23 || minute > 59) {
    throw new BookingError("invalid-argument", `${field} is not a valid time.`);
  }
  const total = hour * 60 + minute;
  if (total % SLOT_STEP_MINUTES !== 0) {
    throw new BookingError("invalid-argument", `${field} must use ${SLOT_STEP_MINUTES}-minute steps.`);
  }
  return total;
}

function toDto(
  id: string,
  data: Record<string, unknown>,
  staffNames: Map<string, string>,
): ScheduleExceptionDto {
  const start = data.startAt as Timestamp | undefined;
  const end = data.endAt as Timestamp | undefined;
  const staffId = String(data.staffId ?? "");
  return {
    id,
    staffId,
    staffName: staffNames.get(staffId) ?? "Unknown",
    date: String(data.date ?? ""),
    type: String(data.type ?? ""),
    startAt: start?.toDate().toISOString(),
    endAt: end?.toDate().toISOString(),
    isFullDay: !start || !end,
  };
}

async function staffNameMap(): Promise<Map<string, string>> {
  const snapshot = await db.collection("staff").get();
  return new Map(snapshot.docs.map((doc) => [doc.id, String(doc.data().name ?? "")]));
}

export async function adminListExceptions(input: {
  staffId?: string;
  fromDate?: string;
  toDate?: string;
}): Promise<ScheduleExceptionDto[]> {
  const today = toDateKey(new Date(), STUDIO_TIME_ZONE);
  const fromDate = input.fromDate ?? today;
  const toDate = input.toDate ?? addDays(fromDate, 89);

  let query = db
    .collection("scheduleExceptions")
    .where("date", ">=", fromDate)
    .where("date", "<=", toDate);

  if (input.staffId) {
    query = db
      .collection("scheduleExceptions")
      .where("staffId", "==", input.staffId)
      .where("date", ">=", fromDate)
      .where("date", "<=", toDate);
  }

  const snapshot = await query.get();
  const names = await staffNameMap();

  return snapshot.docs
    .map((doc) => toDto(doc.id, doc.data(), names))
    .sort((a, b) =>
      a.date === b.date ? a.staffName.localeCompare(b.staffName) : a.date.localeCompare(b.date),
    );
}

export async function saveExceptions(
  input: ScheduleExceptionInput,
): Promise<ScheduleExceptionDto[]> {
  if (!input.staffId) {
    throw new BookingError("invalid-argument", "A team member is required.");
  }
  if (!EXCEPTION_TYPES.includes(input.type as ExceptionType)) {
    throw new BookingError("invalid-argument", "Choose a valid exception type.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.fromDate)) {
    throw new BookingError("invalid-argument", "Start date must use YYYY-MM-DD.");
  }

  const toDate = input.toDate ?? input.fromDate;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
    throw new BookingError("invalid-argument", "End date must use YYYY-MM-DD.");
  }
  if (compareDateKeys(input.fromDate, toDate) > 0) {
    throw new BookingError("invalid-argument", "The end date must not be before the start date.");
  }

  const days =
    (Date.parse(`${toDate}T00:00:00Z`) - Date.parse(`${input.fromDate}T00:00:00Z`)) / 86400000 + 1;
  if (days > MAX_RANGE_DAYS) {
    throw new BookingError("invalid-argument", `Add at most ${MAX_RANGE_DAYS} days at a time.`);
  }

  const staffDoc = await db.doc(`staff/${input.staffId}`).get();
  if (!staffDoc.exists) {
    throw new BookingError("not-found", "That team member could not be found.");
  }

  const hasStart = Boolean(input.startTime);
  const hasEnd = Boolean(input.endTime);
  if (hasStart !== hasEnd) {
    throw new BookingError("invalid-argument", "Provide both a start and an end time, or neither.");
  }

  const startMinute = hasStart ? parseClock(input.startTime as string, "Start time") : undefined;
  const endMinute = hasEnd ? parseClock(input.endTime as string, "End time") : undefined;
  if (startMinute !== undefined && endMinute !== undefined && startMinute >= endMinute) {
    throw new BookingError("invalid-argument", "The end time must be after the start time.");
  }

  const names = await staffNameMap();
  const staffName = names.get(input.staffId) ?? "Unknown";
  const batch = db.batch();
  const created: ScheduleExceptionDto[] = [];

  for (let offset = 0; offset < days; offset += 1) {
    const date = addDays(input.fromDate, offset);
    const id =
      `exc_${input.staffId}_${date}_${input.type}` +
      (startMinute !== undefined ? `_${startMinute}` : "");

    const startAt =
      startMinute !== undefined
        ? zonedTimeToDate(date, startMinute, STUDIO_TIME_ZONE)
        : undefined;
    const endAt =
      endMinute !== undefined
        ? zonedTimeToDate(date, endMinute, STUDIO_TIME_ZONE)
        : undefined;

    batch.set(db.doc(`scheduleExceptions/${id}`), {
      staffId: input.staffId,
      date,
      type: input.type,
      ...(startAt && endAt
        ? { startAt: Timestamp.fromDate(startAt), endAt: Timestamp.fromDate(endAt) }
        : {}),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    created.push({
      id,
      staffId: input.staffId,
      staffName,
      date,
      type: input.type,
      isFullDay: startAt === undefined,
      ...(startAt && endAt
        ? { startAt: startAt.toISOString(), endAt: endAt.toISOString() }
        : {}),
    });
  }

  await batch.commit();
  return created;
}

export async function deleteException(exceptionId: string): Promise<{ id: string }> {
  if (!exceptionId) {
    throw new BookingError("invalid-argument", "An exception is required.");
  }
  const ref = db.doc(`scheduleExceptions/${exceptionId}`);
  if (!(await ref.get()).exists) {
    throw new BookingError("not-found", "That exception could not be found.");
  }
  await ref.delete();
  return { id: exceptionId };
}
