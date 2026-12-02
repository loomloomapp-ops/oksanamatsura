import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import NotFound from '../not-found'

/**
 * The static build (Hostinger) has no server to render not-found.tsx for an unknown address, so it builds this page
 * as pl/404.html and Apache serves it as the 404 document (deploy/hostinger/.htaccess). On Vercel the route does not
 * exist: it answers with the regular not-found page.
 */
export const generateStaticParams = () => [{ locale: 'pl' }]
export const dynamicParams = false
export const metadata: Metadata = { title: '404', robots: { index: false, follow: false } }

export default function StaticNotFound() {
  if (process.env.STATIC_EXPORT !== '1') notFound()
  return <NotFound />
}
