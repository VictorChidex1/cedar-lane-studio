import { HttpsError, onCall } from "firebase-functions/v2/https";
import { logger } from "firebase-functions/logger";
import {
  cancelAppointment as cancelAppointmentFor,
  createAppointment as createAppointmentFor,
  listMyAppointments as listAppointmentsFor,
} from "./modules/appointments/service.js";
import { getAvailability as calculateAvailability } from "./modules/availability/service.js";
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
