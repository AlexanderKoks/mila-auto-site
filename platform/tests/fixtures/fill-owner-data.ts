/**
 * Fills a LOCAL test database with sample owner data, as if everything in "Before opening to customers" was entered.
 * CI then builds the site in production mode: with the data in, no [placeholder] may be left anywhere.
 */
import { getPayload } from 'payload'
import config from '../../src/payload.config'

if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? '')) throw new Error('Test data goes to a local database only')

const payload = await getPayload({ config })
const L = ['en', 'es', 'ru'] as const

await payload.updateGlobal({
  slug: 'settings',
  locale: 'en',
  data: {
    contactsConfirmed: true,
    ebayStoreUrl: 'https://www.ebay.com/str/sample',
    social: { google: 'https://maps.google.com/?cid=1', instagram: 'https://www.instagram.com/sample' },
  },
})
for (const locale of L) {
  await payload.updateGlobal({
    slug: 'settings',
    locale,
    data: {
      warrantyShort: `W-SHORT-${locale}`,
      warrantyText: `W-FULL-${locale}`,
      shippingText: `SHIP-${locale}`,
      returnsText: `RETURNS-${locale}`,
      faqCost: `A-COST-${locale}`,
      faqAppointment: `A-APPT-${locale}`,
      faqLanguages: `A-LANG-${locale}`,
    },
  })
  await payload.updateGlobal({
    slug: 'home-page',
    locale,
    data: {
      stats: [1, 2, 3, 4].map((n) => ({ value: `${n}0+`, label: `FACT-${n}-${locale}` })),
      reviewsScore: `4.9 / 5 · 120 · ${locale}`,
      reviews: [{ text: `REVIEW-${locale}`, name: 'Sample N.', date: 'May 2026', stars: 5 }],
    },
  })
}
const { docs } = await payload.find({ collection: 'services', limit: 100, depth: 0 })
for (const s of docs)
  for (const locale of L) await payload.update({ collection: 'services', id: s.id, locale, data: { timeText: `TIME-${locale}`, ...(s.priceFrom != null && locale === 'en' ? { priceFrom: s.priceFrom + 1 } : {}) } })
payload.logger.info(`[fixture] owner data filled, ${docs.length} services`)
