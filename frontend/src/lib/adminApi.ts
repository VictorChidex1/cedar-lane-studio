import { httpsCallable } from 'firebase/functions'
import { functions } from './firebase'
import type { Service } from '../features/services/serviceCatalog'
import type { TeamMember } from '../features/team/teamMembers'
import type { Appointment } from '../features/booking/types'

export type AdminOverview = {
  timeZone: string
  date: string
  counts: {
    todayConfirmed: number
    upcomingConfirmed: number
    activeServices: number
    activeStaff: number
  }
  today: Array<{
    id: string
    serviceName: string
    staffName: string
    startAt: string
    endAt: string
    status: string
  }>
}

export type ServiceInput = {
  id?: string
  name: string
  category: string
  description: string
  durationMinutes: number
  priceAmount: number
  currencyCode: string
  imageUrl: string
  imageAlt: string
  featured: boolean
  isActive: boolean
}

export type StaffInput = {
  id?: string
  name: string
  role: string
  serviceIds: string[]
  specialties: string[]
  bio: string
  imageUrl: string
  isActive: boolean
  bookable: boolean
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  const call = httpsCallable<Record<string, never>, AdminOverview>(functions, 'getAdminOverview')
  return (await call({})).data
}

export async function adminFetchServices(): Promise<Service[]> {
  const call = httpsCallable<Record<string, never>, { services: Service[] }>(
    functions,
    'adminListServices',
  )
  return (await call({})).data.services
}

export async function adminSaveService(input: ServiceInput): Promise<Service> {
  const call = httpsCallable<ServiceInput, Service>(functions, 'adminSaveService')
  return (await call(input)).data
}

export async function adminSetServiceActive(
  serviceId: string,
  isActive: boolean,
): Promise<Service> {
  const call = httpsCallable<{ serviceId: string; isActive: boolean }, Service>(
    functions,
    'adminSetServiceActive',
  )
  return (await call({ serviceId, isActive })).data
}

export async function adminFetchStaff(): Promise<TeamMember[]> {
  const call = httpsCallable<Record<string, never>, { staff: TeamMember[] }>(
    functions,
    'adminListStaff',
  )
  return (await call({})).data.staff
}

export async function adminSaveStaff(input: StaffInput): Promise<TeamMember> {
  const call = httpsCallable<StaffInput, TeamMember>(functions, 'adminSaveStaff')
  return (await call(input)).data
}

export async function adminSetStaffActive(
  staffId: string,
  isActive: boolean,
): Promise<TeamMember> {
  const call = httpsCallable<{ staffId: string; isActive: boolean }, TeamMember>(
    functions,
    'adminSetStaffActive',
  )
  return (await call({ staffId, isActive })).data
}

export type ScheduleDay = {
  isWorking: boolean
  startMinute: number
  endMinute: number
  breakStartMinute?: number
  breakEndMinute?: number
}

export type AdminSchedule = {
  staffId: string
  name: string
  isActive: boolean
  workingHours: Record<string, ScheduleDay>
}

export type AdminException = {
  id: string
  staffId: string
  staffName: string
  date: string
  type: string
  startAt?: string
  endAt?: string
  isFullDay: boolean
}

export const EXCEPTION_TYPES = [
  'annual-leave',
  'sick-leave',
  'public-holiday',
  'unavailable',
  'modified-hours',
] as const

export type ExceptionInput = {
  staffId: string
  type: string
  fromDate: string
  toDate?: string
  startTime?: string
  endTime?: string
}

export type AdminAppointment = {
  id: string
  customerId: string
  customerName: string
  customerEmail: string
  customerPhone: string
  staffId: string
  staffName: string
  serviceId: string
  serviceName: string
  startAt: string
  endAt: string
  status: string
  durationMinutes: number
  price: { amount: number; currencyCode: string }
  cancelledAt?: string
  timeZone: string
}

export async function fetchAdminSchedules(): Promise<AdminSchedule[]> {
  const call = httpsCallable<Record<string, never>, { schedules: AdminSchedule[] }>(
    functions,
    'adminListSchedules',
  )
  return (await call({})).data.schedules
}

export async function saveAdminWorkingHours(
  staffId: string,
  workingHours: Record<string, ScheduleDay>,
): Promise<AdminSchedule> {
  const call = httpsCallable<{ staffId: string; workingHours: Record<string, ScheduleDay> }, AdminSchedule>(
    functions,
    'adminSaveWorkingHours',
  )
  return (await call({ staffId, workingHours })).data
}

export async function fetchAdminExceptions(input: {
  staffId?: string
  fromDate?: string
  toDate?: string
}): Promise<AdminException[]> {
  const call = httpsCallable<typeof input, { exceptions: AdminException[] }>(
    functions,
    'adminListExceptions',
  )
  return (await call(input)).data.exceptions
}

export async function saveAdminExceptions(input: ExceptionInput): Promise<AdminException[]> {
  const call = httpsCallable<ExceptionInput, { exceptions: AdminException[] }>(
    functions,
    'adminSaveExceptions',
  )
  return (await call(input)).data.exceptions
}

export async function deleteAdminException(exceptionId: string): Promise<void> {
  const call = httpsCallable<{ exceptionId: string }, { id: string }>(
    functions,
    'adminDeleteException',
  )
  await call({ exceptionId })
}

export async function fetchAdminAppointments(input: {
  fromDate?: string
  toDate?: string
  staffId?: string
  status?: string
}): Promise<AdminAppointment[]> {
  const call = httpsCallable<typeof input, { appointments: AdminAppointment[] }>(
    functions,
    'adminListAppointments',
  )
  return (await call(input)).data.appointments
}

export async function fetchAdminAppointment(appointmentId: string): Promise<AdminAppointment> {
  const call = httpsCallable<{ appointmentId: string }, AdminAppointment>(
    functions,
    'adminGetAppointment',
  )
  return (await call({ appointmentId })).data
}

export async function reassignAdminAppointment(
  appointmentId: string,
  staffId: string,
): Promise<Appointment> {
  const call = httpsCallable<{ appointmentId: string; staffId: string }, Appointment>(
    functions,
    'adminReassignAppointment',
  )
  return (await call({ appointmentId, staffId })).data
}

export type AdminNotification = {
  id: string
  type: string
  status: string
  attempts: number
  lastError?: string
  createdAt?: string
  processedAt?: string
  appointmentId: string
  serviceName: string
  staffName: string
  customerName: string
  customerEmail: string
  startAt?: string
}

export async function fetchAdminNotifications(
  appointmentId?: string,
): Promise<AdminNotification[]> {
  const call = httpsCallable<
    { appointmentId?: string },
    { notifications: AdminNotification[] }
  >(functions, 'adminListNotificationJobs')
  return (await call(appointmentId ? { appointmentId } : {})).data.notifications
}

export async function retryAdminNotification(
  jobId: string,
): Promise<{ outcome: string; notification: AdminNotification }> {
  const call = httpsCallable<{ jobId: string }, { outcome: string; notification: AdminNotification }>(
    functions,
    'adminRetryNotificationJob',
  )
  return (await call({ jobId })).data
}
