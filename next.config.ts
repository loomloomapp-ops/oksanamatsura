import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * `STATIC_EXPORT=1` (scripts/build-static.mjs) builds plain HTML for the Hostinger shared hosting: no Node server, so
 * photos come from sizes cut at build time (`src/lib/image-loader.ts`), the lead form posts to a PHP script and Apache
 * maps the unprefixed Polish URLs (deploy/hostinger). The default build stays the Vercel one.
 */
const staticExport = process.env.STATIC_EXPORT === '1'

/** The widths cut for every photo in the static build; the loader only ever asks for one of these. */
export const STATIC_WIDTHS = { device: [640, 828, 1080, 1280, 1600, 1920, 2560, 3840], image: [96, 160, 256, 384] }

const nextConfig: NextConfig = staticExport
  ? {
      output: 'export',
      // The lead API is parked during this build, so stale route types would fail it; `npm run typecheck` covers types.
      typescript: { ignoreBuildErrors: true },
      images: {
        loader: 'custom',
        loaderFile: './src/lib/image-loader.ts',
        deviceSizes: STATIC_WIDTHS.device,
        imageSizes: STATIC_WIDTHS.image,
      },
      poweredByHeader: false,
      turbopack: { root: path.resolve(dirname) },
    }
  : {
      // Photos are served at quality 90: the client's shoots lose detail on faces at the default 75.
      images: { formats: ['image/avif', 'image/webp'], qualities: [90] },
      poweredByHeader: false,
      turbopack: { root: path.resolve(dirname) },
    }

export default nextConfig
