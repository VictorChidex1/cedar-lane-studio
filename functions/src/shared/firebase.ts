import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

if (getApps().length === 0) {
  initializeApp();
}

export const db = getFirestore();

// Undefined optional fields are dropped instead of failing a write; the admin
// forms omit optional values rather than sending null.
db.settings({ ignoreUndefinedProperties: true });
