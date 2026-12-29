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
          <h1>Images</h1>
        </div>
      </div>

      <div className="container">
        <div style={{ padding: '25px 0 40px' }}>
          <div className="admin-notice">
            Étape 4 : ajouter, remplacer et supprimer des images (bucket
            public <code>site-images</code> de Supabase Storage).
          </div>
          <p>
            Les candidatures déposent leurs CV dans le bucket privé{' '}
            <code>cvs</code>, jamais accessible publiquement.
          </p>
        </div>
      </div>
    </main>
  );
}
