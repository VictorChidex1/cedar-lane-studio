import { describe, expect, it } from 'vitest'

const { requireAdmin } = await import('../../functions/src/shared/auth.js')

describe('requireAdmin', () => {
  it('rejects an anonymous caller', () => {
    expect(() => requireAdmin(undefined)).toThrowError(/sign in/i)
    try {
      requireAdmin(undefined)
    } catch (error) {
      expect((error as { code?: string }).code).toBe('unauthenticated')
    }
  })

  it('rejects a signed-in customer without the claim', () => {
    try {
      requireAdmin({ uid: 'user_1', token: { email: 'customer@example.com' } })
      throw new Error('expected requireAdmin to throw')
    } catch (error) {
      expect((error as { code?: string }).code).toBe('permission-denied')
    }
  })

  it('rejects a non-boolean admin claim', () => {
    try {
      requireAdmin({ uid: 'user_1', token: { admin: 'true' } })
      throw new Error('expected requireAdmin to throw')
    } catch (error) {
      expect((error as { code?: string }).code).toBe('permission-denied')
    }
  })

  it('returns the caller when the claim is true', () => {
    const caller = requireAdmin({
      uid: 'admin_1',
      token: { admin: true, email: 'admin@example.com' },
    })
    expect(caller).toEqual({
      uid: 'admin_1',
      email: 'admin@example.com',
      isAdmin: true,
    })
  })
})
