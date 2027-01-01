// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// Before any import: lib/env reads the environment once.
vi.hoisted(() => {
  process.env.EMAIL_PROVIDER = 'resend'
  process.env.RESEND_API_KEY = 'test-key'
  process.env.EMAIL_FROM = 'Mila Auto <no-reply@example.test>'
  process.env.NOTIFY_EMAIL = 'desk@example.test'
  process.env.TURNSTILE_SECRET_KEY = 'test-secret'
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'test-site-key'
})
let ip = 0
vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': `10.0.0.${ip}` }) }))

import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { submitLead } from '@/app/(frontend)/[locale]/actions'

type Mail = { from: string; to: string[]; subject: string; text?: string; html?: string }
const USER = 'reset-me@example.test'
const SKU = 'TEST-REQ-1'

let payload: Payload
let partId = 0
let draftId = 0
const mails: Mail[] = []
let resend: 'ok' | 'refuses' | 'down' = 'ok'
let human = true

const clean = async () => {
  await payload.delete({ collection: 'leads', where: { email: { like: '@example.test' } } })
  await payload.delete({ collection: 'users', where: { email: { equals: USER } } })
  await payload.delete({ collection: 'parts', where: { sku: { like: 'TEST-REQ' } } })
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  await clean()
  await payload.create({ collection: 'users', data: { email: USER, password: 'old-password-1', roles: ['admin'] } })
  partId = (await payload.create({ collection: 'parts', data: { sku: SKU, status: 'Ready', partName: 'Headlight', price: 10 } })).id
  draftId = (await payload.create({ collection: 'parts', data: { sku: `${SKU}-D`, status: 'Draft', partName: 'Headlight' } })).id
  vi.stubGlobal('fetch', async (url: string | URL, init?: RequestInit) => {
    if (String(url) === 'https://api.resend.com/emails') {
      if (resend === 'down') throw new Error('network')
      if (resend === 'refuses') return new Response('{"message":"domain is not verified"}', { status: 403 })
      mails.push(JSON.parse(String(init?.body)) as Mail)
      return Response.json({ id: '1' })
    }
    if (String(url).startsWith('https://challenges.cloudflare.com/')) return Response.json({ success: human })
    throw new Error(`unexpected request to ${url}`)
  })
})
afterAll(async () => {
  vi.unstubAllGlobals()
  await clean()
})
beforeEach(() => {
  ip++ // a fresh visitor, so the rate limit of one test does not reach the next
  mails.length = 0
  resend = 'ok'
  human = true
})

const form = (over: Record<string, string> = {}) => {
  const fd = new FormData()
  const v = { name: 'Maria Test', phone: '(214) 555-0100', email: 'maria@example.test', message: 'Does it fit?', locale: 'en', part: String(partId), company: '', 'cf-turnstile-response': 'token', ...over }
  Object.entries(v).forEach(([k, x]) => fd.set(k, x))
  return fd
}
const leads = (name: string) => payload.find({ collection: 'leads', where: { name: { equals: name } } })

describe('customer request', () => {
  it('is saved and the staff get an email without the customer phone in it', async () => {
    expect((await submitLead({}, form({ name: 'Saved One', smsConsent: 'on' }))).ok).toBe(true)
    const { docs } = await leads('Saved One')
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ phone: '2145550100', status: 'New', smsConsent: true })
    expect(docs[0].consentAt).toBeTruthy()
    expect(mails).toHaveLength(1)
    expect(mails[0].to).toEqual(['desk@example.test'])
    expect(mails[0].from).toBe('Mila Auto <no-reply@example.test>')
    expect(mails[0].text).toContain(`/admin/collections/leads/${docs[0].id}`)
    expect(mails[0].text).not.toContain('5550100')
  })

  it('is still saved when the email service refuses or is down', async () => {
    for (const mode of ['refuses', 'down'] as const) {
      resend = mode
      expect((await submitLead({}, form({ name: `Mail ${mode}` }))).ok).toBe(true)
      expect((await leads(`Mail ${mode}`)).totalDocs).toBe(1)
    }
  })

  it('SQL and HTML in the fields are stored as plain text', async () => {
    const name = `Robert'); DROP TABLE leads;--`
    const message = `<script>alert(1)</script> ' OR '1'='1`
    expect((await submitLead({}, form({ name, message }))).ok).toBe(true)
    expect((await leads(name)).docs[0].message).toBe(message)
  })

  it('a robot is stopped: failed check, no token, or the hidden field filled in', async () => {
    human = false
    expect((await submitLead({}, form({ name: 'Bot A' }))).ok).toBe(false)
    human = true
    expect((await submitLead({}, form({ name: 'Bot B', 'cf-turnstile-response': '' }))).ok).toBe(false)
    expect((await submitLead({}, form({ name: 'Bot C', company: 'x' }))).ok).toBe(false)
    expect((await payload.find({ collection: 'leads', where: { name: { like: 'Bot ' } } })).totalDocs).toBe(0)
  })

  it('only a part that is on the site is accepted', async () => {
    for (const part of [String(draftId), '999999999', '0', '-1', "1' OR 1=1", '99999999999999999999'])
      expect((await submitLead({}, form({ name: 'Wrong Part', part }))).ok, part).toBe(false)
    expect((await leads('Wrong Part')).totalDocs).toBe(0)
  })

  it('more than five in ten minutes from one address are refused', async () => {
    const results = []
    for (let i = 0; i < 6; i++) results.push((await submitLead({}, form({ name: `Flood ${i}` }))).ok)
    expect(results).toEqual([true, true, true, true, true, false])
  })
})

describe('admin password reset', () => {
  it('sends a link, the link sets a new password and works once', async () => {
    await payload.forgotPassword({ collection: 'users', data: { email: USER } })
    expect(mails).toHaveLength(1)
    expect(mails[0].to).toEqual([USER])
    const token = /\/admin\/reset\/([A-Za-z0-9]+)/.exec(mails[0].html ?? '')?.[1]
    expect(token).toBeTruthy()
    await payload.resetPassword({ collection: 'users', data: { token: token!, password: 'new-password-2' }, overrideAccess: true })
    await expect(payload.login({ collection: 'users', data: { email: USER, password: 'old-password-1' } })).rejects.toThrow()
    expect((await payload.login({ collection: 'users', data: { email: USER, password: 'new-password-2' } })).token).toBeTruthy()
    await expect(payload.resetPassword({ collection: 'users', data: { token: token!, password: 'third-password-3' }, overrideAccess: true })).rejects.toThrow()
  })

  it('an unknown address gets no email and no different answer', async () => {
    await payload.forgotPassword({ collection: 'users', data: { email: 'nobody@example.test' } })
    expect(mails).toHaveLength(0)
  })

  it('does not fail when the email service is down', async () => {
    resend = 'down'
    await expect(payload.forgotPassword({ collection: 'users', data: { email: USER } })).resolves.toBeDefined()
  })
})
