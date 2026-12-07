import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";
import { idFromSlug, slugify } from "../../shared/slug.js";
import {
  requireInteger,
  requireNumber,
  requireOneOf,
  requireOptionalString,
  requireString,
} from "../../shared/validation.js";
import { getServiceDto, listServices, toServiceDto, type ServiceDto } from "../services/repository.js";

const CATEGORIES = ["Hair", "Beauty", "Wellbeing"] as const;

export type ServiceInput = {
  id?: string;
  name: string;
  category: string;
  description: string;
  durationMinutes: number;
  priceAmount: number;
  currencyCode: string;
  imageUrl: string;
  imageAlt: string;
  featured: boolean;
  isActive: boolean;
};

function validate(input: ServiceInput) {
  const name = requireString(input.name, "Service name", 2, 80);
  const category = requireOneOf(input.category, CATEGORIES, "Category");
  const description = requireString(input.description, "Description", 10, 600);
  const durationMinutes = requireInteger(
    input.durationMinutes,
    "Duration (minutes)",
    15,
    480,
    15,
  );
  const priceAmount = requireNumber(input.priceAmount, "Price", 0, 10000);

  const currencyCode = requireString(input.currencyCode, "Currency", 3, 3).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currencyCode)) {
    throw new BookingError("invalid-argument", "Currency must be a 3-letter code.");
  }

  const imageUrl = requireString(input.imageUrl, "Image path", 1, 500);
  if (!/^(\/|https?:\/\/)/.test(imageUrl)) {
    throw new BookingError("invalid-argument", "Image URL must be a path or an https URL.");
  }

  return {
    name,
    category,
    description,
    durationMinutes,
    price: { amount: priceAmount, currencyCode },
    imageUrl,
    imageAlt: requireOptionalString(input.imageAlt, "Image description", 160),
  };
}

export async function saveService(input: ServiceInput): Promise<ServiceDto> {
  const fields = validate(input);

  if (input.id) {
    const ref = db.doc(`services/${input.id}`);
    const snapshot = await ref.get();
    if (!snapshot.exists) {
      throw new BookingError("not-found", "That service could not be found.");
    }
    // The slug is intentionally not updated: existing public links keep working.
    await ref.update({
      ...fields,
      category: fields.category,
      featured: input.featured === true,
      isActive: input.isActive === true,
      updatedAt: FieldValue.serverTimestamp(),
    });
    const updated = await ref.get();
    return toServiceDto(ref.id, updated.data() ?? {});
  }

  const slug = slugify(fields.name);
  if (!slug) {
    throw new BookingError("invalid-argument", "Service name must contain letters or numbers.");
  }
  const ref = db.doc(`services/${idFromSlug("svc", fields.name)}`);
  if ((await ref.get()).exists) {
    throw new BookingError("already-exists", "A service with that name already exists.");
  }

  await ref.set({
    ...fields,
    slug,
    category: fields.category,
    featured: input.featured === true,
    isActive: input.isActive === true,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  const created = await ref.get();
  return toServiceDto(ref.id, created.data() ?? {});
}

export async function setServiceActive(
  serviceId: string,
  isActive: boolean,
): Promise<ServiceDto> {
  if (!serviceId) {
    throw new BookingError("invalid-argument", "A service is required.");
  }
  const ref = db.doc(`services/${serviceId}`);
  if (!(await ref.get()).exists) {
    throw new BookingError("not-found", "That service could not be found.");
  }
  await ref.update({ isActive: isActive === true, updatedAt: FieldValue.serverTimestamp() });
  const updated = await ref.get();
  return toServiceDto(ref.id, updated.data() ?? {});
}

export async function adminListServices(): Promise<ServiceDto[]> {
  return listServices(true);
}

export async function adminGetService(serviceId: string): Promise<ServiceDto> {
  if (!serviceId) throw new BookingError("invalid-argument", "A service is required.");
  const service = await getServiceDto(serviceId);
  if (!service) throw new BookingError("not-found", "That service could not be found.");
  return service;
}
