import { useCallback, useEffect, useState } from 'react'
import type { Service } from '../features/services/serviceCatalog'
import type { TeamMember } from '../features/team/teamMembers'
import { errorMessage, fetchServices, fetchStaff } from '../lib/catalogApi'

export type LoadState = 'loading' | 'ready' | 'error'

function useResource<T>(loader: () => Promise<T>, initial: T) {
  const [state, setState] = useState<LoadState>('loading')
  const [data, setData] = useState<T>(initial)
  const [error, setError] = useState('')
  const [token, setToken] = useState(0)

  useEffect(() => {
    let active = true
    loader()
      .then((result) => {
        if (!active) return
        setData(result)
        setState('ready')
      })
      .catch((cause) => {
        if (!active) return
        setError(errorMessage(cause, 'We could not load the studio catalogue.'))
        setState('error')
      })

    return () => {
      active = false
    }
  }, [loader, token])

  const reload = useCallback(() => {
    setState('loading')
    setToken((current) => current + 1)
  }, [])

  return { state, data, error, reload }
}

export function useServices() {
  const { state, data, error, reload } = useResource<Service[]>(fetchServices, [])
  return { state, services: data, error, reload }
}

export function useStaff() {
  const { state, data, error, reload } = useResource<TeamMember[]>(fetchStaff, [])
  return { state, staff: data, error, reload }
}
