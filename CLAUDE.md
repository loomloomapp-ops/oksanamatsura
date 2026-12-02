# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Website for the brand Oksana Matsura | Ekspert finansowy (mortgages, property and insurance in Poland), in Polish (default), Ukrainian and Russian. Next.js 16 App Router, TypeScript, Tailwind 4, Motion, React Hook Form, Zod.

## Paths

The project folder name ends with a trailing space (`.../Desktop/Кредитний експерт /`). Absolute paths without that space fail, so prefer paths relative to the working directory.

## Commands

```sh
npm run dev         # development server
npm run build       # production build, renders all locales statically
npm run start       # serve the production build
npm run typecheck   # tsc --noEmit
npm run build:static  # plain HTML in out/ for the Hostinger hosting
scripts/deploy-hostinger.sh  # uploads out/ over SSH (HOSTINGER_SSH=user@host)
```

There is no test suite or linter. Port 3100 on this machine is often used by another project.

## Architecture

**Routing is custom, not next-intl.** `src/lib/routes.ts` is the single source of localized URLs. A `PageRef` (`{ key }`, or `{ key, id }` for cases, articles and categories) maps to a path per locale through `href()`, and `resolve()` maps a path back. All pages render through `src/app/[locale]/[[...slug]]/page.tsx`, which dispatches on the ref. `src/proxy.ts` rewrites unprefixed URLs to the `pl` locale and redirects `/pl/*` away. To add a page: add it to the route table, to `SiteContent`, and to `renderPage`.

The URL and label for Ukrainian are `ua`, but its ISO code (`lang`, `hreflang`) is `uk`. See `HTML_LANG`.

**Content is separate from components.** `src/content/{pl,ua,ru}.ts` each implement `SiteContent` (`types.ts`), so TypeScript enforces parity between languages. No CMS is connected yet.

**`null` means the client has not supplied this yet.** Do not invent bios, KNF numbers, FAQ answers, reviews, bank terms or rates. Fill the real value in the content file. An image slot without `src` renders a marked placeholder. `NEXT_PUBLIC_SHOW_PENDING=0` hides all placeholders, unanswered FAQs and articles without a body, and must be set for production. While placeholders are on, `src/content/sample-reviews.ts`, `sample-articles.ts` and `sample-services.ts` fill empty reviews, article date, excerpt and body, property service descriptions and the insurance "how we help you choose" points with general sample text (merged in `content/index.ts`); `isDraft` checks the real content, so sample articles stay noindex and out of the sitemap.

**Credit services.** Seven, in the client's order (`SERVICE_KEYS` in `routes.ts`): mortgage, refinancing, noDeposit (Rodzinny Kredyt Mieszkaniowy), cash, consolidation, business, leasing. The menu, footer, hero chips and the credits page follow that list. A service page (`ServicePage` in `InnerPages`) is built from its content: hero `more` paragraphs, `check: false` to drop the credit capacity buttons, `about`, `blocks` (`text`, `cards`, `result` linking to a case), `sharedBenefits: false` when the page has its own benefits block, and `final` for a closing block in the client's words with the office contacts.

**Client content.** Experts have bio paragraphs, languages, specialization and `registry` entries (KNF numbers with their own label), shown as full-width profiles on the team page, each with its own booking button, and in the home team block (`TeamRoster`) the chosen row, or each card on phones, has one too (`expertConsult(locale, id)` in `lib/links.ts`, a consultation link with `?ekspert=<id>`). Cases carry the client's `category` and `story` (situation, what was done, result). FAQs are one shared `FAQ` set per locale, assigned to the home tabs, credit, service, property and insurance pages. Instagram posts are listed in `INSTAGRAM_POSTS` (`lib/site.ts`) and shown as link cards on the cases page; nothing loads from Instagram until one is opened.

**Images.** `src/content/media.ts` holds the shared photo paths. Page heroes, the home direction cards, the contact page and article covers use the client's own photo shoots (credit team, property agency, Oksana's personal shoot; sources in `docs/image-credits.md`), each with a `position` on the faces. Inner page heroes (`Hero`) are built for portrait photos: from 1024px copy left and a 4:5 photo card right (`MEDIA.heroes`, `MEDIA.pages`), centred copy with the photo under the heading on phones; the home direction cards use landscape shots (`MEDIA.services`). They are in natural colour with no brown overlay and use an empty alt. The home hero still life, the process keys and the two property market facades stay as they were; the team portraits are final and are not swapped for shoot photos. Text never sits directly on a photo: it goes in a card. After replacing a file under the same name, delete `.next/**/cache/images`, or the old optimized copy keeps being served. Portraits are the client's own photos (`MEDIA.portraits`, `public/images/team/`, keyed by person id, with a `position` on the face); a person without one shows a monogram. The contact page shows Oksana with her phone (`MEDIA.contact`); removing it brings back the address panel. The two cases use illustrations the user supplied (`MEDIA.cases`, licence still to confirm); a case without an image falls back to the floor-plan panel.

**Calculator.** `src/lib/calculator.ts` holds the credit capacity formula and its assumptions (debt share, living costs, limit share, default rate). They are working values, not the client's terms, so `CALC.confirmed` is `false` and production shows only the lead form. Set it to `true` once the client approves real values.

**Page structure** follows the client's scheme: each section list is in `HomePage` and `InnerPages`. Credit, property and insurance pages end with `ConsultForm`, and the home page has no CTA before the footer.

