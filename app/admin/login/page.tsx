import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AdminLoginForm from '@/components/admin/login-form';
import { getAdminSession } from '@/lib/auth/session';
import {
  hasSupabaseConfig,
  mockAdminEmail,
} from '@/lib/supabase/config';

export const metadata: Metadata = {
  title: 'Admin - Connexion',
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) redirect('/admin');

  return (
    <main>
      <div className="page-banner">
        <div>
          <h1>Administration</h1>
        </div>
      </div>

      <div className="container">
        <AdminLoginForm mockMode={!hasSupabaseConfig} mockEmail={mockAdminEmail} />
      </div>
    </main>
  );
}
