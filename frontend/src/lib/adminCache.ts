type Entry = { data: unknown; at: number }

const store = new Map<string, Entry>()
const inFlight = new Map<string, Promise<unknown>>()

export const ADMIN_CACHE_KEYS = {
  overview: 'admin:overview',
  services: 'admin:services',
  staff: 'admin:staff',
  schedules: 'admin:schedules',
  exceptions: 'admin:exceptions',
} as const

const TTL_MS = 60_000

export function readCached<T>(key: string, ttl = TTL_MS): T | undefined {
  const entry = store.get(key)
  if (!entry) return undefined
  if (Date.now() - entry.at > ttl) return undefined
  return entry.data as T
}

export function writeCached(key: string, data: unknown) {
  store.set(key, { data, at: Date.now() })
}

export function invalidateCached(...keys: string[]) {
  for (const key of keys) store.delete(key)
}

export function invalidateCachedPrefix(prefix: string) {
  for (const key of Array.from(store.keys())) {
    if (key.startsWith(prefix)) store.delete(key)
  }
}

/** Loads through the cache, de-duplicating concurrent requests for the same key. */
export function loadCached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const pending = inFlight.get(key)
  if (pending) return pending as Promise<T>

  const promise = loader()
    .then((data) => {
      writeCached(key, data)
      return data
    })
    .finally(() => {
      inFlight.delete(key)
    })

  inFlight.set(key, promise)
  return promise
}
