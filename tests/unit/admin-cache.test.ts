import { describe, expect, it } from 'vitest'

const {
  ADMIN_CACHE_KEYS,
  invalidateCached,
  loadCached,
  readCached,
  writeCached,
} = await import('../../frontend/src/lib/adminCache.js')

describe('admin cache', () => {
  it('returns cached data for a key', () => {
    writeCached('test:key', { value: 1 })
    expect(readCached('test:key')).toEqual({ value: 1 })
  })

  it('drops data once invalidated', () => {
    writeCached('test:invalidate', 'value')
    invalidateCached('test:invalidate')
    expect(readCached('test:invalidate')).toBeUndefined()
  })

  it('de-duplicates concurrent loads for the same key', async () => {
    let calls = 0
    const loader = async () => {
      calls += 1
      await new Promise((resolve) => setTimeout(resolve, 10))
      return 'result'
    }

    const [first, second] = await Promise.all([
      loadCached('test:dedupe', loader),
      loadCached('test:dedupe', loader),
    ])

    expect(first).toBe('result')
    expect(second).toBe('result')
    expect(calls).toBe(1)
    expect(readCached('test:dedupe')).toBe('result')
  })

  it('exposes stable keys for the admin datasets', () => {
    expect(Object.values(ADMIN_CACHE_KEYS)).toEqual([
      'admin:overview',
      'admin:services',
      'admin:staff',
      'admin:schedules',
      'admin:exceptions',
    ])
  })
})
