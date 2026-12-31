import type { Metadata } from 'next';
import '../css/style.css';
import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  organizationJsonLd,
} from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'OKSER Maroc',
    template: 'OKSER Maroc - %s',
  },
  description: SITE_DESCRIPTION,
  icons: { icon: '/images/logo-okser.jpeg' },
  // Social titles/descriptions inherit each page's resolved title and
  // description (Next merges missing openGraph/twitter fields from the
  // document metadata), so pages only need their own `title`/`description`.
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'fr_FR',
    images: [{ url: '/images/logo-okser.jpeg' }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/images/logo-okser.jpeg'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        {/* Site-wide organization entity for search engines. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd),
          }}
        />
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
