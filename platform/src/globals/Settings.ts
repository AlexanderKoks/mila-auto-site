import type { Field, GlobalConfig } from 'payload'
import { rolesOr } from '../access/roles'
import { parseTimes } from '../lib/booking/availability'

const WORKDAY = '09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00'
const SATURDAY = '10:00,11:00,12:00,13:00,14:00'

/** One line of the booking week. Seven fixed groups, so a day can be neither missing nor doubled. */
const bookingDay = (name: string, label: string, times: string, maxCars: number): Field => ({
  name,
  label,
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'times',
          label: 'Drop-off times',
          type: 'text',
          defaultValue: times,
          validate: (v: unknown) => parseTimes(v as string) !== null || 'Use 24-hour times separated by commas, e.g. 09:00,10:00',
          admin: { width: '70%' },
        },
        { name: 'maxCars', label: 'Cars per day', type: 'number', defaultValue: maxCars, min: 0, admin: { width: '30%' } },
      ],
    },
  ],
})

/** Localized text that replaces a built-in one. Empty = the built-in text; its [brackets] are hidden on the live site. */
const term = (name: string, label: string, placeholder: string, description: string, type: 'text' | 'textarea' = 'text'): Field =>
  ({ name, label, type, localized: true, maxLength: type === 'text' ? 120 : 600, admin: { placeholder, description } }) as Field

const httpsUrl = (v: string | null | undefined) => !v || /^https:\/\/[^\s]+$/.test(v) || 'Use a full https:// address, or leave empty'

