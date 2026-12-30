import type { Metadata } from 'next';
import Link from 'next/link';
import OffersAdmin from '@/components/admin/offers-admin';
import { listAllOffers } from '@/lib/offers';

export const metadata: Metadata = {
  title: 'Admin - Offres',
  robots: { index: false, follow: false },
};

/** Offers CRUD (step 4): list all statuses, create, edit, delete. */
export default async function AdminOffresPage() {
  const offers = await listAllOffers();

  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Offres d&apos;emploi</h1>
        </div>
      </div>

      <div className="container">
        <OffersAdmin offers={offers} />

        <p style={{ paddingBottom: 40 }}>
          <Link href="/admin" className="btn-plus">
            &#9666; Candidatures
          </Link>{' '}
          <Link href="/admin/images" className="btn-plus">
            Gérer les images &#9656;
          </Link>
        </p>
      </div>
    </main>
  );
}
