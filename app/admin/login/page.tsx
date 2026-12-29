import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin - Connexion',
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Administration</h1>
        </div>
      </div>

      <div className="container">
        <div className="form-section" style={{ maxWidth: 420, margin: '0 auto' }}>
          <div className="form-section-title">Connexion administrateur</div>
          <p className="form-intro">
            La connexion Supabase Auth sera branchée à l&apos;étape 2
            (un seul compte admin, inscription publique désactivée).
          </p>
        </div>
      </div>
    </main>
  );
}
