import { describe, expect, it } from 'vitest'

const { getZonedParts, zonedTimeToDate } = await import(
  '../../functions/src/shared/time.js'
)

const TZ = 'America/New_York'

describe('studio timezone conversion', () => {
  it('resolves winter local time at UTC-5', () => {
    const instant = zonedTimeToDate('2027-01-15', 9 * 60, TZ)
    expect(instant.toISOString()).toBe('2027-01-15T14:00:00.000Z')
  })

  it('resolves summer local time at UTC-4', () => {
    const instant = zonedTimeToDate('2027-07-15', 9 * 60, TZ)
    expect(instant.toISOString()).toBe('2027-07-15T13:00:00.000Z')
  })

  it('handles the spring-forward transition day', () => {
    // 2027-03-14: clocks jump from 02:00 EST to 03:00 EDT.
    const instant = zonedTimeToDate('2027-03-14', 9 * 60, TZ)
    expect(instant.toISOString()).toBe('2027-03-14T13:00:00.000Z')
  })

  it('handles the fall-back transition day', () => {
    // 2027-11-07: clocks fall from 02:00 EDT to 01:00 EST.
    const instant = zonedTimeToDate('2027-11-07', 9 * 60, TZ)
    expect(instant.toISOString()).toBe('2027-11-07T14:00:00.000Z')
  })

  it('round-trips a local minute back to the same wall clock', () => {
    for (const date of ['2027-01-15', '2027-03-14', '2027-07-15', '2027-11-07']) {
      const minute = 10 * 60 + 15
      const parts = getZonedParts(zonedTimeToDate(date, minute, TZ), TZ)
      expect(parts.hour * 60 + parts.minute).toBe(minute)
    }
  })
})
