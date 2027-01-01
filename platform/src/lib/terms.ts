import type { Locale } from '@/i18n/config'
import { getPartsDict } from '@/i18n/parts'
import { getServicesDict } from '@/i18n/services'
import type { Setting } from '@/payload-types'
import { confirmed, isLive, withoutNotes } from './live'

type Terms = Pick<Setting, 'warrantyShort' | 'warrantyText' | 'shippingText' | 'returnsText' | 'faqCost' | 'faqAppointment' | 'faqLanguages'>

/**
 * Warranty, shipping, returns and common answers: what the owner confirmed (Company settings → Terms & answers),
 * else the built-in text. null = nothing confirmed yet, and the live site hides the row.
 */
export function termsFrom(s: Terms, locale: Locale, live = isLive) {
  const sv = getServicesDict(locale)
  const pt = getPartsDict(locale)
  const or = (v: string | null | undefined, builtIn: string) => confirmed(v?.trim() || builtIn, live)
  const answers = [s.faqCost, null, s.faqAppointment, s.faqLanguages] // same order as the built-in questions
  const warranty = s.warrantyText?.trim()
  return {
    warrantyShort: or(s.warrantyShort, sv.warrantyShort),
    warrantyText: or(warranty, sv.warrantyLong),
    warrantyBadge: or(warranty && `${sv.warranty}: ${warranty}`, sv.badges[2]),
    /** "What the price includes" card; `note` marks the built-in placeholder. */
    warrantyCard: or(warranty && `${warranty}.`.replace(/\.\.$/, '.'), sv.prices[2].d),
    warrantyIsPlaceholder: !warranty,
    shipping: or(s.shippingText, pt.shippingVal),
    returns: or(s.returnsText, pt.returnsVal),
    faq: sv.faq.map((f, i) => ({ q: f.q, a: withoutNotes(answers[i]?.trim() || f.a, live) })),
  }
}
