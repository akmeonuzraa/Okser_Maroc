import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Admin - Candidatures',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Candidatures</h1>
        </div>
      </div>

      <div className="container">
        <h2 className="section-title">Demandes reçues</h2>
        <div style={{ padding: '25px 0 40px' }}>
          <div className="admin-notice">
            Étape 4 : le tableau « accepter / refuser » sera branché sur la
            table <code>applications</code>.
          </div>

          <p>
            Cette zone est protégée : seule une session admin y accède
            (<code>/admin/login</code>).
          </p>

          <p style={{ marginTop: 16 }}>
            <Link href="/admin/offres" className="btn-plus">
              Gérer les offres &#9656;
            </Link>{' '}
            <Link href="/admin/images" className="btn-plus">
              Gérer les images &#9656;
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
