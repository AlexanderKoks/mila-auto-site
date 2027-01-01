import { describe, expect, it } from 'vitest'
import { confirmed, withoutNotes } from '@/lib/live'
import { launchChecks } from '@/lib/launch'
import { termsFrom } from '@/lib/terms'
import { parseFrom, recipients } from '@/lib/payload-email'

describe('unconfirmed texts', () => {
  it('are hidden on the live site and shown in the pilot', () => {
    expect(confirmed('[12-month] warranty', true)).toBeNull()
    expect(confirmed('[12-month] warranty', false)).toBe('[12-month] warranty')
    expect(confirmed('12-month warranty', true)).toBe('12-month warranty')
    expect(confirmed('', false)).toBeNull()
  })

  it('a note at the end of a sentence is dropped, the sentence stays', () => {
    expect(withoutNotes('Yes, we do. [Owner to confirm]', true)).toBe('Yes, we do.')
    expect(withoutNotes('Yes, we do. [Owner to confirm]', false)).toBe('Yes, we do. [Owner to confirm]')
  })
})

describe('admin email', () => {
  it('reads the sender from EMAIL_FROM', () => {
    expect(parseFrom('Mila Auto <no-reply@example.com>')).toEqual({ name: 'Mila Auto', address: 'no-reply@example.com' })
    expect(parseFrom('no-reply@example.com')).toEqual({ name: 'Mila Auto', address: 'no-reply@example.com' })
  })

  it('accepts one or many recipients', () => {
    expect(recipients('a@example.com')).toEqual(['a@example.com'])
    expect(recipients(['a@example.com', { name: 'B', address: 'b@example.com' }])).toEqual(['a@example.com', 'b@example.com'])
    expect(recipients(undefined)).toEqual([])
  })
})

describe('launch list', () => {
  const pilot = { SITE_URL: 'https://x.vercel.app', EMAIL_PROVIDER: 'console', EMAIL_FROM: 'M <a@example.com>', SITE_STAGE: 'pilot' } as const
  const left = (...a: Parameters<typeof launchChecks>) => launchChecks(...a).filter((x) => !x.done)

  it('names example prices and missing setup', () => {
    const open = left({ services: [{ slug: 'diagnostics', priceFrom: 89, timeText: '[45 min]' }], settings: {}, home: null }, pilot as never)
    expect(open.map((x) => x.what)).toContain('Service prices confirmed (1 still equal the pilot example)')
    expect(open.map((x) => x.what)).toContain('Own domain')
  })

  it('has no price item once the price is changed', () => {
    const open = left({ services: [{ slug: 'diagnostics', priceFrom: 95 }], settings: {}, home: null }, pilot as never)
    expect(open.some((x) => x.what.startsWith('Service prices'))).toBe(false)
  })
})

describe('warranty, shipping and answers', () => {
  it('unconfirmed ones are hidden on the live site and the answers lose their notes', () => {
    for (const locale of ['en', 'es', 'ru'] as const) {
      const t = termsFrom({}, locale, true)
      expect([t.warrantyShort, t.warrantyText, t.warrantyBadge, t.warrantyCard, t.shipping, t.returns]).toEqual(Array(6).fill(null))
      expect(t.faq).toHaveLength(4)
      expect(t.faq.map((f) => f.a).join(' ')).not.toContain('[')
    }
  })

  it('the owner\'s texts win over the built-in ones', () => {
    const t = termsFrom({ warrantyShort: '6 mo', warrantyText: '6 months on labor', returnsText: '14 days', faqAppointment: 'Walk-ins are welcome.' }, 'en', true)
    expect(t.warrantyShort).toBe('6 mo')
    expect(t.warrantyBadge).toBe('Warranty: 6 months on labor')
    expect(t.warrantyCard).toBe('6 months on labor.')
    expect(t.returns).toBe('14 days')
    expect(t.faq[2].a).toBe('Walk-ins are welcome.')
  })
})
