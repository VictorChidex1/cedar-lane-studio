import { onCall } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { logAdminAction } from "./shared/audit.js";
import { adminCall, publicCall, userCall } from "./shared/callable.js";

import {
  adminGetAppointment as getAdminAppointmentRecord,
  adminListAppointments as listAdminAppointments,
  type AdminAppointmentSummary,
} from "./modules/admin/appointments.js";
import {
  adminListExceptions as listExceptionsForAdmin,
  deleteException as deleteExceptionRecord,
  saveExceptions as saveExceptionRecords,
  type ScheduleExceptionDto,
  type ScheduleExceptionInput,
} from "./modules/admin/exceptions.js";
import { getAdminOverview as buildAdminOverview, type AdminOverview } from "./modules/admin/overview.js";
import {
  adminListNotificationJobs as listAdminNotifications,
  adminRetryNotificationJob as retryAdminNotification,
  type AdminNotificationJob,
} from "./modules/admin/notifications.js";
import {
  adminListSchedules as listSchedules,
  saveWorkingHours as saveSchedule,
  type ScheduleDto,
  type WorkingHoursInput,
} from "./modules/admin/schedules.js";
import {
  adminGetService as getServiceRecord,
  adminListServices as listAllServices,
  saveService as saveServiceRecord,
  setServiceActive as setServiceActiveRecord,
  type ServiceInput,
} from "./modules/admin/services.js";
import {
  adminGetStaff as getStaffRecord,
  adminListStaff as listAllStaff,
  saveStaff as saveStaffRecord,
  setStaffActive as setStaffActiveRecord,
  type StaffInput,
} from "./modules/admin/staff.js";
import {
  cancelAppointment as cancelAppointmentFor,
  createAppointment as createAppointmentFor,
  getMyAppointment as getMyAppointmentFor,
  listMyAppointments as listAppointmentsFor,
  reassignAppointment as reassignAppointmentFor,
  type AppointmentDto,
} from "./modules/appointments/service.js";
import {
  getAvailability as calculateAvailability,
  type AvailabilityInput,
  type AvailabilityResult,
} from "./modules/availability/service.js";
import { listServices as listActiveServices, type ServiceDto } from "./modules/services/repository.js";
import { listStaff as listActiveStaff, type StaffDto } from "./modules/staff/repository.js";
import {
  ensureUserProfile as ensureProfile,
  getUserProfile as readUserProfile,
  updateUserProfile as writeUserProfile,
  type UserProfile,
} from "./modules/users/service.js";
import { processNotificationJob as runNotificationJob } from "./modules/notifications/worker.js";

const CALLABLE_OPTIONS = {
  region: "us-central1",
  timeoutSeconds: 30,
  maxInstances: 10,
} as const;

// --- Public catalogue -------------------------------------------------------

export const listServices = onCall(
  CALLABLE_OPTIONS,
  publicCall<Record<string, never>, { services: ServiceDto[] }>(async () => ({
    services: await listActiveServices(false),
  })),
);

export const listStaff = onCall(
  CALLABLE_OPTIONS,
  publicCall<Record<string, never>, { staff: StaffDto[] }>(async () => ({
    staff: await listActiveStaff(false),
  })),
);

export const getAvailability = onCall(
  CALLABLE_OPTIONS,
  publicCall<AvailabilityInput, AvailabilityResult>(async (input) =>
    calculateAvailability(input),
  ),
);

// --- Customer operations ----------------------------------------------------

export const createAppointment = onCall(
  CALLABLE_OPTIONS,
  userCall<
    { serviceId?: string; staffId?: string; startAt?: string; requestId?: string },
    AppointmentDto
  >(async (input, caller) =>
    createAppointmentFor({
      uid: caller.uid,
      serviceId: input.serviceId ?? "",
      staffId: input.staffId ?? "",
      startAt: input.startAt ?? "",
      requestId: input.requestId,
    }),
  ),
);

export const listMyAppointments = onCall(
  CALLABLE_OPTIONS,
  userCall<Record<string, never>, { appointments: AppointmentDto[] }>(
    async (_input, caller) => ({
      appointments: await listAppointmentsFor(caller.uid),
    }),
  ),
);

