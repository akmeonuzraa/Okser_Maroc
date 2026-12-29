import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LeftSidebar, RightSidebar } from '@/components/sidebar-cards';
import { getOffer } from '@/lib/offers';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const offer = getOffer(id);
  return {
    title: offer ? offer.title : 'Offre introuvable',
    description: offer ? offer.description : undefined,
  };
}

export default async function OffreDetailPage({ params }: Props) {
  const { id } = await params;
  const offer = getOffer(id);
  if (!offer) notFound();

  return (
    <main>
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

            {/* Application form is added in step 3 (with Zod validation). */}
            <div className="form-section">
              <div className="form-section-title">Postuler à cette offre</div>
              <p className="form-intro">
                Le formulaire de candidature sera disponible très prochainement.
              </p>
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
