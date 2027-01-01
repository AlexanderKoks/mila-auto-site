import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isLocale, localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getPrivacyDict } from '@/i18n/privacy'
import { getContacts, getSettings } from '@/lib/data/settings'
import { LEGAL_NAME } from '@/lib/company'
import { isLive } from '@/lib/live'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'

type P = { params: Promise<{ locale: Locale }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getPrivacyDict(locale).title, alternates: { canonical: localePath(locale, '/privacy') } }
}

export default async function PrivacyPage({ params }: P) {
  const { locale } = await params
  if (!isLocale(locale)) notFound() // an address like /file.php lands here with locale "file.php"
  const t = getDictionary(locale)
  const d = getPrivacyDict(locale)
  const [c, s] = await Promise.all([getContacts(locale), getSettings(locale)])
  const a = s.address
  const address = [a?.street, a?.city, [a?.region, a?.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const fill = (v: string) => v.replaceAll('{company}', LEGAL_NAME).replaceAll('{phone}', c.phone).replaceAll('{address}', address)
  return (
    <div className="light pg">
      <Header locale={locale} t={t} path="/privacy" />
      <Crumbs locale={locale} t={t} items={[{ label: d.title }]} />
      <main id="main">
        <section>
          <div className="wrap legal-text">
            <h1>{d.title}</h1>
            <p className="small">{d.updated}</p>
            {!isLive && (
              <p>
                <b>{d.draft}</b>
              </p>
            )}
            <p>{fill(d.intro)}</p>
            {d.sections.map((x) => (
              <div key={x.h}>
                <h2>{x.h}</h2>
                {x.p?.map((v) => <p key={v}>{fill(v)}</p>)}
                {x.list && (
                  <ul>
                    {x.list.map((v) => (
                      <li key={v}>{v}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
