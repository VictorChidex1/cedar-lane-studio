import { db } from "../../shared/firebase.js";

export type WorkingHours = {
  isWorking: boolean;
  startMinute: number;
  endMinute: number;
  breakStartMinute?: number;
  breakEndMinute?: number;
};

export type StaffRecord = {
  id: string;
  name: string;
  role: string;
  serviceIds: string[];
  specialties: string[];
  bio: string;
  imageUrl: string;
  workingHours: Record<string, WorkingHours>;
  isActive: boolean;
  bookable: boolean;
};

export type StaffDto = {
  id: string;
  name: string;
  role: string;
  serviceIds: string[];
  specialties: string[];
  bio: string;
  imageUrl: string;
  active: boolean;
  bookable: boolean;
};

export function toStaffDto(id: string, data: Record<string, unknown>): StaffDto {
  return {
    id,
    name: String(data.name ?? ""),
    role: String(data.role ?? ""),
    serviceIds: Array.isArray(data.serviceIds) ? (data.serviceIds as string[]) : [],
    specialties: Array.isArray(data.specialties) ? (data.specialties as string[]) : [],
    bio: String(data.bio ?? ""),
    imageUrl: String(data.imageUrl ?? ""),
    active: data.isActive === true,
    bookable: data.bookable !== false,
  };
}

export function toStaffRecord(id: string, data: Record<string, unknown>): StaffRecord {
  return {
    ...toStaffDto(id, data),
    workingHours: (data.workingHours ?? {}) as Record<string, WorkingHours>,
    isActive: data.isActive === true,
  };
}

export function staffRef(staffId: string) {
  return db.doc(`staff/${staffId}`);
}

export async function getStaff(staffId: string): Promise<StaffRecord | undefined> {
  const snapshot = await db.doc(`staff/${staffId}`).get();
  if (!snapshot.exists) return undefined;
  return toStaffRecord(snapshot.id, snapshot.data() ?? {});
}

export async function listStaff(includeInactive: boolean): Promise<StaffDto[]> {
  // Sorted and filtered in memory, like the service catalogue.
  const snapshot = await db.collection("staff").get();
  return snapshot.docs
    .map((doc) => toStaffDto(doc.id, doc.data()))
    .filter((member) => includeInactive || (member.active && member.bookable))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function isQualified(staff: StaffRecord, serviceId: string): boolean {
  return staff.serviceIds.includes(serviceId);
}

export function workingHoursFor(
  staff: StaffRecord,
  weekday: number,
): WorkingHours | undefined {
  const hours = staff.workingHours[String(weekday)];
  return hours?.isWorking ? hours : undefined;
}

export async function getStaffDto(staffId: string): Promise<StaffDto | undefined> {
  const snapshot = await db.doc(`staff/${staffId}`).get();
  if (!snapshot.exists) return undefined;
  return toStaffDto(snapshot.id, snapshot.data() ?? {});
}
