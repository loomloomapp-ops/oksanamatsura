/**
 * Static build for the Hostinger shared hosting (no Node server): `npm run build:static`.
 *
 * 1. Moves the two server-only files out of Next's sight for the build (the lead API and the locale proxy) and puts
 *    them back afterwards, whatever happens.
 * 2. Runs `next build` with STATIC_EXPORT=1 into `out/`.
 * 3. Cuts every photo under public/images into WebP copies at the loader widths (`out/_img/<width>/...`).
 * 4. Adds the Apache rules and the PHP lead endpoint, with the form questions taken from src/lib/forms.ts.
 *
 * NEXT_PUBLIC_SITE_URL defaults to the Hostinger domain; NEXT_PUBLIC_SHOW_PENDING follows the environment like the
 * Vercel build (anything but 0 keeps the sample content and the calculator).
 */
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const at = (...p) => path.join(root, ...p)
const out = at('out')

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://oksanamatsurakredyty.pl'
const SHOW_PENDING = process.env.NEXT_PUBLIC_SHOW_PENDING ?? '1'

// Server-only files Next cannot export. `_`-prefixed folders and an unknown file name are ignored by the router.
const parked = [
  [at('src/app/api'), at('src/app/_api')],
  [at('src/proxy.ts'), at('src/proxy.vercel.ts')],
]
const park = () => parked.forEach(([a, b]) => existsSync(a) && renameSync(a, b))
const restore = () => parked.forEach(([a, b]) => existsSync(b) && !existsSync(a) && renameSync(b, a))
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { restore(); process.exit(1) })

park()
let status
try {
  const res = spawnSync('npx', ['next', 'build'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, STATIC_EXPORT: '1', NEXT_PUBLIC_SITE_URL: SITE_URL, NEXT_PUBLIC_SHOW_PENDING: SHOW_PENDING },
  })
  status = res.status
} finally {
  restore()
}
if (status !== 0) process.exit(status ?? 1)

// Photos: one WebP per loader width; a width above the original keeps the original size so every URL exists.
const { STATIC_WIDTHS } = await createJiti(import.meta.url).import(at('next.config.ts'))
const widths = [...STATIC_WIDTHS.image, ...STATIC_WIDTHS.device]
const images = []
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) walk(p)
    else if (/\.(jpe?g|png|webp|avif)$/i.test(name)) images.push(p)
  }
}
walk(at('public/images'))
let count = 0
await Promise.all(images.map(async (file) => {
  const rel = path.relative(at('public'), file).replace(/\.[a-z0-9]+$/i, '.webp')
  const { width: original } = await sharp(file).metadata()
  for (const w of widths) {
    const dest = path.join(out, '_img', String(w), rel)
    mkdirSync(path.dirname(dest), { recursive: true })
    await sharp(file).rotate().resize({ width: Math.min(w, original), withoutEnlargement: true }).webp({ quality: 86, effort: 5 }).toFile(dest)
    count++
  }
}))
console.log(`[static] ${count} image sizes from ${images.length} photos`)
// The originals are only props for the loader; nothing links to them, so they stay off the server.
rmSync(path.join(out, 'images'), { recursive: true, force: true })

// Apache rules and the lead endpoint.
copyFileSync(at('deploy/hostinger/.htaccess'), path.join(out, '.htaccess'))
mkdirSync(path.join(out, 'api'), { recursive: true })
copyFileSync(at('deploy/hostinger/lead.php'), path.join(out, 'api/lead.php'))

const jiti = createJiti(import.meta.url, { alias: { '@': at('src') } })
const { FORMS } = await jiti.import(at('src/lib/forms.ts'))
const { getContent } = await jiti.import(at('src/content/index.ts'))
const HEADINGS = { name: 'Imię i nazwisko', phone: 'Telefon' }
const fields = FORMS.consultation.map((f) => ({
  name: f.name,
  type: f.type,
  required: !!f.required,
  sensitive: !!f.sensitive,
  heading: typeof f.label === 'string' ? HEADINGS[f.label] : f.label.pl,
  ...(f.options ? { options: f.options.map((o) => ({ value: o.value, label: o.label.pl })) } : {}),
}))
const experts = getContent('pl').people.map((p) => ({ id: p.id, name: p.name }))
writeFileSync(path.join(out, 'api/lead-form.json'), JSON.stringify({ fields, experts }, null, 2))
console.log(`[static] out/ ready for ${SITE_URL}`)
