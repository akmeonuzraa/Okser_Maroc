import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ApplyForm from '@/components/apply-form';
import { LeftSidebar, RightSidebar } from '@/components/sidebar-cards';
import { getOffer } from '@/lib/offers';
import { SITE_URL, absoluteUrl, pageSeo } from '@/lib/site';

type Props = {
  params: Promise<{ id: string }>;
};

/** Parses the site's dd/mm/yyyy display date into schema.org yyyy-mm-dd. */
function datePosted(date: string): string | undefined {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const offer = await getOffer(id);
  return {
    title: offer ? offer.title : 'Offre introuvable',
    description: offer ? offer.description : undefined,
    ...pageSeo(`/offres/${id}`),
  };
}

export default async function OffreDetailPage({ params }: Props) {
  const { id } = await params;
  const offer = await getOffer(id);
  if (!offer) notFound();

  const posted = datePosted(offer.date);
  const jobPostingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: offer.title,
    description: offer.description,
    url: absoluteUrl(`/offres/${offer.id}`),
    ...(posted ? { datePosted: posted } : {}),
    hiringOrganization: {
      '@type': 'Organization',
      name: 'OKSER Maroc',
      sameAs: SITE_URL,
    },
    jobLocation: {
      '@type': 'PostalAddress',
      addressLocality: offer.location,
      addressCountry: 'MA',
    },
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingJsonLd) }}
      />
      <div className="page-banner">
        <div>
          <h1>Offre d&apos;emploi</h1>
        </div>
      </div>

      <div className="container">
        <div className="layout-3col">
          <LeftSidebar />

          <div className="col-center">
            <h2 className="form-title-main">{offer.title}</h2>
            <div className="offre-item">
              <span className="date-badge">{offer.date}</span>
              <div className="offre-location">{offer.location}</div>
            </div>

            <div className="presentation-content">
              <p>{offer.description}</p>
            </div>

            <h3 className="form-title-main" style={{ marginTop: 24 }}>
              Postuler à cette offre
            </h3>
            <ApplyForm offerId={offer.id} offerTitle={offer.title} />

            <div style={{ padding: '0 0 30px' }}>
              <Link href="/offres" className="btn-plus">
                &#9666; Retour aux offres
              </Link>
            </div>
          </div>

          <RightSidebar />
        </div>
      </div>
    </main>
  );
}
