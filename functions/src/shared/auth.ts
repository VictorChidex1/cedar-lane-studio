import { HttpsError } from "firebase-functions/v2/https";

export type AuthenticatedCaller = {
  uid: string;
  email?: string;
  /** Trusted only because it comes from the verified token. */
  isAdmin: boolean;
};

/** Any signed-in user. Identity only — no role assumptions. */
export function requireUser(
  auth: { uid: string; token: Record<string, unknown> } | undefined,
): AuthenticatedCaller {
  if (!auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in to continue.");
  }
  return {
    uid: auth.uid,
    email: typeof auth.token.email === "string" ? auth.token.email : undefined,
    isAdmin: auth.token.admin === true,
  };
}

/**
 * The `admin` custom claim is the only authority for administrator access.
 * Every admin callable goes through this — Firestore rules are deny-all and the
 * Admin SDK bypasses them, so a missing check here would be the whole gate.
 */
export function requireAdmin(
  auth: { uid: string; token: Record<string, unknown> } | undefined,
): AuthenticatedCaller {
  const caller = requireUser(auth);
  if (auth?.token.admin !== true) {
    throw new HttpsError("permission-denied", "Administrator access is required.");
  }
  return caller;
}
