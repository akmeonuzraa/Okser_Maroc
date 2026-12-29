import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ApplyForm from '@/components/apply-form';
import { LeftSidebar, RightSidebar } from '@/components/sidebar-cards';
import { getOffer } from '@/lib/offers';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const offer = await getOffer(id);
  return {
    title: offer ? offer.title : 'Offre introuvable',
    description: offer ? offer.description : undefined,
  };
}

export default async function OffreDetailPage({ params }: Props) {
  const { id } = await params;
  const offer = await getOffer(id);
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
