import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";
import { requireString } from "../../shared/validation.js";

export type UserProfile = {
  uid: string;
  name: string;
  email: string;
  role: "customer" | "admin";
  phone?: string;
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

export type CustomerIdentity = { name: string; email: string; phone: string };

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
      phone: String(data.phone ?? ""),
    });
  }
  return result;
}

const PHONE_PATTERN = /^[0-9+()\-\s]{7,20}$/;

function toProfile(id: string, data: Record<string, unknown>): UserProfile {
  return {
    uid: id,
    name: String(data.name ?? ""),
    email: String(data.email ?? ""),
    role: data.role === "admin" ? "admin" : "customer",
    phone: typeof data.phone === "string" && data.phone ? data.phone : undefined,
  };
}

/** Reads the caller's profile, creating it if an older account never got one. */
export async function getUserProfile(input: {
  uid: string;
  email?: string;
}): Promise<UserProfile> {
  if (!input.uid) {
    throw new BookingError("unauthenticated", "Sign in to continue.");
  }

  const snapshot = await db.doc(`users/${input.uid}`).get();
  if (snapshot.exists) {
    return toProfile(snapshot.id, snapshot.data() ?? {});
  }

  return ensureUserProfile({ uid: input.uid, email: input.email });
}

/**
 * Updates only the fields a customer owns. Role and email are deliberately not
 * part of the input: the role comes from the token claim and the email is
 * managed by Firebase Authentication.
 */
export async function updateUserProfile(input: {
  uid: string;
  email?: string;
  name: string;
  phone?: string;
}): Promise<UserProfile> {
  if (!input.uid) {
    throw new BookingError("unauthenticated", "Sign in to continue.");
  }

  const name = requireString(input.name, "Full name", 2, 100);
  const phone = (input.phone ?? "").trim();
  if (phone && !PHONE_PATTERN.test(phone)) {
    throw new BookingError(
      "invalid-argument",
      "Phone must be 7–20 characters and may contain digits, spaces, +, -, or parentheses.",
    );
  }

  const ref = db.doc(`users/${input.uid}`);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists) {
      transaction.set(ref, {
        uid: input.uid,
        name,
        email: (input.email ?? "").trim().slice(0, 254),
        role: "customer",
        ...(phone ? { phone } : {}),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return {
        uid: input.uid,
        name,
        email: (input.email ?? "").trim().slice(0, 254),
        role: "customer" as const,
        phone: phone || undefined,
      };
    }

    const existing = snapshot.data() ?? {};
    transaction.update(ref, {
      name,
      ...(phone ? { phone } : { phone: FieldValue.delete() }),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return {
      uid: input.uid,
      name,
      email: String(existing.email ?? input.email ?? ""),
      role: (existing.role === "admin" ? "admin" : "customer") as "customer" | "admin",
      phone: phone || undefined,
    };
  });
}