export const getMyAppointment = onCall(
  CALLABLE_OPTIONS,
  userCall<{ appointmentId?: string }, AppointmentDto>(async (input, caller) =>
    getMyAppointmentFor(caller.uid, input.appointmentId ?? ""),
  ),
);

export const cancelAppointment = onCall(
  CALLABLE_OPTIONS,
  userCall<{ appointmentId?: string }, AppointmentDto>(async (input, caller) =>
    cancelAppointmentFor({
      uid: caller.uid,
      isAdmin: caller.isAdmin,
      appointmentId: input.appointmentId ?? "",
    }),
  ),
);

export const ensureUserProfile = onCall(
  CALLABLE_OPTIONS,
  userCall<{ name?: string }, UserProfile>(async (input, caller) =>
    ensureProfile({
      uid: caller.uid,
      email: caller.email,
      name: input.name,
      isAdmin: caller.isAdmin,
    }),
  ),
);

export const getMyProfile = onCall(
  CALLABLE_OPTIONS,
  userCall<Record<string, never>, UserProfile>(async (_input, caller) =>
    readUserProfile({ uid: caller.uid, email: caller.email }),
  ),
);

export const updateMyProfile = onCall(
  CALLABLE_OPTIONS,
  userCall<{ name?: string; phone?: string }, UserProfile>(async (input, caller) =>
    writeUserProfile({
      uid: caller.uid,
      email: caller.email,
      name: input.name ?? "",
      phone: input.phone,
    }),
  ),
);

// --- Administrator: overview and catalogue ---------------------------------

export const getAdminOverview = onCall(
  CALLABLE_OPTIONS,
  adminCall<Record<string, never>, AdminOverview>(async () => buildAdminOverview()),
);

export const adminListServices = onCall(
  CALLABLE_OPTIONS,
  adminCall<Record<string, never>, { services: ServiceDto[] }>(async () => ({
    services: await listAllServices(),
  })),
);

export const adminGetService = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ serviceId?: string }, ServiceDto>(async (input) =>
    getServiceRecord(input.serviceId ?? ""),
  ),
);

export const adminSaveService = onCall(
  CALLABLE_OPTIONS,
  adminCall<ServiceInput, ServiceDto>(async (input, caller) => {
    const saved = await saveServiceRecord(input);
    logAdminAction(caller, "service.save", {
      serviceId: saved.id,
      name: saved.name,
      active: saved.active,
    });
    return saved;
  }),
);

export const adminSetServiceActive = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ serviceId?: string; isActive?: boolean }, ServiceDto>(async (input, caller) => {
    const saved = await setServiceActiveRecord(
      input.serviceId ?? "",
      input.isActive === true,
    );
    logAdminAction(caller, "service.setActive", {
      serviceId: saved.id,
      active: saved.active,
    });
    return saved;
  }),
);

export const adminListStaff = onCall(
  CALLABLE_OPTIONS,
  adminCall<Record<string, never>, { staff: StaffDto[] }>(async () => ({
    staff: await listAllStaff(),
  })),
);

export const adminGetStaff = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ staffId?: string }, StaffDto>(async (input) =>
    getStaffRecord(input.staffId ?? ""),
  ),
);

export const adminSaveStaff = onCall(
  CALLABLE_OPTIONS,
  adminCall<StaffInput, StaffDto>(async (input, caller) => {
    const saved = await saveStaffRecord(input);
    logAdminAction(caller, "staff.save", {
      staffId: saved.id,
      name: saved.name,
      active: saved.active,
      services: saved.serviceIds.length,
    });
    return saved;
  }),
);

export const adminSetStaffActive = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ staffId?: string; isActive?: boolean }, StaffDto>(async (input, caller) => {
    const saved = await setStaffActiveRecord(input.staffId ?? "", input.isActive === true);
    logAdminAction(caller, "staff.setActive", {
      staffId: saved.id,
      active: saved.active,
    });
    return saved;
  }),
);

// --- Administrator: schedules ----------------------------------------------

export const adminListSchedules = onCall(
  CALLABLE_OPTIONS,
  adminCall<Record<string, never>, { schedules: ScheduleDto[] }>(async () => ({
    schedules: await listSchedules(),
  })),
);

