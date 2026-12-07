import { HttpsError, onCall } from "firebase-functions/v2/https";
import { logger } from "firebase-functions/logger";
import {
  adminGetAppointment as getAdminAppointmentRecord,
  adminListAppointments as listAdminAppointments,
} from "./modules/admin/appointments.js";
import {
  adminListExceptions as listExceptionsForAdmin,
  deleteException as deleteExceptionRecord,
  saveExceptions as saveExceptionRecords,
  type ScheduleExceptionInput,
} from "./modules/admin/exceptions.js";
import { getAdminOverview as buildAdminOverview } from "./modules/admin/overview.js";
import {
  adminListSchedules as listSchedules,
  saveWorkingHours as saveSchedule,
  type WorkingHoursInput,
} from "./modules/admin/schedules.js";
import {
  adminListServices as listAllServices,
  saveService as saveServiceRecord,
  setServiceActive as setServiceActiveRecord,
  type ServiceInput,
} from "./modules/admin/services.js";
import {
  adminListStaff as listAllStaff,
  saveStaff as saveStaffRecord,
  setStaffActive as setStaffActiveRecord,
  type StaffInput,
} from "./modules/admin/staff.js";
import {
  cancelAppointment as cancelAppointmentFor,
  createAppointment as createAppointmentFor,
  listMyAppointments as listAppointmentsFor,
  reassignAppointment as reassignAppointmentFor,
} from "./modules/appointments/service.js";
import { getAvailability as calculateAvailability } from "./modules/availability/service.js";
import { listServices as listActiveServices } from "./modules/services/repository.js";
import { listStaff as listActiveStaff } from "./modules/staff/repository.js";
import { requireAdmin } from "./shared/auth.js";
import { BookingError } from "./shared/errors.js";

const CALLABLE_OPTIONS = {
  region: "us-central1",
  timeoutSeconds: 30,
  maxInstances: 10,
} as const;

const ERROR_CODES = {
  unauthenticated: "unauthenticated",
  "invalid-argument": "invalid-argument",
  "not-found": "not-found",
  "permission-denied": "permission-denied",
  "failed-precondition": "failed-precondition",
  "already-exists": "already-exists",
  unavailable: "aborted",
} as const;

/**
 * Firestore reports a missing or still-building index as FAILED_PRECONDITION
 * with this wording. It is transient, so the caller gets a retryable message
 * instead of a bare 500.
 */
function isIndexNotReady(error: unknown): boolean {
  const message = error instanceof Error ? error.message : "";
  return /requires an index|index is currently building/i.test(message);
}

function translate(error: unknown): never {
  if (error instanceof HttpsError) {
    throw error;
  }

  if (error instanceof BookingError) {
    throw new HttpsError(ERROR_CODES[error.code], error.message);
  }

  if (isIndexNotReady(error)) {
    logger.warn("firestore index not ready", {
      message: error instanceof Error ? error.message : String(error),
    });
    throw new HttpsError(
      "unavailable",
      "The studio is still being set up. Please try again in a minute.",
    );
  }

  // Anything unmapped is a real defect: keep the detail in Cloud Logging and
  // give the browser a stable message instead of a 500 with a stack trace.
  logger.error("unhandled booking error", {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  throw new HttpsError("internal", "Something went wrong. Please try again.");
}

function requireUid(auth: { uid: string } | undefined): string {
  if (!auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in to continue.");
  }
  return auth.uid;
}

export const getAvailability = onCall(CALLABLE_OPTIONS, async (request) => {
  const data = (request.data ?? {}) as {
    serviceId?: string;
    staffId?: string;
    fromDate?: string;
    toDate?: string;
  };

  try {
    return await calculateAvailability({
      serviceId: data.serviceId ?? "",
      staffId: data.staffId ?? "",
      fromDate: data.fromDate,
      toDate: data.toDate,
    });
  } catch (error) {
    return translate(error);
  }
});

export const createAppointment = onCall(CALLABLE_OPTIONS, async (request) => {
  const uid = requireUid(request.auth);
  const data = (request.data ?? {}) as {
    serviceId?: string;
    staffId?: string;
    startAt?: string;
    requestId?: string;
  };

  try {
    return await createAppointmentFor({
      uid,
      serviceId: data.serviceId ?? "",
      staffId: data.staffId ?? "",
      startAt: data.startAt ?? "",
      requestId: data.requestId,
    });
  } catch (error) {
    return translate(error);
  }
});

export const listMyAppointments = onCall(CALLABLE_OPTIONS, async (request) => {
  const uid = requireUid(request.auth);

  try {
    const appointments = await listAppointmentsFor(uid);
    return { appointments };
  } catch (error) {
    return translate(error);
  }
});

export const cancelAppointment = onCall(CALLABLE_OPTIONS, async (request) => {
  const uid = requireUid(request.auth);
  const data = (request.data ?? {}) as { appointmentId?: string };

  try {
    return await cancelAppointmentFor({
      uid,
      isAdmin: request.auth?.token.admin === true,
      appointmentId: data.appointmentId ?? "",
    });
  } catch (error) {
    return translate(error);
  }
});

// Public catalogue reads: the site no longer imports static service/staff data.
export const listServices = onCall(CALLABLE_OPTIONS, async () => {
  try {
    return { services: await listActiveServices(false) };
  } catch (error) {
    return translate(error);
  }
});

export const listStaff = onCall(CALLABLE_OPTIONS, async () => {
  try {
    return { staff: await listActiveStaff(false) };
  } catch (error) {
    return translate(error);
  }
});

// Administrator operations. Every one re-checks the admin claim server-side.
export const getAdminOverview = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);

  try {
    return await buildAdminOverview();
  } catch (error) {
    return translate(error);
  }
});

