import { FieldValue } from "firebase-admin/firestore";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";
import { idFromSlug, slugify } from "../../shared/slug.js";
import { listStaff, toStaffDto, type StaffDto, type WorkingHours } from "../staff/repository.js";

export type StaffInput = {
  id?: string;
  name: string;
  role: string;
  serviceIds: string[];
  specialties: string[];
  bio: string;
  imageUrl: string;
  isActive: boolean;
  bookable: boolean;
};

function defaultWorkingHours(): Record<string, WorkingHours> {
  const hours: Record<string, WorkingHours> = {};
  for (let weekday = 0; weekday < 7; weekday += 1) {
    const open = weekday >= 1 && weekday <= 5;
    hours[String(weekday)] = open
      ? {
          isWorking: true,
          startMinute: 540,
          endMinute: 1020,
          breakStartMinute: 750,
          breakEndMinute: 810,
        }
      : { isWorking: false, startMinute: 0, endMinute: 0 };
  }
  return hours;
}

async function validate(input: StaffInput) {
  const name = (input.name ?? "").trim();
  if (name.length < 2 || name.length > 60) {
    throw new BookingError("invalid-argument", "Name must be 2–60 characters.");
  }
  const role = (input.role ?? "").trim();
  if (role.length < 2 || role.length > 60) {
    throw new BookingError("invalid-argument", "Role must be 2–60 characters.");
  }
  const specialties = (Array.isArray(input.specialties) ? input.specialties : [])
    .map((value) => String(value).trim())
    .filter(Boolean)
    .slice(0, 8);
  if (specialties.some((value) => value.length > 40)) {
    throw new BookingError("invalid-argument", "Each specialty must be 40 characters or fewer.");
  }
  const bio = (input.bio ?? "").trim();
  if (bio.length > 400) {
    throw new BookingError("invalid-argument", "Bio must be 400 characters or fewer.");
  }
  const imageUrl = (input.imageUrl ?? "").trim();
  if (imageUrl && !/^(\/|https?:\/\/)/.test(imageUrl)) {
    throw new BookingError("invalid-argument", "Image URL must be a path or an https URL.");
  }

  const serviceIds = Array.isArray(input.serviceIds)
    ? Array.from(new Set(input.serviceIds.map(String)))
    : [];
  if (serviceIds.length > 0) {
    const snapshots = await db.getAll(
      ...serviceIds.map((serviceId) => db.doc(`services/${serviceId}`)),
    );
    const missing = snapshots.find((snapshot) => !snapshot.exists);
    if (missing) {
      throw new BookingError("invalid-argument", "One of the selected services no longer exists.");
    }
  }

  return { name, role, specialties, bio, imageUrl, serviceIds };
}

export async function saveStaff(input: StaffInput): Promise<StaffDto> {
  const fields = await validate(input);

  if (input.id) {
    const ref = db.doc(`staff/${input.id}`);
    if (!(await ref.get()).exists) {
      throw new BookingError("not-found", "That team member could not be found.");
    }
    // workingHours is deliberately untouched here; schedules are managed separately.
    await ref.update({
      ...fields,
      isActive: input.isActive === true,
      bookable: input.bookable !== false,
      updatedAt: FieldValue.serverTimestamp(),
    });
    const updated = await ref.get();
    return toStaffDto(ref.id, updated.data() ?? {});
  }

  const slug = slugify(fields.name);
  if (!slug) {
    throw new BookingError("invalid-argument", "Name must contain letters or numbers.");
  }
  const ref = db.doc(`staff/${idFromSlug("staff", fields.name)}`);
  if ((await ref.get()).exists) {
    throw new BookingError("already-exists", "A team member with that name already exists.");
  }

  await ref.set({
    ...fields,
    workingHours: defaultWorkingHours(),
    isActive: input.isActive === true,
    bookable: input.bookable !== false,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  const created = await ref.get();
  return toStaffDto(ref.id, created.data() ?? {});
}

export async function setStaffActive(
  staffId: string,
  isActive: boolean,
): Promise<StaffDto> {
  if (!staffId) {
    throw new BookingError("invalid-argument", "A team member is required.");
  }
  const ref = db.doc(`staff/${staffId}`);
  if (!(await ref.get()).exists) {
    throw new BookingError("not-found", "That team member could not be found.");
  }
  await ref.update({ isActive: isActive === true, updatedAt: FieldValue.serverTimestamp() });
  const updated = await ref.get();
  return toStaffDto(ref.id, updated.data() ?? {});
}

export async function adminListStaff(): Promise<StaffDto[]> {
  return listStaff(true);
}
