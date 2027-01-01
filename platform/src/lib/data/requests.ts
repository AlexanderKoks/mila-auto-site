import 'server-only'
import { payloadClient } from '../payload'
import type { Locale } from '@/i18n/config'

type Consent = { smsConsent: boolean; consentText: string; locale: Locale; utm?: Record<string, string> }

/** Writes go through these functions only (server actions call them after validation). */
export async function createLead(data: {
  type: 'part' | 'vehicle' | 'service' | 'trade-in' | 'general'
  part?: number
  name: string
  phone: string
  email?: string
  message?: string
} & Consent) {
  const payload = await payloadClient()
  // The id comes from a hidden form field: only a part that is on the site counts
  if (data.part && !(await payload.find({ collection: 'parts', where: { id: { equals: data.part } }, limit: 1, depth: 0, overrideAccess: false })).docs.length) return null
  return payload.create({
    collection: 'leads',
    overrideAccess: true,
    data: { ...data, consentAt: data.smsConsent ? new Date().toISOString() : undefined },
  })
}
