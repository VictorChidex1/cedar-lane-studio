import { db } from "../../shared/firebase.js";

export type ServiceRecord = {
  id: string;
  name: string;
  category: string;
  durationMinutes: number;
  price: { amount: number; currencyCode: string };
  isActive: boolean;
};

export async function getService(serviceId: string): Promise<ServiceRecord | undefined> {
  const snapshot = await db.doc(`services/${serviceId}`).get();
  if (!snapshot.exists) return undefined;
  const data = snapshot.data() ?? {};
  return {
    id: snapshot.id,
    name: String(data.name ?? ""),
    category: String(data.category ?? ""),
    durationMinutes: Number(data.durationMinutes ?? 0),
    price: {
      amount: Number(data.price?.amount ?? 0),
      currencyCode: String(data.price?.currencyCode ?? "USD"),
    },
    isActive: data.isActive === true,
  };
}
