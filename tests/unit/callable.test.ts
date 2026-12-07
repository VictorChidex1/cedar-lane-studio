import { describe, expect, it } from 'vitest'

const { adminCall, publicCall, userCall } = await import(
  '../../functions/src/shared/callable.js'
)
const { BookingError } = await import('../../functions/src/shared/errors.js')

type FakeRequest = Parameters<ReturnType<typeof adminCall>>[0]

function request(data: unknown, auth?: unknown) {
  return { data, auth } as unknown as FakeRequest
}

describe('callable wrappers', () => {
  it('rejects anonymous callers on user handlers', async () => {
    const handler = userCall(async (_input: Record<string, never>, caller) => caller.uid)
    await expect(handler(request({}, undefined))).rejects.toMatchObject({
      code: 'unauthenticated',
    })
  })

  it('passes the caller through for signed-in users', async () => {
    const handler = userCall(async (_input: Record<string, never>, caller) => caller.uid)
    await expect(
      handler(request({}, { uid: 'user_1', token: { email: 'a@b.c' } })),
    ).resolves.toBe('user_1')
  })

  it('rejects a customer on admin handlers', async () => {
    const handler = adminCall(async (_input: Record<string, never>, caller) => caller.uid)
    await expect(
      handler(request({}, { uid: 'user_1', token: { admin: false } })),
    ).rejects.toMatchObject({ code: 'permission-denied' })
  })

  it('allows an admin and exposes isAdmin', async () => {
    const handler = adminCall(async (_input: Record<string, never>, caller) => caller.isAdmin)
    await expect(
      handler(request({}, { uid: 'admin_1', token: { admin: true } })),
    ).resolves.toBe(true)
  })

  it('maps domain errors to their callable code', async () => {
    const handler = publicCall(async () => {
      throw new BookingError('invalid-argument', 'bad input')
    })
    await expect(handler(request({}))).rejects.toMatchObject({
      code: 'invalid-argument',
      message: 'bad input',
    })
  })

  it('hides unexpected errors behind an internal code', async () => {
    const handler = publicCall(async () => {
      throw new Error('database exploded')
    })
    await expect(handler(request({}))).rejects.toMatchObject({
      code: 'internal',
    })
  })
})
