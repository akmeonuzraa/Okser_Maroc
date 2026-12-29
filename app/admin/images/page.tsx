import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin - Images',
  robots: { index: false, follow: false },
};

export default function AdminImagesPage() {
  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Administration — Images</h1>
        </div>
      </div>

      <div className="container">
        <div style={{ padding: '25px 0 40px' }}>
          <p>
            Ajouter, remplacer et supprimer des images (bucket public Supabase
            Storage). Construction à l&apos;étape 4.
          </p>
        </div>
      </div>
    </main>
  );
}
