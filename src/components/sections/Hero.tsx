import Image from 'next/image'
import Link from 'next/link'
import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Plus } from '@/components/ui/Icons'
import { ImageWrapper } from '@/components/ui/ImageWrapper'
import { Words } from '@/components/ui/Words'
import { Section } from '@/components/ui/Section'
import type { HeroCopy, SiteContent } from '@/content/types'
import { HeroSpotlight } from './HeroSpotlight'
import { ctaLinks } from '@/lib/links'
import { href, SERVICE_KEYS, type Locale, type ServiceKey } from '@/lib/routes'

const delay = (i: number) => ({ '--i': i }) as CSSProperties
const CHIPS: ServiceKey[] = SERVICE_KEYS

/**
 * Home first screen. From 1024px a rounded photo banner under the header: copy top left, service links bottom left and
 * the three directions bottom right. The DOM order is the required mobile order.
 */
export function HomeHero({ locale, c, after }: { locale: Locale; c: SiteContent; after?: ReactNode }) {
  const h = c.home.hero
  const s = c.home.services
  const links = ctaLinks(locale)
  // Two lines in every language: the break falls before the last five words. \s also matches the copy's non-breaking spaces.
  const lines = h.title.match(/^(.*)\s((?:\S+\s){4}\S+)$/)?.slice(1) ?? [h.title]
  const directions = [
    { title: s.credit.title, text: s.credit.text, src: s.credit.image.src, to: href(locale, { key: 'credits' }) },
    { title: s.property.title, text: s.property.text, src: s.property.image.src, to: href(locale, { key: 'property' }) },
    { title: s.insurance.title, text: s.insurance.text, src: s.insurance.image.src, to: href(locale, { key: 'insurance' }) },
  ]
  return (
    <section className="section">
      <div className="stage surface">
        <div className="stage__inner">
          <h1 className="stage__title words--now">
            {lines.map((line, i) => (
              <Fragment key={i}>
                <span className="stage__line"><Words text={line} start={i ? lines[0].split(' ').length : 0} /></span>{' '}
              </Fragment>
            ))}
          </h1>
          <div className="stage__photo">
            {/* Below 1024px the square card shows only the right half of the wide photo, so the file is picked at twice the screen width. */}
            {h.image.src && <Image src={h.image.src} alt="" fill sizes="(max-width: 1023px) 200vw, 100vw" loading="eager" fetchPriority="high" className="stage__img" />}
          </div>
          <p className="stage__lead t-lead enter" style={delay(2)}>{h.lead}</p>
          <div className="stage__cards enter" style={delay(3)}>
            <HeroSpotlight items={directions} />
          </div>
          <div className="stage__cta enter" style={delay(3)}>
            <Button href={links.consult} variant="light">{c.ui.consult}</Button>
            <Button href={links.check} variant="ghost">{c.ui.check}</Button>
          </div>
          <ul className="stage__chips enter" style={delay(4)}>
            {CHIPS.map((key, i) => (
              <Fragment key={key}>
                {/* Three chips on the first row, the cash loan opens the second one. */}
                {i === 3 && <li className="stage__chips-break" role="presentation" />}
                <li>
                  <Link href={href(locale, { key })} className="stage-chip"><Plus size={11} />{c.serviceNames[key]}</Link>
                </li>
              </Fragment>
            ))}
          </ul>
        </div>
      </div>
      {after && <div className="hero__after">{after}</div>}
    </section>
  )
}

/**
 * Hero of the inner pages, built for portrait photos: from 1024px copy left and a 4:5 photo card right. The DOM order
 * is the required mobile order; columns only move from 1024px.
 * `more`: paragraphs under the lead; `facts`: a short line of key facts; `check={false}` leaves only the consultation button.
 */
export function Hero({ locale, c, copy, more, facts, check = true }: { locale: Locale; c: SiteContent; copy: HeroCopy; more?: string[]; facts?: string[]; check?: boolean }) {
  const links = ctaLinks(locale)
  return (
    <section className="section">
      <div className="hero__grid">
        <div className="hero__head">
          <p className="t-label eyebrow enter">{copy.eyebrow}</p>
          <h1 className="t-h1-page words--now mt-4"><Words text={copy.title} /></h1>
        </div>
        <ImageWrapper image={copy.image} priority sizes="(max-width: 1023px) 100vw, 40vw" className="hero__media aspect-[4/5] lg:max-h-[min(720px,calc(100svh-150px))]" />
        <div className="hero__body enter" style={delay(2)}>
          <p className="t-lead">{copy.lead}</p>
          {more?.map((t) => <p key={t} className="hero__more">{t}</p>)}
          {facts && <ul className="hero__facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
        </div>
        <div className="hero__cta enter" style={delay(3)}>
          <div className="btn-group">
            <Button href={links.consult}>{c.ui.consult}</Button>
            {check && <Button href={links.check} variant="secondary">{c.ui.check}</Button>}
          </div>
        </div>
      </div>
    </section>
  )
}

/** Text-only hero for listing and legal pages. */
export const TextHero = ({ eyebrow, title, lead, more }: { eyebrow: string; title: string; lead?: string; more?: string[] }) => (
  <Section>
    <header className="mx-auto max-w-[896px] text-center">
      <p className="t-label eyebrow enter">{eyebrow}</p>
      <h1 className="t-h1-page words--now mt-4"><Words text={title} /></h1>
      {lead && <p className="t-lead enter mx-auto mt-5" style={delay(2)}>{lead}</p>}
      {more?.length ? <div className="enter mx-auto mt-5 grid max-w-[64ch] gap-3 text-muted" style={delay(3)}>{more.map((t) => <p key={t}>{t}</p>)}</div> : null}
    </header>
  </Section>
)