/** Business facts shown site-wide. Placeholders until confirmed by the owner. */
export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Company settings',
  admin: { group: 'Company' },
  access: { read: () => true, update: rolesOr() },
  fields: [
    {
      type: 'tabs',
      // Unnamed tabs only group the form; the stored data and database columns stay the same.
      tabs: [
        {
          label: 'Company',
          description:
            'Entered once, used everywhere: header, footer, contact block and Google business data.',
          fields: [
            {
              name: 'contactsConfirmed',
              label: 'Show real contacts on the site',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Off: the site shows placeholders, (214) [000-0000] and [hours], with no call links. Turn on only after the owner confirms the phone and hours below.',
              },
            },
            { name: 'businessName', type: 'text', defaultValue: 'Mila Auto' },
            {
              name: 'phone',
              type: 'text',
              admin: {
                description:
                  'Public phone. The site shows a placeholder until "Show real contacts" is on.',
              },
            },
            { name: 'email', type: 'email' },
            {
              name: 'address',
              type: 'group',
              fields: [
                { name: 'street', type: 'text', defaultValue: '11310 Plano Rd Ste C' },
                { name: 'city', type: 'text', defaultValue: 'Dallas' },
                { name: 'region', type: 'text', defaultValue: 'TX' },
                { name: 'zip', type: 'text', defaultValue: '75243' },
              ],
            },
            {
              name: 'hours',
              type: 'array',
              fields: [
                {
                  name: 'days',
                  type: 'text',
                  required: true,
                  admin: { description: 'e.g. Mon–Fri' },
                },
                { name: 'open', type: 'text', admin: { description: '09:00' } },
                { name: 'close', type: 'text', admin: { description: '18:00' } },
                { name: 'closed', type: 'checkbox' },
              ],
            },
            {
              name: 'social',
              type: 'group',
              fields: [
                { name: 'instagram', type: 'text', validate: httpsUrl, admin: { description: 'Full https:// links. Filled ones show in the footer' } },
                { name: 'youtube', type: 'text', validate: httpsUrl },
                { name: 'facebook', type: 'text', validate: httpsUrl },
                {
                  name: 'google',
                  type: 'text',
                  validate: httpsUrl,
                  admin: { description: 'Google Business Profile link. Also opens from "Read all on Google" in the reviews' },
                },
              ],
            },
          ],
        },
        {
          label: 'Terms & answers',
          description:
            'Warranty, shipping, returns and common answers. Fill in only what the owner confirmed. Switch the language at the top for ES and RU; an empty ES/RU field shows the English text.',
          fields: [
            term('warrantyShort', 'Warranty, short', '12 mo', 'Service pages, next to price and time'),
            term('warrantyText', 'Warranty, full', '12 months / 12,000 miles on parts and labor', 'Services page and the side box of each service'),
            term('shippingText', 'Parts shipping', 'USPS or UPS, 1–2 business days', 'Part pages'),
            term('returnsText', 'Parts returns', '30 days, buyer pays return shipping', 'Part pages. Keep it the same as the eBay return policy'),
            { name: 'ebayStoreUrl', label: 'eBay store link', type: 'text', validate: httpsUrl, admin: { description: 'Footer and parts catalog. Empty = no link' } },
            term('faqCost', 'Answer: How much does it cost?', 'The "from" price covers most cars…', 'Say here whether the diagnostic fee is credited toward the repair', 'textarea'),
            term('faqAppointment', 'Answer: Do I need an appointment?', 'Call first and we will tell you when to bring the car in.', 'Say here whether walk-ins are welcome', 'textarea'),
            term('faqLanguages', 'Answer: Can you explain in Spanish or Russian?', 'Yes. Tell us your language when you call.', 'Languages the team really speaks', 'textarea'),
          ],
        },
        {
          // Online booking is off (2026-12-26). The rules stay in the database, see platform/README.md.
          label: 'Booking',
          admin: { condition: () => false },
          description: 'How many cars can be booked. Holidays and busy days: Closed days & limits.',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'bookingMaxPerTime', label: 'Cars per drop-off time', type: 'number', defaultValue: 1, min: 1 },
                { name: 'bookingNoticeHours', label: 'Minimum notice, hours', type: 'number', defaultValue: 3, min: 0 },
                { name: 'bookingDaysAhead', label: 'Days shown ahead', type: 'number', defaultValue: 30, min: 1, max: 90 },
              ],
            },
            {
              name: 'bookingWeek',
              label: 'Usual week',
              type: 'group',
              admin: { description: '24-hour times, comma separated. No times or 0 cars = closed for bookings.' },
              fields: [
                bookingDay('mon', 'Monday', WORKDAY, 4),
                bookingDay('tue', 'Tuesday', WORKDAY, 4),
                bookingDay('wed', 'Wednesday', WORKDAY, 4),
                bookingDay('thu', 'Thursday', WORKDAY, 4),
                bookingDay('fri', 'Friday', WORKDAY, 4),
                bookingDay('sat', 'Saturday', SATURDAY, 2),
                bookingDay('sun', 'Sunday', '', 0),
              ],
            },
            // Replaced by bookingWeek (2026-12-21). The column stays: the previous version reads it while a deploy runs.
            { name: 'timeSlots', type: 'text', admin: { hidden: true } },
          ],
        },
        {
          label: 'Website',
          description: 'Site-wide bits: top announcement bar, cars for sale link, home page photo and map.',
          fields: [
            {
              name: 'announcement',
              type: 'text',
              localized: true,
              admin: {
                description:
                  'Optional line at the top of every page, e.g. a holiday schedule. Empty = hidden',
              },
            },
            {
              name: 'carsForSaleUrl',
              label: 'Cars for sale link',
              type: 'text',
              defaultValue: 'https://milaautogroup.com',
              validate: httpsUrl,
              admin: {
                description:
                  'Car sales are not on this site. The "Cars for sale" link in the menu and footer opens this address in a new tab (dealer site, CarGurus…). Empty = link hidden',
              },
            },
            {
              name: 'shopPhoto',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Home "how it works" photo, portrait 4:5, e.g. a technician showing a customer the part. Empty = placeholder',
              },
            },
            {
              name: 'showMap',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  'Show the Google map of the address on the home page',
              },
            },
          ],
        },
        {
          label: 'Design',
          description:
            'Technical settings of the home page animation. Change only if you replace the hero car photo.',
          fields: [
            {
              name: 'heroCar',
              type: 'group',
              admin: {
                description:
                  'Home hero car, driving: a side photo with a transparent background (car facing right) and where its wheel centres are. The wheels are cut from the same photo and spun. Empty image = built-in demo Mercedes.',
              },
              fields: [
                { name: 'image', type: 'upload', relationTo: 'media' },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'rearX',
                      type: 'number',
                      defaultValue: 21.5,
                      admin: { description: 'Rear hub centre, % of image width' },
                    },
                    {
                      name: 'rearY',
                      type: 'number',
                      defaultValue: 76.737,
                      admin: { description: 'Rear hub centre, % of image height' },
                    },
                    {
                      name: 'frontX',
                      type: 'number',
                      defaultValue: 84.656,
                      admin: { description: 'Front hub centre, % of width' },
                    },
                    {
                      name: 'frontY',
                      type: 'number',
                      defaultValue: 76.863,
                      admin: { description: 'Front hub centre, % of height' },
                    },
                    {
                      name: 'rimD',
                      type: 'number',
                      defaultValue: 10,
                      admin: {
                        description:
                          'Spinning disc diameter (spokes inside the rim lip), % of image width',
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
