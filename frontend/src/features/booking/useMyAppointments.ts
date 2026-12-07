import { useCallback, useEffect, useState } from 'react'
import { BookingApiError, fetchMyAppointments } from '../../lib/bookingApi'
import type { Appointment } from './types'

type ListState = 'loading' | 'ready' | 'error'

export function useMyAppointments() {
  const [state, setState] = useState<ListState>('loading')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [error, setError] = useState('')

  const load = useCallback(async (showLoading: boolean) => {
    if (showLoading) {
      setState('loading')
      setError('')
    }
    try {
      const result = await fetchMyAppointments()
      setAppointments(result)
      setState('ready')
    } catch (cause) {
      setError(
        cause instanceof BookingApiError
          ? cause.message
          : 'We could not load your appointments.',
      )
      setState('error')
    }
  }, [])

  useEffect(() => {
    void load(false)
  }, [load])

  const reload = useCallback(() => load(true), [load])

  return { state, appointments, error, reload, setAppointments }
}
