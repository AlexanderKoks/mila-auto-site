import type { HomePage, Service, Setting } from '@/payload-types'
import { services as seedServices } from '@/seed/services'
import { env } from './env'
import { parseFrom } from './payload-email'
import { hasNote } from './live'

/**
 * What still has to be done before the site takes customers. Shown on the admin start screen.
 * Names only: no key or address is ever printed.
 */
export type LaunchCheck = { done: boolean; what: string; where: string }

type Env = Pick<typeof env, 'SITE_URL' | 'EMAIL_PROVIDER' | 'RESEND_API_KEY' | 'EMAIL_FROM' | 'NOTIFY_EMAIL' | 'TURNSTILE_SECRET_KEY' | 'NEXT_PUBLIC_TURNSTILE_SITE_KEY' | 'SITE_STAGE'>

const isTestHost = (host: string) => host === 'localhost' || host.endsWith('.vercel.app')

/** Services whose price is still the invented example from the seed. */
export const examplePrices = (docs: Pick<Service, 'slug' | 'priceFrom'>[]) =>
  docs.filter((d) => d.priceFrom != null && seedServices.some((s) => s.slug === d.slug && s.priceFrom === d.priceFrom))

export function launchChecks(
  data: { services: Pick<Service, 'slug' | 'priceFrom' | 'timeText' | 'image'>[]; settings: Partial<Setting>; home: Partial<HomePage> | null },
  e: Env = env,
): LaunchCheck[] {
  const timeNotes = data.services.filter((s) => hasNote(s.timeText)).length
  const sameAsExample = examplePrices(data.services).length
  return [
    { done: Boolean(data.settings.contactsConfirmed), what: 'Phone and hours are real', where: 'Company settings' },
    { done: !sameAsExample, what: `Service prices confirmed${sameAsExample ? ` (${sameAsExample} still equal the pilot example)` : ''}`, where: 'Services' },
    { done: Boolean(data.settings.warrantyShort && data.settings.warrantyText), what: 'Repair warranty', where: 'Company settings → Terms & answers' },
    { done: Boolean(data.settings.shippingText && data.settings.returnsText), what: 'Shipping and returns of parts', where: 'Company settings → Terms & answers' },
    {
      done: Boolean(data.settings.faqCost && data.settings.faqAppointment && data.settings.faqLanguages),
      what: 'Answers: diagnostic fee, walk-ins, languages',
      where: 'Company settings → Terms & answers',
    },
    { done: !timeNotes, what: `Service times confirmed${timeNotes ? ` (${timeNotes} still in [brackets])` : ''}`, where: 'Services → Time text' },
    { done: data.services.every((s) => s.image), what: 'Photo for every service', where: 'Services → Image' },
    { done: Boolean(data.home?.stats?.length), what: 'Facts under the hero: years, rating, certificates', where: 'Website → Home page → Hero' },
    { done: Boolean(data.home?.reviews?.length), what: 'Real Google reviews', where: 'Website → Home page → Reviews' },
    { done: Boolean(data.settings.heroCar?.image), what: 'Own car photo in the hero (the current one is a sample)', where: 'Company settings → Design' },
    { done: Boolean(data.settings.shopPhoto), what: 'Shop photo', where: 'Company settings → Website' },
    { done: !isTestHost(new URL(e.SITE_URL).hostname), what: 'Own domain', where: 'Vercel → Domains, then SITE_URL' },
    {
      done: e.EMAIL_PROVIDER === 'resend' && Boolean(e.RESEND_API_KEY) && !parseFrom(e.EMAIL_FROM).address.endsWith('@example.com'),
      what: 'Email sending (requests to staff, admin password reset)',
      where: 'Vercel variables EMAIL_PROVIDER, RESEND_API_KEY, EMAIL_FROM',
    },
    { done: Boolean(e.NOTIFY_EMAIL), what: 'Address that receives new requests', where: 'Vercel variable NOTIFY_EMAIL' },
    {
      done: Boolean(e.TURNSTILE_SECRET_KEY && e.NEXT_PUBLIC_TURNSTILE_SITE_KEY),
      what: 'Bot protection of the request form',
      where: 'Vercel variables TURNSTILE_SECRET_KEY, NEXT_PUBLIC_TURNSTILE_SITE_KEY',
    },
    { done: e.SITE_STAGE === 'production', what: 'Site opened to customers and Google (do this last)', where: 'Vercel variable SITE_STAGE=production' },
  ]
}
