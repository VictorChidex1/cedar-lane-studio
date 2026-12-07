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
  workingHours: Record<string, WorkingHours>;
  isActive: boolean;
};

export async function getStaff(staffId: string): Promise<StaffRecord | undefined> {
  const snapshot = await db.doc(`staff/${staffId}`).get();
  if (!snapshot.exists) return undefined;
  const data = snapshot.data() ?? {};
  return {
    id: snapshot.id,
    name: String(data.name ?? ""),
    role: String(data.role ?? ""),
    serviceIds: Array.isArray(data.serviceIds) ? (data.serviceIds as string[]) : [],
    workingHours: (data.workingHours ?? {}) as Record<string, WorkingHours>,
    isActive: data.isActive === true,
  };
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
