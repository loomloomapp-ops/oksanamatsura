import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const nextConfig: NextConfig = {
  // Photos are served at quality 90: the client's shoots lose detail on faces at the default 75.
  images: { formats: ['image/avif', 'image/webp'], qualities: [90] },
  poweredByHeader: false,
  turbopack: { root: path.resolve(dirname) },
}

export default nextConfig
