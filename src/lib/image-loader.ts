'use client'

/**
 * Image loader for the static build (Hostinger has no image optimizer). scripts/build-static.mjs cuts every file under
 * /images into WebP copies at the widths in next.config.ts (`STATIC_WIDTHS`), saved as /_img/<width>/<path>.webp;
 * a width larger than the original is saved at the original size, so every requested width exists.
 */
export default function staticImageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (!src.startsWith('/images/')) return src
  return `/_img/${width}${src.replace(/\.[a-z0-9]+$/i, '')}.webp`
}
