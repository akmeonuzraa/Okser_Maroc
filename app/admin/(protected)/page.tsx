import type { Metadata } from 'next';
import Link from 'next/link';
import ApplicationsTable from '@/components/admin/applications-table';
import MessagesTable from '@/components/admin/messages-table';
import { listApplications, signedFileUrl } from '@/lib/applications';
import { listMessages, signedMessageFileUrl } from '@/lib/messages';
import { listAllOffers } from '@/lib/offers';

export const metadata: Metadata = {
  title: 'Admin - Candidatures',
  robots: { index: false, follow: false },
};

/**
 * Admin home: applications + public-form messages dashboard. Guarded by
 * requireAdmin() in the (protected) layout; rows mutate through Server
 * Actions (steps 4 + contact-form follow-up).
 */
export default async function AdminPage() {
  const [applications, offers, messages] = await Promise.all([
    listApplications(),
    listAllOffers(),
    listMessages(),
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

  const fileUrls: Record<string, string> = {};
  for (const msg of messages) {
    if (!msg.filePath) continue;
    const url = await signedMessageFileUrl(msg.filePath);
    if (url) fileUrls[msg.id] = url;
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

        <h2 className="section-title">Messages reçus</h2>

        <MessagesTable messages={messages} fileUrls={fileUrls} />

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
