import { httpsCallable } from 'firebase/functions'
import { functions } from './firebase'
import type { Service } from '../features/services/serviceCatalog'
import type { TeamMember } from '../features/team/teamMembers'

// Firestore is the source of truth; these callables are the only way the public
// site reads services and staff.

export async function fetchServices(): Promise<Service[]> {
  const call = httpsCallable<Record<string, never>, { services: Service[] }>(
    functions,
    'listServices',
  )
  const result = await call({})
  return result.data.services
}

export async function fetchStaff(): Promise<TeamMember[]> {
  const call = httpsCallable<Record<string, never>, { staff: TeamMember[] }>(
    functions,
    'listStaff',
  )
  const result = await call({})
  return result.data.staff.map((member) => ({ ...member, bookable: member.bookable !== false }))
}

export function errorMessage(error: unknown, fallback: string) {
  const message = (error as { message?: string } | null)?.message
  return message?.trim() || fallback
}
