import {
  FieldValue,
  Timestamp,
  type DocumentData,
  type DocumentReference,
} from "firebase-admin/firestore";
import {
  APPOINTMENTS_PAGE_LIMIT,
  BOOKING_WINDOW_DAYS,
  CUSTOMER_CANCELLATION_CUTOFF_MINUTES,
  MINIMUM_NOTICE_MINUTES,
  SLOT_STEP_MINUTES,
  SLOT_STEP_MS,
  STUDIO_TIME_ZONE,
} from "../../config/booking.js";
import { BookingError } from "../../shared/errors.js";
import { db } from "../../shared/firebase.js";
import { addDays, getZonedParts, toDateKey } from "../../shared/time.js";
import { createNotificationJob } from "../notifications/jobs.js";
import { requiredIntervals, reservationId } from "../reservations/id.js";
import { isFullDayException } from "../schedules/repository.js";
import { serviceRef, toServiceRecord } from "../services/repository.js";
import {
  isQualified,
  staffRef,
  toStaffRecord,
  workingHoursFor,
  type StaffRecord,
  type WorkingHours,
} from "../staff/repository.js";

export type AppointmentStatus = "confirmed" | "cancelled" | "completed";

export type AppointmentDto = {
  id: string;
  customerId: string;
  staffId: string;
  serviceId: string;
  startAt: string;
  endAt: string;
  status: AppointmentStatus;
  service: {
    name: string;
    durationMinutes: number;
    price: { amount: number; currencyCode: string };
    imageUrl: string;
    imageAlt: string;
  };
  staff: { name: string; role: string };
  canCancel: boolean;
  cancellationDeadline: string;
  timeZone: string;
};

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

function toDto(id: string, data: DocumentData, now: Date): AppointmentDto {
  const start = (data.startAt as Timestamp).toDate();
  const end = (data.endAt as Timestamp).toDate();
  const status = data.status as AppointmentStatus;
  const snapshot = (data.serviceSnapshot ?? {}) as Partial<AppointmentDto["service"]>;
  const staffSnapshot = (data.staffSnapshot ?? {}) as AppointmentDto["staff"];
  const deadline =
    start.getTime() - CUSTOMER_CANCELLATION_CUTOFF_MINUTES * 60000;

  return {
    id,
    customerId: String(data.customerId ?? ""),
    staffId: String(data.staffId ?? ""),
    serviceId: String(data.serviceId ?? ""),
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    status,
    service: {
      name: String(snapshot.name ?? ""),
      durationMinutes: Number(snapshot.durationMinutes ?? 0),
      price: {
        amount: Number(snapshot.price?.amount ?? 0),
        currencyCode: String(snapshot.price?.currencyCode ?? "USD"),
      },
      imageUrl: String(snapshot.imageUrl ?? ""),
      imageAlt: String(snapshot.imageAlt ?? ""),
    },
    staff: staffSnapshot,
    canCancel: status === "confirmed" && now.getTime() <= deadline,
    cancellationDeadline: new Date(deadline).toISOString(),
    timeZone: STUDIO_TIME_ZONE,
  };
}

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

function assertBookableWindow(start: Date, now: Date): void {
  if (Number.isNaN(start.getTime())) {
    throw new BookingError("invalid-argument", "A valid start time is required.");
  }

  const dateKey = toDateKey(start, STUDIO_TIME_ZONE);
  const today = toDateKey(now, STUDIO_TIME_ZONE);
  const lastBookable = addDays(today, BOOKING_WINDOW_DAYS - 1);

  if (dateKey < today || dateKey > lastBookable) {
    throw new BookingError(
      "failed-precondition",
      `Appointments can be booked up to ${BOOKING_WINDOW_DAYS} days ahead.`,
    );
  }
  if (start.getTime() < now.getTime() + MINIMUM_NOTICE_MINUTES * 60000) {
    throw new BookingError(
      "failed-precondition",
      `Appointments need at least ${MINIMUM_NOTICE_MINUTES / 60} hours' notice.`,
    );
  }
}

