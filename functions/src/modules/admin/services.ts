import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";
import { idFromSlug, slugify } from "../../shared/slug.js";
import { listServices, toServiceDto, type ServiceDto } from "../services/repository.js";

const CATEGORIES = ["Hair", "Beauty", "Wellbeing"];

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
  const name = (input.name ?? "").trim();
  if (name.length < 2 || name.length > 80) {
    throw new BookingError("invalid-argument", "Service name must be 2–80 characters.");
  }
  if (!CATEGORIES.includes(input.category)) {
    throw new BookingError("invalid-argument", "Choose a valid service category.");
  }
  const description = (input.description ?? "").trim();
  if (description.length < 10 || description.length > 600) {
    throw new BookingError("invalid-argument", "Description must be 10–600 characters.");
  }
  const durationMinutes = Number(input.durationMinutes);
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 15 ||
    durationMinutes > 480 ||
    durationMinutes % 15 !== 0
  ) {
    throw new BookingError(
      "invalid-argument",
      "Duration must be 15–480 minutes in 15-minute steps.",
    );
  }
  const priceAmount = Number(input.priceAmount);
  if (!Number.isFinite(priceAmount) || priceAmount < 0 || priceAmount > 10000) {
    throw new BookingError("invalid-argument", "Price must be between 0 and 10,000.");
  }
  const currencyCode = (input.currencyCode ?? "").trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currencyCode)) {
    throw new BookingError("invalid-argument", "Currency must be a 3-letter code.");
  }
  const imageUrl = (input.imageUrl ?? "").trim();
  if (!/^(\/|https?:\/\/)/.test(imageUrl)) {
    throw new BookingError("invalid-argument", "Image URL must be a path or an https URL.");
  }

  return {
    name,
    description,
    durationMinutes,
    price: { amount: priceAmount, currencyCode },
    imageUrl,
    imageAlt: (input.imageAlt ?? "").trim(),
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
      category: input.category,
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
    category: input.category,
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
