import type { Metadata } from 'next';

/**
 * Canonical site identity.
 *
 * Used for metadataBase, canonical URLs, Open Graph and JSON-LD. The value
 * is the production Vercel domain — preview/branch deployments are never
 * canonical (Vercel serves them behind deployment protection anyway).
 */
export const SITE_URL = 'https://okser-maroc-rk37.vercel.app';
export const SITE_NAME = 'OKSER Maroc';

export const SITE_DESCRIPTION =
  "OKSER MAROC, société de services et de sécurité à Agadir : gardiennage et surveillance, recrutement et mise à disposition de personnel, externalisation de tâches et services.";

/** Absolute URL for a site-relative path (leading slash required). */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/**
 * Per-page SEO block: canonical URL + a complete Open Graph object.
 *
 * Next replaces a child segment's `openGraph` wholesale (no deep merge with
 * the root layout), so pages must pass the shared site fields again — the
 * helper keeps that to one spread per page. Titles/descriptions are omitted
 * on purpose: they inherit from the page's own `title`/`description`.
 */
export function pageSeo(path: string): Pick<Metadata, 'alternates' | 'openGraph'> {
  return {
    alternates: { canonical: path },
    openGraph: {
      url: absoluteUrl(path),
      siteName: SITE_NAME,
      locale: 'fr_FR',
      type: 'website',
      images: [{ url: '/images/logo-okser.jpeg' }],
    },
  };
}

/** JSON-LD entity for the organization (rendered site-wide by the root layout). */
export const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE_URL,
  logo: absoluteUrl('/images/logo-okser.jpeg'),
  description: SITE_DESCRIPTION,
  address: {
    '@type': 'PostalAddress',
    streetAddress: '5, Imm LAHRACH, Bd Mohamed VI',
    addressLocality: 'Aït Melloul',
    addressRegion: 'Agadir-Sous-Massa',
    addressCountry: 'MA',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+212-528-837555',
    contactType: 'customer service',
    availableLanguage: ['French', 'Arabic'],
  },
  areaServed: { '@type': 'Country', name: 'Morocco' },
};
