import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { isLocale, localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getServicesDict } from '@/i18n/services'
import { getService, listServices } from '@/lib/data/services'
import type { Media } from '@/payload-types'
import { getContacts, getSettings } from '@/lib/data/settings'
import { CallButton } from '@/components/CallButton'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { ServiceCard, serviceTime } from '@/components/ServiceCard'
import { isLive, withoutNotes } from '@/lib/live'
import { termsFrom } from '@/lib/terms'

type P = { params: Promise<{ locale: Locale; slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params
  const s = await getService(slug, locale)
  if (!s) return {}
  return { title: s.title, description: s.summary ?? undefined, alternates: { canonical: localePath(locale, `/services/${slug}`) } }
}

export default async function ServicePage({ params }: P) {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound() // an address like /file.php lands here with locale "file.php"
  const c = await getContacts(locale)
  const t = getDictionary(locale)
  const d = getServicesDict(locale)
  const [s, all, settings] = await Promise.all([getService(slug, locale), listServices(locale), getSettings(locale)])
  const terms = termsFrom(settings, locale)
  if (!s) notFound()
  const idx = all.findIndex((x) => x.id === s.id)
  const price = s.priceFrom != null ? `$${s.priceFrom}` : null
  const priceText = price ? `${t.services.from} ${price}` : t.services.quote
  const time = serviceTime(s, t.services.minutes, d.afterInspection)
  const img = typeof s.image === 'object' && s.image ? (s.image as Media) : null
  const faq = s.faq?.length ? s.faq.map((f) => ({ q: f.q, a: withoutNotes(f.a) })) : terms.faq
  const related = all.filter((x) => x.id !== s.id).slice(0, 3)
  const cat = d.cats[s.category ?? 'repair']
  return (
    <div className="light pg">
      <Header locale={locale} t={t} path={`/services/${slug}`} />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.services, href: '/services' }, { label: s.title ?? slug }]} />
      <main id="main">
        <section className="sd-top">
          <div className={img?.url || !isLive ? 'wrap sd-hero' : 'wrap'}>
            <div>
              <div className="kicker">
                {d.service} {String(idx + 1).padStart(2, '0')} · {cat}
              </div>
              <h1>{s.title}</h1>
              {s.summary && <p className="lead">{s.summary}</p>}
              <dl className="sd-stats">
                <div>
                  <dt>{d.price}</dt>
                  <dd>{priceText}</dd>
                </div>
                {time && (
                  <div>
                    <dt>{d.time}</dt>
                    <dd>{time}</dd>
                  </div>
                )}
                {terms.warrantyShort && (
                  <div>
                    <dt>{d.warranty}</dt>
                    <dd>{terms.warrantyShort}</dd>
                  </div>
                )}
              </dl>
              <div className="btn-row">
                <CallButton c={c} label={d.call} />
              </div>
            </div>
            {img?.url ? (
              <img className="sd-photo" src={img.url} alt={img.alt ?? s.title ?? ''} width={img.width ?? 800} height={img.height ?? 1000} />
            ) : isLive ? null : (
              <div className="photo-slot">
                <span>{d.photo}</span>
              </div>
            )}
          </div>
        </section>

        <section className="sd-body">
          <div className="wrap sd-grid">
            <div className="sd-main">
              {!!s.includes?.length && (
                <div className="sd-block">
                  <div className="kicker">{d.includedKicker}</div>
                  <h2>{d.includedTitle(price)}</h2>
                  <ul className="checks">
                    {s.includes.map((x) => (
                      <li key={x.id}>{x.item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {s.body && (
                <div className="sd-block rich">
                  <RichText data={s.body} />
                </div>
              )}
              {!!s.signs?.length && (
                <div className="sd-block">
                  <div className="kicker">{d.signsKicker}</div>
                  <h2>{d.signsTitle}</h2>
                  <ul className="chips">
                    {s.signs.map((x) => (
                      <li key={x.id}>{x.item}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="sd-block">
                <div className="kicker">{d.howKicker}</div>
                <h2>{d.howTitle}</h2>
                <ol className="rows-steps">
                  {d.steps.map((st, i) => (
                    <li key={st.t}>
                      <span className="n">{String(i + 1).padStart(2, '0')}</span>
                      <div>
                        <h3>{st.t}</h3>
                        <p>{st.d}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="sd-block">
                <div className="kicker">{d.faqKicker}</div>
                <h2>{d.faqTitle}</h2>
                <div className="faq">
                  {faq.map((f, i) => (
                    <details key={f.q} open={i === 0}>
                      <summary>{f.q}</summary>
                      <p>{f.a}</p>
                    </details>
                  ))}
                </div>
              </div>
            </div>
            <aside className="sd-side">
              <div className="kicker">{s.title}</div>
              <div className="big">{priceText}</div>
              <ul className="specs">
                {time && (
                  <li>
                    <span>{d.time}</span>
                    <span>{time}</span>
                  </li>
                )}
                {terms.warrantyText && (
                  <li>
                    <span>{d.warranty}</span>
                    <span>{terms.warrantyText}</span>
                  </li>
                )}
              </ul>
              <CallButton c={c} label={d.call} />
              <p className="small">{d.note}</p>
            </aside>
          </div>
        </section>

        {related.length > 0 && (
          <section className="sd-related">
            <div className="wrap">
              <div className="sec-head">
                <h2>{d.together}</h2>
                <Link className="more-link" href={localePath(locale, '/services')}>
                  {d.allServices} →
                </Link>
              </div>
              <div className="grid g3">
                {related.map((r) => (
                  <ServiceCard key={r.id} s={r} i={all.indexOf(r)} locale={locale} t={t} cta="" />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
