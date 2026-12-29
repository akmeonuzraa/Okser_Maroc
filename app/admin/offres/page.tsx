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
          <h1>Administration — Offres</h1>
        </div>
      </div>

      <div className="container">
        <div style={{ padding: '25px 0 40px' }}>
          <p>
            Créer, modifier et supprimer des offres d&apos;emploi.
            Construction à l&apos;étape 4.
          </p>
        </div>
      </div>
    </main>
  );
}