export const adminListServices = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);

  try {
    return { services: await listAllServices() };
  } catch (error) {
    return translate(error);
  }
});

export const adminSaveService = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);

  try {
    return await saveServiceRecord(request.data as ServiceInput);
  } catch (error) {
    return translate(error);
  }
});

export const adminSetServiceActive = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);
  const data = (request.data ?? {}) as { serviceId?: string; isActive?: boolean };

  try {
    return await setServiceActiveRecord(data.serviceId ?? "", data.isActive === true);
  } catch (error) {
    return translate(error);
  }
});

export const adminListStaff = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);

  try {
    return { staff: await listAllStaff() };
  } catch (error) {
    return translate(error);
  }
});

export const adminSaveStaff = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);

  try {
    return await saveStaffRecord(request.data as StaffInput);
  } catch (error) {
    return translate(error);
  }
});

export const adminSetStaffActive = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);
  const data = (request.data ?? {}) as { staffId?: string; isActive?: boolean };

  try {
    return await setStaffActiveRecord(data.staffId ?? "", data.isActive === true);
  } catch (error) {
    return translate(error);
  }
});

export const adminListSchedules = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);

  try {
    return { schedules: await listSchedules() };
  } catch (error) {
    return translate(error);
  }
});

export const adminSaveWorkingHours = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);
  const data = (request.data ?? {}) as { staffId?: string; workingHours?: WorkingHoursInput };

  try {
    return await saveSchedule(data.staffId ?? "", data.workingHours ?? {});
  } catch (error) {
    return translate(error);
  }
});

export const adminListExceptions = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);
  const data = (request.data ?? {}) as { staffId?: string; fromDate?: string; toDate?: string };

  try {
    return {
      exceptions: await listExceptionsForAdmin({
        staffId: data.staffId,
        fromDate: data.fromDate,
        toDate: data.toDate,
      }),
    };
  } catch (error) {
    return translate(error);
  }
});

export const adminSaveExceptions = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);

  try {
    return { exceptions: await saveExceptionRecords(request.data as ScheduleExceptionInput) };
  } catch (error) {
    return translate(error);
  }
});

export const adminDeleteException = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);
  const data = (request.data ?? {}) as { exceptionId?: string };

  try {
    return await deleteExceptionRecord(data.exceptionId ?? "");
  } catch (error) {
    return translate(error);
  }
});

export const adminListAppointments = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);
  const data = (request.data ?? {}) as {
    fromDate?: string;
    toDate?: string;
    staffId?: string;
    status?: string;
  };

  try {
    return {
      appointments: await listAdminAppointments({
        fromDate: data.fromDate,
        toDate: data.toDate,
        staffId: data.staffId,
        status: data.status,
      }),
    };
  } catch (error) {
    return translate(error);
  }
});

export const adminGetAppointment = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAdmin(request.auth);
  const data = (request.data ?? {}) as { appointmentId?: string };

  try {
    return await getAdminAppointmentRecord(data.appointmentId ?? "");
  } catch (error) {
    return translate(error);
  }
});

export const adminReassignAppointment = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireAdmin(request.auth);
  const data = (request.data ?? {}) as { appointmentId?: string; staffId?: string };

  try {
    return await reassignAppointmentFor({
      appointmentId: data.appointmentId ?? "",
      staffId: data.staffId ?? "",
      actorUid: caller.uid,
    });
  } catch (error) {
    return translate(error);
  }
});
