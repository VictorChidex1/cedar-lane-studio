import { type CallableRequest, HttpsError } from "firebase-functions/v2/https";
import { logger } from "firebase-functions/logger";
import { requireAdmin, requireUser, type AuthenticatedCaller } from "./auth.js";
import { BookingError } from "./errors.js";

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
 * with this wording. It is transient, so the caller gets a retryable message.
 */
function isIndexNotReady(error: unknown): boolean {
  const message = error instanceof Error ? error.message : "";
  return /requires an index|index is currently building/i.test(message);
}

export function translateError(error: unknown): never {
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

  logger.error("unhandled callable error", {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  throw new HttpsError("internal", "Something went wrong. Please try again.");
}

function execute<T>(run: () => Promise<T>): Promise<T> {
  // Promise.resolve().then(...) also converts a synchronous throw (for example
  // an auth guard firing before any await) into a proper rejection.
  return Promise.resolve()
    .then(run)
    .catch((error: unknown) => translateError(error));
}

export type CallableHandler<Input, Output> = (
  input: Input,
  caller: AuthenticatedCaller,
) => Promise<Output>;

/** No authentication: public catalogue reads. */
export function publicCall<Input, Output>(handler: (input: Input) => Promise<Output>) {
  return (request: CallableRequest) =>
    execute(() => handler((request.data ?? {}) as Input));
}

/** Requires a signed-in user. */
export function userCall<Input, Output>(handler: CallableHandler<Input, Output>) {
  return (request: CallableRequest) =>
    execute(() => handler((request.data ?? {}) as Input, requireUser(request.auth)));
}

/**
 * Requires the `admin` claim. Admin operations are written through this wrapper
 * so the authorisation check cannot be forgotten in an individual handler.
 */
export function adminCall<Input, Output>(handler: CallableHandler<Input, Output>) {
  return (request: CallableRequest) =>
    execute(() => handler((request.data ?? {}) as Input, requireAdmin(request.auth)));
}
