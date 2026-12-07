import { FieldValue } from "firebase-admin/firestore";
import { SLOT_STEP_MINUTES } from "../../config/booking.js";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";
import type { WorkingHours } from "../staff/repository.js";

const CLOSED: WorkingHours = { isWorking: false, startMinute: 0, endMinute: 0 };

export type ScheduleDto = {
  staffId: string;
  name: string;
  isActive: boolean;
  workingHours: Record<string, WorkingHours>;
};

export type WorkingHoursInput = Record<string, WorkingHours>;

function normalise(hours: Record<string, WorkingHours> | undefined): WorkingHoursInput {
  const result: WorkingHoursInput = {};
  for (let weekday = 0; weekday < 7; weekday += 1) {
    const value = hours?.[String(weekday)];
    result[String(weekday)] = value?.isWorking
      ? {
          isWorking: true,
          startMinute: Number(value.startMinute ?? 0),
          endMinute: Number(value.endMinute ?? 0),
          ...(value.breakStartMinute !== undefined && value.breakEndMinute !== undefined
            ? {
                breakStartMinute: Number(value.breakStartMinute),
                breakEndMinute: Number(value.breakEndMinute),
              }
            : {}),
        }
      : { ...CLOSED };
  }
  return result;
}

function validateMinute(value: unknown, field: string): number {
  const minute = Number(value);
  if (!Number.isInteger(minute) || minute < 0 || minute > 1440) {
    throw new BookingError("invalid-argument", `${field} must be a time between 00:00 and 24:00.`);
  }
  if (minute % SLOT_STEP_MINUTES !== 0) {
    throw new BookingError("invalid-argument", `${field} must use ${SLOT_STEP_MINUTES}-minute steps.`);
  }
  return minute;
}

function validateWeek(hours: WorkingHoursInput): WorkingHoursInput {
  const result = normalise(hours);

  for (let weekday = 0; weekday < 7; weekday += 1) {
    const day = result[String(weekday)];
    if (!day.isWorking) continue;

    const start = validateMinute(day.startMinute, "Start time");
    const end = validateMinute(day.endMinute, "End time");
    if (start >= end) {
      throw new BookingError("invalid-argument", "Each working day must end after it starts.");
    }

    const hasBreakStart = day.breakStartMinute !== undefined;
    const hasBreakEnd = day.breakEndMinute !== undefined;
    if (hasBreakStart !== hasBreakEnd) {
      throw new BookingError("invalid-argument", "A break needs both a start and an end.");
    }
    if (hasBreakStart && hasBreakEnd) {
      const breakStart = validateMinute(day.breakStartMinute, "Break start");
      const breakEnd = validateMinute(day.breakEndMinute, "Break end");
      if (breakStart >= breakEnd) {
        throw new BookingError("invalid-argument", "A break must end after it starts.");
      }
      if (breakStart < start || breakEnd > end) {
        throw new BookingError("invalid-argument", "A break must sit inside working hours.");
      }
      result[String(weekday)] = {
        isWorking: true,
        startMinute: start,
        endMinute: end,
        breakStartMinute: breakStart,
        breakEndMinute: breakEnd,
      };
    } else {
      result[String(weekday)] = { isWorking: true, startMinute: start, endMinute: end };
    }
  }

  return result;
}

export async function adminListSchedules(): Promise<ScheduleDto[]> {
  const snapshot = await db.collection("staff").get();
  return snapshot.docs
    .map((doc) => {
      const data = doc.data();
      return {
        staffId: doc.id,
        name: String(data.name ?? ""),
        isActive: data.isActive === true,
        workingHours: normalise(data.workingHours as Record<string, WorkingHours> | undefined),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function saveWorkingHours(
  staffId: string,
  hours: WorkingHoursInput,
): Promise<ScheduleDto> {
  if (!staffId) {
    throw new BookingError("invalid-argument", "A team member is required.");
  }
  const ref = db.doc(`staff/${staffId}`);
  const snapshot = await ref.get();
  if (!snapshot.exists) {
    throw new BookingError("not-found", "That team member could not be found.");
  }

  const validated = validateWeek(hours ?? {});
  await ref.update({
    workingHours: validated,
    updatedAt: FieldValue.serverTimestamp(),
  });

  const data = snapshot.data() ?? {};
  return {
    staffId: ref.id,
    name: String(data.name ?? ""),
    isActive: data.isActive === true,
    workingHours: validated,
  };
}
