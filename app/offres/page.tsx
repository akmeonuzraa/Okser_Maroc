import type { Metadata } from 'next';
import Link from 'next/link';
import { getOffers } from '@/lib/offers';
import { pageSeo } from '@/lib/site';

export const metadata: Metadata = {
  title: "Offres d'emploi",
  description:
    "Offres d'emploi publiées par OKSER MAROC à Agadir et en région.",
  ...pageSeo('/offres'),
};

export default async function OffresPage() {
  const offers = await getOffers();

  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Offres D&apos;emploi</h1>
        </div>
      </div>

      <div className="container">
        <h2 className="section-title">Offres disponibles</h2>

        {offers.length === 0 ? (
          <p style={{ padding: '25px 0 40px' }}>
            Aucune offre disponible pour le moment.
          </p>
        ) : (
          <div style={{ padding: '25px 0 40px' }}>
            {offers.map((o) => (
              <div
                key={o.id}
                className="offre-item"
                style={{ marginBottom: 20 }}
              >
                <span className="date-badge">{o.date}</span>
                <div className="offre-title">{o.title}</div>
                <div className="offre-location">{o.location}</div>
                <Link href={`/offres/${o.id}`} className="btn-plus">
                  Plus &#9656;
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
