import { describe, expect, it } from 'vitest'

const {
  requireString,
  requireInteger,
  requireNumber,
  requireOneOf,
  requireDateKey,
  requireClockTime,
  requireMinuteOfDay,
  requireOptionalString,
} = await import('../../functions/src/shared/validation.js')

describe('shared validation', () => {
  it('trims strings and enforces length', () => {
    expect(requireString('  ab  ', 'Name', 2, 5)).toBe('ab')
    expect(() => requireString('a', 'Name', 2, 5)).toThrowError(/2–5/)
    expect(() => requireString(42, 'Name', 2, 5)).toThrowError(/2–5/)
  })

  it('treats missing optional strings as empty', () => {
    expect(requireOptionalString(undefined, 'Bio', 10)).toBe('')
  })

  it('enforces numeric ranges and steps', () => {
    expect(requireNumber('12.5', 'Price', 0, 100)).toBe(12.5)
    expect(() => requireNumber(-1, 'Price', 0, 100)).toThrowError(/between/)
    expect(requireInteger(30, 'Duration', 15, 480, 15)).toBe(30)
    expect(() => requireInteger(20, 'Duration', 15, 480, 15)).toThrowError(/15-unit steps/)
    expect(() => requireInteger(30.5, 'Duration', 15, 480)).toThrowError(/whole number/)
  })

  it('rejects values outside the allowed set', () => {
    expect(requireOneOf('Hair', ['Hair', 'Beauty'], 'Category')).toBe('Hair')
    expect(() => requireOneOf('Pets', ['Hair', 'Beauty'], 'Category')).toThrowError(
      /not a valid choice/,
    )
  })

  it('validates date keys', () => {
    expect(requireDateKey('2026-12-10', 'Date')).toBe('2026-12-10')
    expect(() => requireDateKey('10/12/2026', 'Date')).toThrowError(/YYYY-MM-DD/)
  })

  it('parses clock times on 15-minute boundaries', () => {
    expect(requireClockTime('09:15', 'Start')).toBe(555)
    expect(() => requireClockTime('09:20', 'Start')).toThrowError(/15-minute steps/)
    expect(() => requireClockTime('9:15', 'Start')).toThrowError(/HH:MM/)
  })

  it('validates minute-of-day values', () => {
    expect(requireMinuteOfDay(1020, 'End')).toBe(1020)
    expect(requireMinuteOfDay(1440, 'End', 15, true)).toBe(1440)
    expect(() => requireMinuteOfDay(1440, 'End')).toThrowError(/between/)
    expect(() => requireMinuteOfDay(1021, 'End')).toThrowError(/15-minute steps/)
  })
})
