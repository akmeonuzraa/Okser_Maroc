import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Administration</h1>
        </div>
      </div>

      <div className="container">
        <h2 className="section-title">Candidatures</h2>
        <div style={{ padding: '25px 0 40px' }}>
          <p>
            Tableau d&apos;administration : accepter / refuser les
            candidatures. Construction à l&apos;étape 4.
          </p>
          <p>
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
