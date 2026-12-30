import type { Metadata } from 'next';
import Link from 'next/link';
import ApplicationsTable from '@/components/admin/applications-table';
import { listApplications, signedFileUrl } from '@/lib/applications';
import { listAllOffers } from '@/lib/offers';

export const metadata: Metadata = {
  title: 'Admin - Candidatures',
  robots: { index: false, follow: false },
};

/**
 * Admin home: applications dashboard. Guarded by requireAdmin() in the
 * (protected) layout; rows mutate through Server Actions (step 4).
 */
export default async function AdminPage() {
  const [applications, offers] = await Promise.all([
    listApplications(),
    listAllOffers(),
  ]);

  const offerTitles: Record<string, string> = {};
  for (const offer of offers) offerTitles[offer.id] = offer.title;

  // Short-lived signed URLs for CVs (Supabase mode; none exist in mock mode).
  const cvUrls: Record<string, string> = {};
  for (const app of applications) {
    if (!app.cvPath) continue;
    const url = await signedFileUrl(app.cvPath);
    if (url) cvUrls[app.id] = url;
  }

  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Candidatures</h1>
        </div>
      </div>

      <div className="container">
        <h2 className="section-title">Demandes reçues</h2>

        <ApplicationsTable
          applications={applications}
          offerTitles={offerTitles}
          cvUrls={cvUrls}
        />

        <p style={{ paddingBottom: 40 }}>
          <Link href="/admin/offres" className="btn-plus">
            Gérer les offres &#9656;
          </Link>{' '}
          <Link href="/admin/images" className="btn-plus">
            Gérer les images &#9656;
          </Link>
        </p>
      </div>
    </main>
  );
}