function assertWithinWorkingHours(
  staff: StaffRecord,
  durationMinutes: number,
  start: Date,
): void {
  const parts = getZonedParts(start, STUDIO_TIME_ZONE);
  const startMinute = parts.hour * 60 + parts.minute;
  const endMinute = startMinute + durationMinutes;

  if (parts.minute % SLOT_STEP_MINUTES !== 0) {
    throw new BookingError(
      "invalid-argument",
      `Start times use ${SLOT_STEP_MINUTES}-minute steps.`,
    );
  }

  const hours = workingHoursFor(staff, parts.weekday);
  if (!hours) {
    throw new BookingError("failed-precondition", "The studio is closed at that time.");
  }
  if (startMinute < hours.startMinute || endMinute > hours.endMinute) {
    throw new BookingError(
      "failed-precondition",
      "That appointment falls outside working hours.",
    );
  }
  if (overlapsBreak(startMinute, endMinute, hours)) {
    throw new BookingError("failed-precondition", "That time overlaps a scheduled break.");
  }
}

export async function createAppointment(
  input: {
    uid: string;
    serviceId: string;
    staffId: string;
    startAt: string;
    requestId?: string;
  },
  now: Date = new Date(),
): Promise<AppointmentDto> {
  if (!input.uid) {
    throw new BookingError("unauthenticated", "Sign in to book an appointment.");
  }
  if (!input.serviceId || !input.staffId || !input.startAt) {
    throw new BookingError(
      "invalid-argument",
      "A service, team member and start time are required.",
    );
  }
  if (input.requestId !== undefined && !REQUEST_ID_PATTERN.test(input.requestId)) {
    throw new BookingError("invalid-argument", "requestId is not valid.");
  }

  const start = new Date(input.startAt);
  assertBookableWindow(start, now);

  const appointmentRef = input.requestId
    ? db.collection("appointments").doc(`apt_${input.uid}_${input.requestId}`)
    : db.collection("appointments").doc();

  return db.runTransaction(async (transaction) => {
    const existing = await transaction.get(appointmentRef);
    if (existing.exists) {
      const data = existing.data() ?? {};
      if (data.customerId !== input.uid) {
        throw new BookingError("permission-denied", "That booking belongs to another account.");
      }
      // Idempotent replay of a request that already committed.
      return toDto(existing.id, data, now);
    }

    // Everything the booking depends on is read inside the transaction, so a
    // concurrent schedule or catalogue edit cannot be booked against stale data.
    const serviceDoc = await transaction.get(serviceRef(input.serviceId));
    const staffDoc = await transaction.get(staffRef(input.staffId));

    if (!serviceDoc.exists) {
      throw new BookingError("not-found", "That service is not available.");
    }
    if (!staffDoc.exists) {
      throw new BookingError("not-found", "That team member is not available.");
    }

    const service = toServiceRecord(serviceDoc.id, serviceDoc.data() ?? {});
    const staff = toStaffRecord(staffDoc.id, staffDoc.data() ?? {});

    if (!service.isActive) {
      throw new BookingError("not-found", "That service is not available.");
    }
    if (!staff.isActive) {
      throw new BookingError("not-found", "That team member is not available.");
    }
    if (!isQualified(staff, service.id)) {
      throw new BookingError(
        "failed-precondition",
        "That team member does not offer this service.",
      );
    }

    assertWithinWorkingHours(staff, service.durationMinutes, start);

    const endMs = start.getTime() + service.durationMinutes * 60000;
    const intervals = requiredIntervals(start.getTime(), endMs, SLOT_STEP_MS);
    const intervalRefs: DocumentReference[] = intervals.map((intervalStart) =>
      db.doc(`reservations/${reservationId(staff.id, intervalStart)}`),
    );
    const dateKey = toDateKey(start, STUDIO_TIME_ZONE);

    const exceptionQuery = db
      .collection("scheduleExceptions")
      .where("staffId", "==", staff.id)
      .where("date", "==", dateKey);
    const exceptionSnapshot = await transaction.get(exceptionQuery);
    for (const doc of exceptionSnapshot.docs) {
      const exception = doc.data();
      const startAt = exception.startAt as Timestamp | undefined;
      const endAt = exception.endAt as Timestamp | undefined;
      const fullDay = isFullDayException({
        id: doc.id,
        staffId: staff.id,
        date: dateKey,
        type: String(exception.type ?? ""),
        startAtMs: startAt?.toMillis(),
        endAtMs: endAt?.toMillis(),
      });
      const overlapsWindow =
        startAt !== undefined &&
        endAt !== undefined &&
        start.getTime() < endAt.toMillis() &&
        endMs > startAt.toMillis();

      if (fullDay || overlapsWindow) {
        throw new BookingError(
          "failed-precondition",
          "That team member is unavailable at that time.",
        );
      }
    }

    const reservationSnapshot = await transaction.getAll(...intervalRefs);
    if (reservationSnapshot.some((snapshot) => snapshot.exists)) {
      throw new BookingError(
        "unavailable",
        "That time was just booked. Choose another slot.",
      );
    }

    const serviceSnapshot = {
      name: service.name,
      durationMinutes: service.durationMinutes,
      price: service.price,
      imageUrl: service.imageUrl,
      imageAlt: service.imageAlt,
    };
    const staffSnapshot = { name: staff.name, role: staff.role };

    transaction.create(appointmentRef, {
      customerId: input.uid,
      staffId: staff.id,
      serviceId: service.id,
      startAt: Timestamp.fromDate(start),
      endAt: Timestamp.fromMillis(endMs),
      status: "confirmed",
      serviceSnapshot,
      staffSnapshot,
      reservationIds: intervals.map((intervalStart) => reservationId(staff.id, intervalStart)),
      requestId: input.requestId ?? null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    intervalRefs.forEach((ref, index) => {
      transaction.create(ref, {
        staffId: staff.id,
        appointmentId: appointmentRef.id,
        slotStart: Timestamp.fromMillis(intervals[index]),
        slotEnd: Timestamp.fromMillis(intervals[index] + SLOT_STEP_MS),
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    createNotificationJob(transaction, {
      appointmentId: appointmentRef.id,
      recipientId: input.uid,
      type: "booking_confirmed",
    });

    return toDto(
      appointmentRef.id,
      {
        customerId: input.uid,
        staffId: staff.id,
        serviceId: service.id,
        startAt: Timestamp.fromDate(start),
        endAt: Timestamp.fromMillis(endMs),
        status: "confirmed",
        serviceSnapshot,
        staffSnapshot,
      },
      now,
    );
  });
}

export async function listMyAppointments(
  uid: string,
  now: Date = new Date(),
): Promise<AppointmentDto[]> {
  if (!uid) {
    throw new BookingError("unauthenticated", "Sign in to view your appointments.");
  }

  const snapshot = await db
    .collection("appointments")
    .where("customerId", "==", uid)
    .orderBy("startAt", "desc")
    .limit(APPOINTMENTS_PAGE_LIMIT)
    .get();

  return snapshot.docs.map((doc) => toDto(doc.id, doc.data(), now));
}

export async function cancelAppointment(
  input: { uid: string; isAdmin: boolean; appointmentId: string },
  now: Date = new Date(),
): Promise<AppointmentDto> {
  if (!input.uid) {
    throw new BookingError("unauthenticated", "Sign in to cancel an appointment.");
  }
  if (!input.appointmentId) {
    throw new BookingError("invalid-argument", "An appointment is required.");
  }

  const appointmentRef = db.doc(`appointments/${input.appointmentId}`);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(appointmentRef);
    if (!snapshot.exists) {
      throw new BookingError("not-found", "That appointment could not be found.");
    }

    const data = snapshot.data() ?? {};
    const customerId = String(data.customerId ?? "");
    if (!input.isAdmin && customerId !== input.uid) {
      throw new BookingError("permission-denied", "That appointment belongs to another account.");
    }
    if (data.status !== "confirmed") {
      throw new BookingError("failed-precondition", "This appointment cannot be cancelled.");
    }

    const start = (data.startAt as Timestamp).toDate();
    const deadline = start.getTime() - CUSTOMER_CANCELLATION_CUTOFF_MINUTES * 60000;
    if (!input.isAdmin && now.getTime() > deadline) {
      throw new BookingError(
        "failed-precondition",
        `Appointments can be cancelled up to ${CUSTOMER_CANCELLATION_CUTOFF_MINUTES / 60} hours before the start time.`,
      );
    }

    const stored = Array.isArray(data.reservationIds)
      ? (data.reservationIds as string[])
      : requiredIntervals(
          start.getTime(),
          (data.endAt as Timestamp).toDate().getTime(),
          SLOT_STEP_MS,
        ).map((intervalStart) => reservationId(String(data.staffId ?? ""), intervalStart));

    for (const id of stored) {
      transaction.delete(db.doc(`reservations/${id}`));
    }

    transaction.update(appointmentRef, {
      status: "cancelled",
      cancelledAt: FieldValue.serverTimestamp(),
      cancelledBy: input.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });

    createNotificationJob(transaction, {
      appointmentId: appointmentRef.id,
      recipientId: customerId,
      type: "booking_cancelled",
    });

    return toDto(appointmentRef.id, { ...data, status: "cancelled" }, now);
  });
}

export async function reassignAppointment(
  input: { appointmentId: string; staffId: string; actorUid: string },
  now: Date = new Date(),
): Promise<AppointmentDto> {
  if (!input.appointmentId || !input.staffId) {
    throw new BookingError(
      "invalid-argument",
      "An appointment and a team member are required.",
    );
  }

  const appointmentRef = db.doc(`appointments/${input.appointmentId}`);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(appointmentRef);
    if (!snapshot.exists) {
      throw new BookingError("not-found", "That appointment could not be found.");
    }

    const data = snapshot.data() ?? {};
    if (data.status !== "confirmed") {
      throw new BookingError(
        "failed-precondition",
        "Only confirmed appointments can be reassigned.",
      );
    }

    const start = (data.startAt as Timestamp).toDate();
    if (start.getTime() <= now.getTime()) {
      throw new BookingError(
        "failed-precondition",
        "Past appointments cannot be reassigned.",
      );
    }
    const staffDoc = await transaction.get(staffRef(input.staffId));
    if (!staffDoc.exists) {
      throw new BookingError("not-found", "That team member is not available.");
    }
    const staff = toStaffRecord(staffDoc.id, staffDoc.data() ?? {});
    if (!staff.isActive || !staff.bookable) {
      throw new BookingError("not-found", "That team member is not available.");
    }

    if (String(data.staffId ?? "") === staff.id) {
      throw new BookingError(
        "invalid-argument",
        "That appointment is already assigned to this team member.",
      );
    }

    const serviceId = String(data.serviceId ?? "");
    if (!isQualified(staff, serviceId)) {
      throw new BookingError(
        "failed-precondition",
        "That team member does not offer this service.",
      );
    }

    const durationMinutes = Number(
      (data.serviceSnapshot as { durationMinutes?: number } | undefined)?.durationMinutes ?? 0,
    );
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      throw new BookingError("failed-precondition", "The appointment duration is missing.");
    }

    assertWithinWorkingHours(staff, durationMinutes, start);

    const endMs = start.getTime() + durationMinutes * 60000;
    const dateKey = toDateKey(start, STUDIO_TIME_ZONE);

    const exceptionQuery = db
      .collection("scheduleExceptions")
      .where("staffId", "==", staff.id)
      .where("date", "==", dateKey);
    const exceptionSnapshot = await transaction.get(exceptionQuery);

    for (const doc of exceptionSnapshot.docs) {
      const exception = doc.data();
      const startAt = exception.startAt as Timestamp | undefined;
      const endAt = exception.endAt as Timestamp | undefined;
      const fullDay = isFullDayException({
        id: doc.id,
        staffId: staff.id,
        date: dateKey,
        type: String(exception.type ?? ""),
        startAtMs: startAt?.toMillis(),
        endAtMs: endAt?.toMillis(),
      });
      const overlapsWindow =
        startAt !== undefined &&
        endAt !== undefined &&
        start.getTime() < endAt.toMillis() &&
        endMs > startAt.toMillis();

      if (fullDay || overlapsWindow) {
        throw new BookingError(
          "failed-precondition",
          "That team member is unavailable at that time.",
        );
      }
    }

    const intervals = requiredIntervals(start.getTime(), endMs, SLOT_STEP_MS);
    const intervalRefs = intervals.map((intervalStart) =>
      db.doc(`reservations/${reservationId(staff.id, intervalStart)}`),
    );

    const reservationSnapshot = await transaction.getAll(...intervalRefs);
    if (reservationSnapshot.some((entry) => entry.exists)) {
      throw new BookingError(
        "unavailable",
        "That team member is already booked at that time.",
      );
    }

    // Only after the new intervals are confirmed free do we touch the old ones,
    // so a failed reassignment leaves the appointment exactly as it was. The set
    // combines the stored ids with the deterministically derived ones, so a
    // stale or missing reservationIds list cannot leave orphaned intervals.
    const previousStaffId = String(data.staffId ?? "");
    const previousEndMs = (data.endAt as Timestamp).toDate().getTime();
    const staleIds = new Set<string>(
      Array.isArray(data.reservationIds) ? (data.reservationIds as string[]) : [],
    );
    for (const intervalStart of requiredIntervals(
      start.getTime(),
      previousEndMs,
      SLOT_STEP_MS,
    )) {
      staleIds.add(reservationId(previousStaffId, intervalStart));
    }
    for (const id of staleIds) {
      transaction.delete(db.doc(`reservations/${id}`));
    }

    intervalRefs.forEach((ref, index) => {
      transaction.create(ref, {
        staffId: staff.id,
        appointmentId: appointmentRef.id,
        slotStart: Timestamp.fromMillis(intervals[index]),
        slotEnd: Timestamp.fromMillis(intervals[index] + SLOT_STEP_MS),
        createdAt: FieldValue.serverTimestamp(),
      });
    });

    const staffSnapshot = { name: staff.name, role: staff.role };
    const reservationIds = intervals.map((intervalStart) =>
      reservationId(staff.id, intervalStart),
    );

    transaction.update(appointmentRef, {
      staffId: staff.id,
      staffSnapshot,
      reservationIds,
      reassignedAt: FieldValue.serverTimestamp(),
      reassignedBy: input.actorUid,
      updatedAt: FieldValue.serverTimestamp(),
    });

    createNotificationJob(transaction, {
      appointmentId: appointmentRef.id,
      recipientId: String(data.customerId ?? ""),
      type: "booking_reassigned",
    });

    return toDto(
      appointmentRef.id,
      { ...data, staffId: staff.id, staffSnapshot },
      now,
    );
  });
}

/**
 * Customer-facing single read. A non-owner receives not-found rather than
 * permission-denied so appointment ids cannot be probed for existence.
 */
export async function getMyAppointment(
  uid: string,
  appointmentId: string,
  now: Date = new Date(),
): Promise<AppointmentDto> {
  if (!uid) {
    throw new BookingError("unauthenticated", "Sign in to view this appointment.");
  }
  if (!appointmentId) {
    throw new BookingError("invalid-argument", "An appointment is required.");
  }

  const snapshot = await db.doc(`appointments/${appointmentId}`).get();
  if (!snapshot.exists) {
    throw new BookingError("not-found", "That appointment could not be found.");
  }

  const data = snapshot.data() ?? {};
  if (String(data.customerId ?? "") !== uid) {
    throw new BookingError("not-found", "That appointment could not be found.");
  }

  return toDto(snapshot.id, data, now);
}
