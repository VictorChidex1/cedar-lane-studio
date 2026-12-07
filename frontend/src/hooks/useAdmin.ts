import { useCallback, useEffect, useState } from 'react'
import type { Service } from '../features/services/serviceCatalog'
import type { TeamMember } from '../features/team/teamMembers'
import {
  adminFetchServices,
  adminFetchStaff,
  fetchAdminAppointments,
  fetchAdminExceptions,
  fetchAdminNotifications,
  fetchAdminSchedules,
  fetchAdminOverview,
  type AdminAppointment,
  type AdminException,
  type AdminNotification,
  type AdminOverview,
  type AdminSchedule,
} from '../lib/adminApi'
import { errorMessage } from '../lib/catalogApi'
import {
  ADMIN_CACHE_KEYS,
  invalidateCached,
  loadCached,
  readCached,
  writeCached,
} from '../lib/adminCache'
import type { LoadState } from './useCatalog'

function useAdminResource<T>(
  key: string,
  loader: () => Promise<T>,
  initial: T,
  fallback: string,
) {
  const cached = readCached<T>(key)
  const [state, setState] = useState<LoadState>(cached === undefined ? 'loading' : 'ready')
  const [data, setData] = useState<T>(cached ?? initial)
  const [error, setError] = useState('')
  const [token, setToken] = useState(0)

  useEffect(() => {
    let active = true

    // Stale-while-revalidate: cached data renders immediately, the refresh
    // happens quietly in the background.
    loadCached(key, loader)
      .then((result) => {
        if (!active) return
        setData(result)
        setError('')
        setState('ready')
      })
      .catch((cause) => {
        if (!active) return
        if (readCached<T>(key) !== undefined) return
        setError(errorMessage(cause, fallback))
        setState('error')
      })

    return () => {
      active = false
    }
  }, [key, loader, token, fallback])

  const reload = useCallback(() => {
    invalidateCached(key)
    setState('loading')
    setToken((current) => current + 1)
  }, [key])

  const update = useCallback(
    (next: T | ((current: T) => T)) => {
      setData((current) => {
        const value =
          typeof next === 'function' ? (next as (input: T) => T)(current) : next
        writeCached(key, value)
        return value
      })
    },
    [key],
  )

  return { state, data, error, reload, setData: update }
}

export function useAdminOverview() {
  const { state, data, error, reload } = useAdminResource<AdminOverview | null>(
    ADMIN_CACHE_KEYS.overview,
    fetchAdminOverview,
    null,
    'We could not load the studio overview.',
  )
  return { state, overview: data, error, reload }
}

export function useAdminServices() {
  const { state, data, error, reload, setData } = useAdminResource<Service[]>(
    ADMIN_CACHE_KEYS.services,
    adminFetchServices,
    [],
    'We could not load the service catalogue.',
  )
  return { state, services: data, error, reload, setServices: setData }
}

export function useAdminStaff() {
  const { state, data, error, reload, setData } = useAdminResource<TeamMember[]>(
    ADMIN_CACHE_KEYS.staff,
    adminFetchStaff,
    [],
    'We could not load the team.',
  )
  return { state, staff: data, error, reload, setStaff: setData }
}

const loadExceptionList = () => fetchAdminExceptions({})

export function useAdminSchedules() {
  const { state, data, error, reload, setData } = useAdminResource<AdminSchedule[]>(
    ADMIN_CACHE_KEYS.schedules,
    fetchAdminSchedules,
    [],
    'We could not load working hours.',
  )
  return { state, schedules: data, error, reload, setSchedules: setData }
}

export function useAdminExceptions() {
  const { state, data, error, reload, setData } = useAdminResource<AdminException[]>(
    ADMIN_CACHE_KEYS.exceptions,
    loadExceptionList,
    [],
    'We could not load schedule exceptions.',
  )
  return { state, exceptions: data, error, reload, setExceptions: setData }
}

export function useAdminAppointments(filters: {
  fromDate: string
  toDate: string
  staffId?: string
  status?: string
}) {
  const { fromDate, toDate, staffId, status } = filters
  const loader = useCallback(
    () => fetchAdminAppointments({ fromDate, toDate, staffId, status }),
    [fromDate, toDate, staffId, status],
  )
  const key = `admin:appointments:${fromDate}:${toDate}:${staffId ?? ''}:${status ?? ''}`
  const { state, data, error, reload } = useAdminResource<AdminAppointment[]>(
    key,
    loader,
    [],
    'We could not load appointments.',
  )
  return { state, appointments: data, error, reload }
}

export function useAdminNotifications() {
  const { state, data, error, reload, setData } = useAdminResource<AdminNotification[]>(
    'admin:notifications',
    fetchAdminNotifications,
    [],
    'We could not load notification jobs.',
  )
  return { state, notifications: data, error, reload, setNotifications: setData }
}
