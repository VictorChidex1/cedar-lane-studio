import { db } from "../../shared/firebase.js";

export type ServiceRecord = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  price: { amount: number; currencyCode: string };
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  isActive: boolean;
};

export type ServiceDto = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  price: { amount: number; currencyCode: string };
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  active: boolean;
};

export function toServiceDto(id: string, data: Record<string, unknown>): ServiceDto {
  return {
    id,
    slug: String(data.slug ?? id),
    name: String(data.name ?? ""),
    category: String(data.category ?? ""),
    description: String(data.description ?? ""),
    durationMinutes: Number(data.durationMinutes ?? 0),
    price: {
      amount: Number((data.price as { amount?: number } | undefined)?.amount ?? 0),
      currencyCode: String(
        (data.price as { currencyCode?: string } | undefined)?.currencyCode ?? "USD",
      ),
    },
    imageUrl: String(data.imageUrl ?? ""),
    imageAlt: String(data.imageAlt ?? ""),
    featured: data.featured === true,
    active: data.isActive === true,
  };
}

export async function getService(serviceId: string): Promise<ServiceRecord | undefined> {
  const snapshot = await db.doc(`services/${serviceId}`).get();
  if (!snapshot.exists) return undefined;
  const data = snapshot.data() ?? {};
  return {
    id: snapshot.id,
    slug: String(data.slug ?? snapshot.id),
    name: String(data.name ?? ""),
    category: String(data.category ?? ""),
    description: String(data.description ?? ""),
    durationMinutes: Number(data.durationMinutes ?? 0),
    price: {
      amount: Number(data.price?.amount ?? 0),
      currencyCode: String(data.price?.currencyCode ?? "USD"),
    },
    imageUrl: String(data.imageUrl ?? ""),
    imageAlt: String(data.imageAlt ?? ""),
    featured: data.featured === true,
    isActive: data.isActive === true,
  };
}

/** Ordered by name; callers decide whether inactive services are included. */
export async function listServices(includeInactive: boolean): Promise<ServiceDto[]> {
  // Sorted and filtered in memory: the catalogue is small, and this avoids
  // requiring a composite index on (isActive, name).
  const snapshot = await db.collection("services").get();
  return snapshot.docs
    .map((doc) => toServiceDto(doc.id, doc.data()))
    .filter((service) => includeInactive || service.active)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getServiceDto(serviceId: string): Promise<ServiceDto | undefined> {
  const snapshot = await db.doc(`services/${serviceId}`).get();
  if (!snapshot.exists) return undefined;
  return toServiceDto(snapshot.id, snapshot.data() ?? {});
}
