import { httpsCallable } from 'firebase/functions'
import { functions } from './firebase'
import type { Appointment, AvailabilityResult } from '../features/booking/types'

export class BookingApiError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'BookingApiError'
    this.code = code
  }
}

function toBookingError(error: unknown): never {
  const raw = error as { code?: string; message?: string } | null
  const code = (raw?.code ?? 'unknown').replace(/^functions\//, '')
  const message = raw?.message?.trim() || 'Something went wrong. Please try again.'
  throw new BookingApiError(code, message)
}

// Every booking read/write goes through Cloud Functions. The browser never
// touches Firestore directly, so availability decisions stay server-side.

export async function fetchAvailability(input: {
  serviceId: string
  staffId: string
  fromDate?: string
  toDate?: string
}): Promise<AvailabilityResult> {
  const call = httpsCallable<typeof input, AvailabilityResult>(functions, 'getAvailability')
  try {
    return (await call(input)).data
  } catch (error) {
    return toBookingError(error)
  }
}

export async function createBooking(input: {
  serviceId: string
  staffId: string
  startAt: string
  requestId: string
}): Promise<Appointment> {
  const call = httpsCallable<typeof input, Appointment>(functions, 'createAppointment')
  try {
    return (await call(input)).data
  } catch (error) {
    return toBookingError(error)
  }
}

export async function fetchAppointment(appointmentId: string): Promise<Appointment> {
  const call = httpsCallable<{ appointmentId: string }, Appointment>(
    functions,
    'getMyAppointment',
  )
  try {
    return (await call({ appointmentId })).data
  } catch (error) {
    return toBookingError(error)
  }
}

export async function fetchMyAppointments(): Promise<Appointment[]> {
  const call = httpsCallable<Record<string, never>, { appointments: Appointment[] }>(
    functions,
    'listMyAppointments',
  )
  try {
    return (await call({})).data.appointments
  } catch (error) {
    return toBookingError(error)
  }
}

export async function cancelBooking(appointmentId: string): Promise<Appointment> {
  const call = httpsCallable<{ appointmentId: string }, Appointment>(
    functions,
    'cancelAppointment',
  )
  try {
    return (await call({ appointmentId })).data
  } catch (error) {
    return toBookingError(error)
  }
}
