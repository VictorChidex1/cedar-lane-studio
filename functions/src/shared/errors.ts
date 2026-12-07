export type BookingErrorCode =
  | "unauthenticated"
  | "invalid-argument"
  | "not-found"
  | "permission-denied"
  | "failed-precondition"
  | "already-exists"
  | "unavailable";

/**
 * Domain-level failure. Services throw this; the callable wrappers translate the
 * code into an HttpsError so the same logic stays testable without the SDK.
 */
export class BookingError extends Error {
  constructor(
    readonly code: BookingErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BookingError";
  }
}
