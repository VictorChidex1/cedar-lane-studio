import { useCallback, useEffect, useState } from 'react'
import type { LoadState } from './useCatalog'
import { fetchMyProfile, type MyProfile } from '../lib/accountApi'
import { errorMessage } from '../lib/catalogApi'

export function useProfile() {
  const [state, setState] = useState<LoadState>('loading')
  const [profile, setProfile] = useState<MyProfile | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setState('loading')
    setError('')
    try {
      setProfile(await fetchMyProfile())
      setState('ready')
    } catch (cause) {
      setError(errorMessage(cause, 'We could not load your profile.'))
      setState('error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return { state, profile, error, reload: load, setProfile }
}