export const adminSaveWorkingHours = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ staffId?: string; workingHours?: WorkingHoursInput }, ScheduleDto>(
    async (input, caller) => {
      const saved = await saveSchedule(input.staffId ?? "", input.workingHours ?? {});
      logAdminAction(caller, "schedule.save", { staffId: saved.staffId });
      return saved;
    },
  ),
);

export const adminListExceptions = onCall(
  CALLABLE_OPTIONS,
  adminCall<
    { staffId?: string; fromDate?: string; toDate?: string },
    { exceptions: ScheduleExceptionDto[] }
  >(async (input) => ({
    exceptions: await listExceptionsForAdmin({
      staffId: input.staffId,
      fromDate: input.fromDate,
      toDate: input.toDate,
    }),
  })),
);

export const adminSaveExceptions = onCall(
  CALLABLE_OPTIONS,
  adminCall<ScheduleExceptionInput, { exceptions: ScheduleExceptionDto[] }>(
    async (input, caller) => {
      const created = await saveExceptionRecords(input);
      logAdminAction(caller, "scheduleException.save", {
        staffId: input.staffId,
        type: input.type,
        fromDate: input.fromDate,
        toDate: input.toDate ?? input.fromDate,
        count: created.length,
      });
      return { exceptions: created };
    },
  ),
);

export const adminDeleteException = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ exceptionId?: string }, { id: string }>(async (input, caller) => {
    const removed = await deleteExceptionRecord(input.exceptionId ?? "");
    logAdminAction(caller, "scheduleException.delete", { exceptionId: removed.id });
    return removed;
  }),
);

// --- Administrator: appointments -------------------------------------------

export const adminListAppointments = onCall(
  CALLABLE_OPTIONS,
  adminCall<
    { fromDate?: string; toDate?: string; staffId?: string; status?: string },
    { appointments: AdminAppointmentSummary[] }
  >(async (input) => ({
    appointments: await listAdminAppointments({
      fromDate: input.fromDate,
      toDate: input.toDate,
      staffId: input.staffId,
      status: input.status,
    }),
  })),
);

export const adminGetAppointment = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ appointmentId?: string }, AdminAppointmentSummary>(async (input) =>
    getAdminAppointmentRecord(input.appointmentId ?? ""),
  ),
);

export const adminReassignAppointment = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ appointmentId?: string; staffId?: string }, AppointmentDto>(
    async (input, caller) => {
      const updated = await reassignAppointmentFor({
        appointmentId: input.appointmentId ?? "",
        staffId: input.staffId ?? "",
        actorUid: caller.uid,
      });
      logAdminAction(caller, "appointment.reassign", {
        appointmentId: updated.id,
        staffId: updated.staffId,
      });
      return updated;
    },
  ),
);

// --- Notifications ----------------------------------------------------------

/**
 * Async worker: a booking/cancellation transaction writes a pending job, this
 * trigger delivers it. Delivery never affects whether the booking succeeded.
 */
export const onNotificationJobCreated = onDocumentCreated(
  {
    document: "notificationJobs/{jobId}",
    region: "us-central1",
    maxInstances: 10,
    timeoutSeconds: 60,
  },
  async (event) => {
    const jobId = event.params.jobId;
    if (!jobId) return;
    await runNotificationJob(jobId);
  },
);

// --- Administrator: notifications ------------------------------------------

export const adminListNotificationJobs = onCall(
  CALLABLE_OPTIONS,
  adminCall<
    { status?: string; limit?: number; appointmentId?: string },
    { notifications: AdminNotificationJob[] }
  >(async (input) => ({
    notifications: await listAdminNotifications({
      status: input.status,
      limit: input.limit,
      appointmentId: input.appointmentId,
    }),
  })),
);

export const adminRetryNotificationJob = onCall(
  CALLABLE_OPTIONS,
  adminCall<{ jobId?: string }, { outcome: string; notification: AdminNotificationJob }>(
    async (input, caller) => {
      const result = await retryAdminNotification(input.jobId ?? "");
      logAdminAction(caller, "notification.retry", {
        jobId: input.jobId,
        outcome: result.outcome,
      });
      return result;
    },
  ),
);
