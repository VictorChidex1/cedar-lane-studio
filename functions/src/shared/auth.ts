import { HttpsError } from "firebase-functions/v2/https";

export type AuthenticatedCaller = {
  uid: string;
  email?: string;
};

/**
 * The `admin` custom claim is the only authority for administrator access.
 * Every admin callable must call this — Firestore rules are deny-all and the
 * Admin SDK bypasses them, so a missing check here would be the whole gate.
 */
export function requireAdmin(
  auth: { uid: string; token: Record<string, unknown> } | undefined,
): AuthenticatedCaller {
  if (!auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in to continue.");
  }
  if (auth.token.admin !== true) {
    throw new HttpsError("permission-denied", "Administrator access is required.");
  }

  return {
    uid: auth.uid,
    email: typeof auth.token.email === "string" ? auth.token.email : undefined,
  };
}
