import type { CaseId, ServiceKey } from '@/lib/routes'
import type { ImageSlot, SiteContent } from './types'

type Photo = { src: string; position: string }
const photo = (name: string, position: string): Photo => ({ src: `/images/${name}.webp`, position })

/**
 * Photographs shared by all languages. Replace a path here to change it everywhere.
 * Page heroes, home directions, contact and article covers use the client's own photo shoots (the credit team, the property agency
 * and Oksana's personal shoot), see docs/image-credits.md.
 * The process block and the property market tiles keep their earlier images.
 * Portraits are the client's own photos (`portraits`). Case images are illustrations supplied by the user.
 */
export const MEDIA = {
  /** The credit team in the studio; the backdrop is extended on the left so the title sits on the empty wall. */
  hero: '/images/hero-team.webp',
  process: '/images/process-keys.webp',
  /** The three directions on the home page (landscape shots for the 4:3 cards). */
  services: {
    credit: photo('credits-team', '50% 50%'),
    property: photo('property-agents', '50% 40%'),
    insurance: photo('insurance-consult', '50% 35%'),
  },
  /** Portrait photos for the inner page heroes (a 4:5 card); `position` keeps the faces in that card. */
  heroes: {
    credits: photo('hero-credits', '50% 50%'),
    property: photo('hero-property', '50% 50%'),
    insurance: photo('hero-insurance', '50% 70%'),
  },
  /** Primary market: a new-build facade; secondary market: an older tenement. */
  propertyTypes: ['/images/facade-white.webp', '/images/tenement.webp'],
  pages: {
    mortgage: photo('hero-mortgage', '50% 30%'),
    refinancing: photo('hero-refinancing', '50% 20%'),
    noDeposit: photo('hero-family-credit', '50% 60%'),
    cash: photo('hero-cash', '50% 30%'),
    consolidation: photo('hero-consolidation', '50% 40%'),
    business: photo('hero-business', '50% 30%'),
    leasing: photo('hero-leasing', '50% 50%'),
  } satisfies Record<ServiceKey, Photo>,
  cases: {
    ilawa: { src: '/images/case-ilawa.webp', position: '80% 60%' },
    'new-build': { src: '/images/case-new-build.webp', position: '45% 45%' },
  } satisfies Partial<Record<CaseId, { src: string; position: string }>> as Partial<Record<CaseId, { src: string; position: string }>>,
  /**
   * The team's own photos, supplied by the client, keyed by `Person.id`. `position` keeps the face in frame when a
   * photo is cropped to a wide box; the pop-up zooms in on the same point.
   */
  portraits: {
    'oksana-matsura': { src: '/images/team/oksana-matsura.webp', position: '58% 26%' },
    'alina-korobko': { src: '/images/team/alina-korobko.webp', position: '50% 18%' },
    'denys-petelin': { src: '/images/team/denys-petelin.webp', position: '50% 20%' },
    'alina-dovhan': { src: '/images/team/alina-dovhan.webp', position: '50% 26%' },
    'larysa-belkova': { src: '/images/team/larysa-belkova.webp', position: '50% 22%' },
  } as Partial<Record<string, { src: string; position: string }>>,
  /** Contact page: Oksana in Łódź with her phone in hand. */
  contact: photo('contact-oksana', '50% 30%'),
  /** Article covers, in turn: Oksana at work and in the city. */
  articles: [photo('article-desk', '50% 30%'), photo('article-laptop', '50% 30%'), photo('article-city', '50% 25%'), photo('article-notes', '50% 35%')],
}

/** Page photos are decorative, so they get an empty alt; the headings next to them carry the meaning. */
function stock(slot: ImageSlot, image: string | Photo, position?: string) {
  const { src, position: pos = position } = typeof image === 'string' ? { src: image } : image
  slot.src = src
  slot.alt = ''
  if (pos) slot.position = pos
}

export function applyMedia(c: SiteContent): SiteContent {
  const copy = structuredClone(c)
  stock(copy.home.hero.image, MEDIA.hero)
  for (const key of ['credit', 'property', 'insurance'] as const) stock(copy.home.services[key].image, MEDIA.services[key])
  stock(copy.pages.credits.image, MEDIA.heroes.credits)
  stock(copy.pages.property.image, MEDIA.heroes.property)
  stock(copy.pages.insurance.image, MEDIA.heroes.insurance)
  for (const key of Object.keys(MEDIA.pages) as ServiceKey[]) stock(copy.pages.services[key].image, MEDIA.pages[key])
  for (const item of copy.cases) {
    const img = MEDIA.cases[item.id]
    if (img) stock(item.image, img)
  }
  stock(copy.pages.contact.image, MEDIA.contact)
  // Real photos of real people: they keep their descriptive alt.
  for (const person of copy.people) {
    const photo = MEDIA.portraits[person.id]
    if (photo) Object.assign(person.image, photo)
  }
  copy.articles.forEach((a, i) => stock(a.cover, MEDIA.articles[i % MEDIA.articles.length]))
  return copy
}
