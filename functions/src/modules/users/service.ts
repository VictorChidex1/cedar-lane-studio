import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  role: "customer" | "admin";
};

/**
 * Creates or updates the caller's profile document. The role is never taken
 * from the client: it starts as "customer" and is only ever changed by an
 * administrator outside this callable.
 */
export async function ensureUserProfile(input: {
  uid: string;
  email?: string;
  name?: string;
  /** Derived from the verified token, never from the request body. */
  isAdmin?: boolean;
}): Promise<UserProfile> {
  if (!input.uid) {
    throw new BookingError("unauthenticated", "Sign in to continue.");
  }

  const name = (input.name ?? "").trim().slice(0, 100);
  const email = (input.email ?? "").trim().slice(0, 254);
  const initialRole: UserProfile["role"] = input.isAdmin === true ? "admin" : "customer";
  const ref = db.doc(`users/${input.uid}`);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists) {
      transaction.set(ref, {
        uid: input.uid,
        name,
        email,
        role: initialRole,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return { uid: input.uid, name, email, role: initialRole };
    }

    const existing = snapshot.data() ?? {};
    transaction.update(ref, {
      ...(name ? { name } : {}),
      ...(email ? { email } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return {
      uid: input.uid,
      name: name || String(existing.name ?? ""),
      email: email || String(existing.email ?? ""),
      role: (existing.role === "admin" ? "admin" : "customer") as "customer" | "admin",
    };
  });
}

export type CustomerIdentity = { name: string; email: string };

/** Batch lookup used to show customer names on administrator screens. */
export async function getCustomerIdentities(
  uids: string[],
): Promise<Map<string, CustomerIdentity>> {
  const unique = Array.from(new Set(uids.filter(Boolean)));
  if (unique.length === 0) return new Map();

  const snapshots = await db.getAll(
    ...unique.map((uid) => db.doc(`users/${uid}`)),
  );

  const result = new Map<string, CustomerIdentity>();
  for (const snapshot of snapshots) {
    if (!snapshot.exists) continue;
    const data = snapshot.data() ?? {};
    result.set(snapshot.id, {
      name: String(data.name ?? ""),
      email: String(data.email ?? ""),
    });
  }
  return result;
}
