import { httpsCallable } from 'firebase/functions'
import { functions } from './firebase'
import type { Service } from '../features/services/serviceCatalog'
import type { TeamMember } from '../features/team/teamMembers'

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
