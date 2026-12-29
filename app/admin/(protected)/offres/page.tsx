import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin - Offres',
  robots: { index: false, follow: false },
};

export default function AdminOffresPage() {
  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Offres d&apos;emploi</h1>
        </div>
      </div>

      <div className="container">
        <div style={{ padding: '25px 0 40px' }}>
          <div className="admin-notice">
            Étape 4 : créer, modifier et supprimer des offres (table{' '}
            <code>job_offers</code>).
          </div>
          <p>
            Les offres publiées apparaissent sur <code>/offres</code> et dans
            le panneau « Derniers Offres » du site public.
          </p>
        </div>
      </div>
    </main>
  );
}
