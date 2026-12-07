import { Timestamp } from "firebase-admin/firestore";
import { STUDIO_TIME_ZONE } from "../../config/booking.js";
import { db } from "../../shared/firebase.js";
import { BookingError } from "../../shared/errors.js";
import { addDays, startOfZonedDay, toDateKey } from "../../shared/time.js";
import { getCustomerIdentities } from "../users/service.js";

export type AdminAppointmentSummary = {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  staffId: string;
  staffName: string;
  serviceId: string;
  serviceName: string;
  startAt: string;
  endAt: string;
  status: string;
  durationMinutes: number;
  price: { amount: number; currencyCode: string };
  cancelledAt?: string;
  timeZone: string;
};

function toSummary(id: string, data: Record<string, unknown>): AdminAppointmentSummary {
  const start = (data.startAt as Timestamp).toDate();
  const end = (data.endAt as Timestamp).toDate();
  const service = (data.serviceSnapshot ?? {}) as {
    name?: string;
    durationMinutes?: number;
    price?: { amount?: number; currencyCode?: string };
  };
  const staff = (data.staffSnapshot ?? {}) as { name?: string };
  const cancelledAt = data.cancelledAt as Timestamp | undefined;

  return {
    id,
    customerId: String(data.customerId ?? ""),
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    staffId: String(data.staffId ?? ""),
    staffName: String(staff.name ?? "Team member"),
    serviceId: String(data.serviceId ?? ""),
    serviceName: String(service.name ?? "Service"),
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    status: String(data.status ?? "confirmed"),
    durationMinutes: Number(service.durationMinutes ?? 0),
    price: {
      amount: Number(service.price?.amount ?? 0),
      currencyCode: String(service.price?.currencyCode ?? "USD"),
    },
    cancelledAt: cancelledAt?.toDate().toISOString(),
    timeZone: STUDIO_TIME_ZONE,
  };
}

export async function adminListAppointments(input: {
  fromDate?: string;
  toDate?: string;
  staffId?: string;
  status?: string;
}): Promise<AdminAppointmentSummary[]> {
  const today = toDateKey(new Date(), STUDIO_TIME_ZONE);
  const fromDate = input.fromDate ?? today;
  const toDate = input.toDate ?? addDays(fromDate, 13);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) {
    throw new BookingError("invalid-argument", "Dates must use YYYY-MM-DD.");
  }

  const rangeStart = startOfZonedDay(fromDate, STUDIO_TIME_ZONE);
  const rangeEnd = startOfZonedDay(addDays(toDate, 1), STUDIO_TIME_ZONE);

  const snapshot = await db
    .collection("appointments")
    .where("startAt", ">=", Timestamp.fromDate(rangeStart))
    .where("startAt", "<", Timestamp.fromDate(rangeEnd))
    .orderBy("startAt")
    .limit(200)
    .get();

  const appointments = snapshot.docs
    .map((doc) => toSummary(doc.id, doc.data()))
    .filter((entry) => !input.staffId || entry.staffId === input.staffId)
    .filter((entry) => !input.status || entry.status === input.status);

  const identities = await getCustomerIdentities(appointments.map((entry) => entry.customerId));
  return appointments.map((entry) => {
    const identity = identities.get(entry.customerId);
    return {
      ...entry,
      customerName: identity?.name ?? "",
      customerEmail: identity?.email ?? "",
      customerPhone: identity?.phone ?? "",
    };
  });
}

export async function adminGetAppointment(
  appointmentId: string,
): Promise<AdminAppointmentSummary> {
  if (!appointmentId) {
    throw new BookingError("invalid-argument", "An appointment is required.");
  }
  const snapshot = await db.doc(`appointments/${appointmentId}`).get();
  if (!snapshot.exists) {
    throw new BookingError("not-found", "That appointment could not be found.");
  }
  const summary = toSummary(snapshot.id, snapshot.data() ?? {});
  const identities = await getCustomerIdentities([summary.customerId]);
  const identity = identities.get(summary.customerId);
  return {
    ...summary,
    customerName: identity?.name ?? "",
    customerEmail: identity?.email ?? "",
    customerPhone: identity?.phone ?? "",
  };
}
