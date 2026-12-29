import type { Metadata } from 'next';
import '../css/style.css';
import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';

export const metadata: Metadata = {
  title: {
    default: 'OKSER Maroc',
    template: 'OKSER Maroc - %s',
  },
  description:
    "OKSER MAROC, société de services et de sécurité à Agadir : gardiennage et surveillance, recrutement et mise à disposition de personnel, externalisation de tâches et services.",
  icons: { icon: '/images/logo-okser.jpeg' },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
