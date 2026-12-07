import { Timestamp } from "firebase-admin/firestore";
import {
  AVAILABILITY_DEFAULT_DAYS,
  BOOKING_WINDOW_DAYS,
  MAX_AVAILABILITY_RANGE_DAYS,
  MINIMUM_NOTICE_MINUTES,
  SLOT_STEP_MINUTES,
  SLOT_STEP_MS,
  STUDIO_TIME_ZONE,
} from "../../config/booking.js";
import { BookingError } from "../../shared/errors.js";
import { db } from "../../shared/firebase.js";
import {
  addDays,
  compareDateKeys,
  startOfZonedDay,
  toDateKey,
  zonedTimeToDate,
} from "../../shared/time.js";
import { requiredIntervals } from "../reservations/id.js";
import {
  isFullDayException,
  listExceptions,
  type ScheduleException,
} from "../schedules/repository.js";
import { getService } from "../services/repository.js";
import { getStaff, isQualified, workingHoursFor, type WorkingHours } from "../staff/repository.js";

export type AvailabilitySlot = { startAt: string; endAt: string };

export type AvailabilityDay = {
  date: string;
  slots: AvailabilitySlot[];
};

export type AvailabilityResult = {
  timeZone: string;
  days: AvailabilityDay[];
};

export type AvailabilityInput = {
  serviceId: string;
  staffId: string;
  fromDate?: string;
  toDate?: string;
};

function overlapsBreak(
  startMinute: number,
  endMinute: number,
  hours: WorkingHours,
): boolean {
  if (hours.breakStartMinute === undefined || hours.breakEndMinute === undefined) {
    return false;
  }
  return startMinute < hours.breakEndMinute && endMinute > hours.breakStartMinute;
}

function exceptionBlocks(
  exceptions: ScheduleException[],
  slotStartMs: number,
  slotEndMs: number,
): boolean {
  return exceptions.some((exception) => {
    if (isFullDayException(exception)) return true;
    return slotStartMs < (exception.endAtMs as number) && slotEndMs > (exception.startAtMs as number);
  });
}

function assertDateKey(value: string, field: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BookingError("invalid-argument", `${field} must use YYYY-MM-DD.`);
  }
}

export async function getAvailability(
  input: AvailabilityInput,
  now: Date = new Date(),
): Promise<AvailabilityResult> {
  if (!input.serviceId || !input.staffId) {
    throw new BookingError("invalid-argument", "A service and staff member are required.");
  }

  const [service, staff] = await Promise.all([
    getService(input.serviceId),
    getStaff(input.staffId),
  ]);

  if (!service || !service.isActive) {
    throw new BookingError("not-found", "That service is not available.");
  }
  if (!staff || !staff.isActive) {
    throw new BookingError("not-found", "That team member is not available.");
  }
  if (!isQualified(staff, service.id)) {
    throw new BookingError("failed-precondition", "That team member does not offer this service.");
  }

  const today = toDateKey(now, STUDIO_TIME_ZONE);
  const lastBookable = addDays(today, BOOKING_WINDOW_DAYS - 1);

  const fromDate = input.fromDate ?? today;
  const toDate = input.toDate ?? addDays(fromDate, AVAILABILITY_DEFAULT_DAYS - 1);
  assertDateKey(fromDate, "fromDate");
  assertDateKey(toDate, "toDate");

  if (compareDateKeys(fromDate, toDate) > 0) {
    throw new BookingError("invalid-argument", "fromDate must not be after toDate.");
  }
  if (compareDateKeys(fromDate, lastBookable) > 0) {
    return { timeZone: STUDIO_TIME_ZONE, days: [] };
  }

  const clampedTo = compareDateKeys(toDate, lastBookable) > 0 ? lastBookable : toDate;
  const rangeDays =
    (Date.parse(`${clampedTo}T00:00:00Z`) - Date.parse(`${fromDate}T00:00:00Z`)) / 86400000 + 1;
  const effectiveTo =
    rangeDays > MAX_AVAILABILITY_RANGE_DAYS
      ? addDays(fromDate, MAX_AVAILABILITY_RANGE_DAYS - 1)
      : clampedTo;

  const rangeStart = startOfZonedDay(fromDate, STUDIO_TIME_ZONE);
  const rangeEnd = startOfZonedDay(addDays(effectiveTo, 1), STUDIO_TIME_ZONE);

  const [reservationSnapshot, exceptions] = await Promise.all([
    db
      .collection("reservations")
      .where("staffId", "==", staff.id)
      .where("slotStart", ">=", Timestamp.fromDate(rangeStart))
      .where("slotStart", "<", Timestamp.fromDate(rangeEnd))
      .get(),
    listExceptions(staff.id, fromDate, effectiveTo),
  ]);

  const busy = new Set<number>(
    reservationSnapshot.docs.map((doc) => (doc.data().slotStart as Timestamp).toMillis()),
  );
  const earliestStart = now.getTime() + MINIMUM_NOTICE_MINUTES * 60000;
  const durationMs = service.durationMinutes * 60000;

  const days: AvailabilityDay[] = [];
  for (let offset = 0; ; offset += 1) {
    const date = addDays(fromDate, offset);
    if (compareDateKeys(date, effectiveTo) > 0) break;

    const dayExceptions = exceptions.filter((exception) => exception.date === date);
    if (dayExceptions.some(isFullDayException)) {
      days.push({ date, slots: [] });
      continue;
    }

    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const hours = workingHoursFor(staff, weekday);
    if (!hours) {
      days.push({ date, slots: [] });
      continue;
    }

    const slots: AvailabilitySlot[] = [];
    for (
      let minute = hours.startMinute;
      minute + service.durationMinutes <= hours.endMinute;
      minute += SLOT_STEP_MINUTES
    ) {
      if (overlapsBreak(minute, minute + service.durationMinutes, hours)) continue;

      const start = zonedTimeToDate(date, minute, STUDIO_TIME_ZONE);
      const startMs = start.getTime();
      if (startMs < earliestStart) continue;

      const endMs = startMs + durationMs;
      if (exceptionBlocks(dayExceptions, startMs, endMs)) continue;

      const intervals = requiredIntervals(startMs, endMs, SLOT_STEP_MS);
      if (intervals.some((interval) => busy.has(interval))) continue;

      slots.push({
        startAt: start.toISOString(),
        endAt: new Date(endMs).toISOString(),
      });
    }

    days.push({ date, slots });
  }

  return { timeZone: STUDIO_TIME_ZONE, days };
}
