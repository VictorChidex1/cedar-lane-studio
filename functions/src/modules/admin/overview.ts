import { Timestamp } from "firebase-admin/firestore";
import { STUDIO_TIME_ZONE } from "../../config/booking.js";
import { db } from "../../shared/firebase.js";
import { addDays, startOfZonedDay, toDateKey } from "../../shared/time.js";

export type AdminOverview = {
  timeZone: string;
  date: string;
  counts: {
    todayConfirmed: number;
    upcomingConfirmed: number;
    activeServices: number;
    activeStaff: number;
  };
  today: Array<{
    id: string;
    serviceName: string;
    staffName: string;
    startAt: string;
    endAt: string;
    status: string;
  }>;
};

export async function getAdminOverview(
  now: Date = new Date(),
): Promise<AdminOverview> {
  const date = toDateKey(now, STUDIO_TIME_ZONE);
  const dayStart = startOfZonedDay(date, STUDIO_TIME_ZONE);
  const dayEnd = startOfZonedDay(addDays(date, 1), STUDIO_TIME_ZONE);

  const [todaySnapshot, upcoming, services, staff] = await Promise.all([
    db
      .collection("appointments")
      .where("startAt", ">=", Timestamp.fromDate(dayStart))
      .where("startAt", "<", Timestamp.fromDate(dayEnd))
      .orderBy("startAt")
      .get(),
    db
      .collection("appointments")
      .where("status", "==", "confirmed")
      .where("startAt", ">=", Timestamp.fromDate(now))
      .count()
      .get(),
    db.collection("services").where("isActive", "==", true).count().get(),
    db.collection("staff").where("isActive", "==", true).count().get(),
  ]);

  const today = todaySnapshot.docs.map((doc) => {
    const data = doc.data();
    const start = (data.startAt as Timestamp).toDate();
    const end = (data.endAt as Timestamp).toDate();
    return {
      id: doc.id,
      serviceName: String((data.serviceSnapshot as { name?: string })?.name ?? "Service"),
      staffName: String((data.staffSnapshot as { name?: string })?.name ?? "Team member"),
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      status: String(data.status ?? "confirmed"),
    };
  });

  return {
    timeZone: STUDIO_TIME_ZONE,
    date,
    counts: {
      todayConfirmed: today.filter((entry) => entry.status === "confirmed").length,
      upcomingConfirmed: upcoming.data().count,
      activeServices: services.data().count,
      activeStaff: staff.data().count,
    },
    today,
  };
}
