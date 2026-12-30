import Link from 'next/link';
import { logoutAction } from '@/lib/auth/actions';
import { requireAdmin } from '@/lib/auth/session';
import { hasSupabaseConfig } from '@/lib/supabase/config';

/**
 * Guard for every /admin page except /admin/login (which sits outside this
 * route group, so the URL structure stays /admin, /admin/offres, ...).
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdmin();

  return (
    <>
      <div className="admin-bar">
        <span className="admin-bar-user">
          Connecté : <strong>{session.email}</strong>
          {session.mode === 'mock' && (
            <span className="admin-badge">mode démo</span>
          )}
        </span>

        <nav className="admin-nav">
          <Link href="/admin">Candidatures</Link>
          <Link href="/admin/offres">Offres</Link>
          <Link href="/admin/images">Images</Link>
        </nav>

        {!hasSupabaseConfig && (
          <span className="admin-bar-note">
            Supabase non configuré — données en mémoire, authentification de
            démonstration.
          </span>
        )}

        <form action={logoutAction}>
          <button className="share-btn" type="submit">
            Déconnexion
          </button>
        </form>
      </div>
      {children}
    </>
  );
}
