// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload, type TypedUser } from 'payload'
import config from '@/payload.config'

const EMAIL = 'role-test@example.test'
let payload: Payload
let user: TypedUser

describe('staff roles', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await payload.delete({ collection: 'users', where: { email: { equals: EMAIL } } })
    const doc = await payload.create({ collection: 'users', data: { email: EMAIL, password: 'test-password-1', roles: ['parts-editor'] } })
    user = { ...doc, collection: 'users' } as TypedUser
  })
  afterAll(async () => {
    await payload.delete({ collection: 'users', where: { email: { equals: EMAIL } } })
  })

  it('a visitor sees no staff accounts', async () => {
    await expect(payload.find({ collection: 'users', overrideAccess: false })).rejects.toThrow()
  })

  it('an editor sees only their own account', async () => {
    const res = await payload.find({ collection: 'users', overrideAccess: false, user })
    expect(res.docs.map((d) => d.email)).toEqual([EMAIL])
  })

  it('an editor cannot make themselves an admin', async () => {
    await payload.update({ collection: 'users', id: user.id, data: { roles: ['admin'] }, overrideAccess: false, user }).catch(() => null)
    expect((await payload.findByID({ collection: 'users', id: user.id })).roles).toEqual(['parts-editor'])
  })

  it('an editor cannot create accounts or change company settings', async () => {
    await expect(payload.create({ collection: 'users', data: { email: 'x@example.test', password: 'test-password-1', roles: ['admin'] }, overrideAccess: false, user })).rejects.toThrow()
    await expect(payload.updateGlobal({ slug: 'settings', data: { phone: '1' }, overrideAccess: false, user })).rejects.toThrow()
  })

  it('five wrong passwords lock the account', async () => {
    const attempt = (password: string) => payload.login({ collection: 'users', data: { email: EMAIL, password } })
    for (let i = 0; i < 5; i++) await expect(attempt('wrong')).rejects.toThrow()
    await expect(attempt('test-password-1')).rejects.toThrow()
  })
})
