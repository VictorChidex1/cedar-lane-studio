import { describe, expect, it } from 'vitest'

const { reservationId, requiredIntervals } = await import(
  '../../functions/src/modules/reservations/id.js'
)

const STEP = 15 * 60 * 1000
const BASE = Date.UTC(2026, 11, 10, 14, 0)

describe('reservation identifiers', () => {
  it('is deterministic for the same staff member and interval', () => {
    expect(reservationId('staff_a', BASE)).toBe(`res_staff_a_${BASE}`)
    expect(reservationId('staff_a', BASE)).toBe(reservationId('staff_a', BASE))
  })

  it('differs across staff members and intervals', () => {
    expect(reservationId('staff_a', BASE)).not.toBe(reservationId('staff_b', BASE))
    expect(reservationId('staff_a', BASE)).not.toBe(reservationId('staff_a', BASE + STEP))
  })

  it('produces one interval per 15-minute step', () => {
    const intervals = requiredIntervals(BASE, BASE + 60 * 60000, STEP)
    expect(intervals).toHaveLength(4)
    expect(intervals[0]).toBe(BASE)
    expect(intervals[3]).toBe(BASE + 3 * STEP)
  })

  it('excludes the end boundary', () => {
    const intervals = requiredIntervals(BASE, BASE + STEP, STEP)
    expect(intervals).toEqual([BASE])
  })
})