**Forms.** Every link to the consultation form (`ctaLinks(locale).consult`) opens `ConsultModal`, a native `<dialog>` mounted once in the page shell, except on the contact page itself; without JavaScript the links still reach the form there. `src/lib/forms.ts` holds the field config and builds the same Zod schema for the client and for `api/lead`. The site has one form, the client's Google Form questionnaire (`QUESTIONNAIRE`), as the client asked, shown as a quiz (`LeadForm`, steps in `QUIZ_STEPS`): one question per step with a progress line, single choices first, then contacts, then preferred time and consent. A choice made with a pointer moves on by itself; keyboard users press Next. A link with `?ekspert=<id>` opens the pop-up with that expert's photo (or monogram), name and role, restarts the quiz, and the lead carries the expert: a sheet column after the page, the email subject, and an optional copy to the expert through `LEAD_EMAIL_EXPERTS`. The kind only records where it was sent: `booking` is the pop-up, `consultation` the form on a page (end of the credit, property and insurance pages, contact page). The mortgage block embeds no form: its button (`getConsult`) opens the pop-up, inside the result card when the calculator is shown, otherwise on a dark CTA panel. Radio questions render as pills, the optional marketing consent is a `checkbox` field, and the sheet stores the Polish option label. The consent text names the data controller, IBUD MAX Sp. z o.o. Financial answers are marked `sensitive` to keep them out of the notification email. Leads go to Google Sheets and to `LEAD_EMAIL_TO`. `src/lib/leads.ts` writes to Google Sheets and sends through Resend (see `.env.example`). The simple sheet route is an Apps Script web app bound to the client's sheet (`docs/google-sheet-apps-script.gs`, steps in `docs/google-sheet-setup.md`, env `GOOGLE_SHEET_WEBHOOK` and `GOOGLE_SHEET_SECRET`): every lead lands on "Wszystkie zgłoszenia" and, when booked with an expert, on that expert's own tab. In production the API returns 503 rather than a false success when neither is configured.

## Hosting

The site runs in two places. Vercel (oksanamatsura.vercel.app) builds the regular Next app; a git push does not deploy, `vercel --prod` does. Hostinger shared hosting (oksanamatsurakredyty.pl, SSH port 65002) has no Node, so `npm run build:static` (`scripts/build-static.mjs`) exports plain HTML with `STATIC_EXPORT=1`: it parks `src/app/api` and `src/proxy.ts` during the build, cuts every photo into WebP widths under `out/_img` for the custom loader (`src/lib/image-loader.ts`), and adds `deploy/hostinger/.htaccess` (the proxy's job: unprefixed Polish, `/pl` redirects, https, 404 at `pl/404.html` from `src/app/[locale]/404`) and `deploy/hostinger/lead.php`, the PHP twin of `api/lead`, with the questions from `forms.ts` in `api/lead-form.json`. Its secrets are in `~/domains/<domain>/lead-config.php` on the server, outside public_html (keys in `deploy/hostinger/lead-config.example.php`); with none set the form answers 503. `scripts/deploy-hostinger.sh` swaps public_html in one step and never overwrites that config.

## Design system (`src/app/globals.css`)

The visual language follows the Structa template in `Assets/` closely: its typography, surfaces, card compositions, spacing and motion. Never copy its text, images or colours. The order of sections comes from the client's brief, not from the template.

- Colours are `#381F1A`, white and transparent variations of the brown. No other accent, including for form errors, which use an icon, text and a thicker border.
- Gutters come from `.page-container`: 90px from 1280, 40px from 768, 20px below. Section spacing comes from `.section + .section` and is exactly 80px on mobile.
- Mobile order is heading, image, text, extras, CTA. The `.split`, `.hero__grid` and `.stage__inner` grids keep that as the DOM order and only place elements from 1024px, so do not duplicate elements per breakpoint.
- Component-layer CSS loses to Tailwind utilities regardless of specificity. If a state class must change a colour, set the base colour in CSS too, not with a utility.
- Two fonts. Headings (`h1`–`h6`, `.t-h1-page`, `.t-h2`, `.t-h3`, `.t-stat`, roster names) use Source Sans 3 (`--font-display`), the client's pick after a reference site whose headings are set in the paid Mato Sans; only its 600 face is loaded, so every heading renders at 600. Text, buttons, small uppercase labels (`.t-label`, also on headings) and the logo stay in Montserrat (`--font-sans`). Both cover Polish, Ukrainian and Russian. Page titles carry one italic accent like the reference ("Twoje *zasady*"): wrap the words in asterisks in the copy and `<Words>` sets them in the heading face's italic; a marker may sit inside a token joined by a non-breaking space. Black appears in the home hero, where `HomeHero` sets the first word of the title as a stretched SVG line that fits any language to the full width; the rest of the title splits by space-separated tokens, and short words joined by a non-breaking space count as one. Montserrat runs wide, so check long Polish and Russian words at 360px. Clipped reveals (`.w`) keep padding for Polish accents.
- Surfaces: page background is 3% brown on white, cards are white with no border, dark areas use `.surface` (brown, diagonal sheen, grain). Tile gaps are 6px, card radius 16px.
- Figures (trust bar, founder stats, case highlights) count up through `<CountUp value>` the first time they scroll into view; a value without a number renders as is.
- Preloader (`components/layout/PremiumPreloader.tsx`): an inline script in the locale layout decides before the first paint (full on the first visit, short afterwards via localStorage, none with reduced motion or without JS; an 8 s fallback always clears it). It is the brown `.surface` with the logo set in type: the name and tagline rise through masks and a hairline loads under them (CSS, from the first paint); once fonts and the first image are ready (at most 2 s) the component finishes the line, lifts the type away, draws the surface up like a curtain and removes `pl-hold`, which keeps `.enter`, `.words--now` and the hero photo paused and the header hidden. It lives in the layout, so page navigation never repeats it.
- Headings animate through `<Words>` with `data-reveal` (or `words--now` in heroes). Do not let the first screen wait on JavaScript or animation delays.
