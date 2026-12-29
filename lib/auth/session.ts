import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  MOCK_ADMIN_COOKIE,
  hasSupabaseConfig,
  mockAdminEmail,
} from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type AdminSession = {
  email: string;
  /** Which system authenticated the admin — shown in the admin banner. */
  mode: 'supabase' | 'mock';
};

/** Session cookie TTL: 8 hours. */
const SESSION_MAX_AGE = 60 * 60 * 8;

/**
 * `secure` only on HTTPS hosts. Vercel preview/production are HTTPS, while a
 * local `next start` runs on plain http://localhost — where a Secure cookie
 * would silently never be sent back.
 */
export function cookieSecure(): boolean {
  return Boolean(
    process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'development',
  );
}

export function sessionMaxAge(): number {
  return SESSION_MAX_AGE;
}

/**
 * Mock-mode session encoding (base64url JSON). Only used while Supabase is
 * not configured — it is deliberately unsigned because it is a local demo
 * credential, NOT a production session mechanism. Supabase Auth (signed,
 * httpOnly, server-verified) takes over as soon as keys are present.
 */
export function encodeMockSession(email: string): string {
  const payload = JSON.stringify({ email, exp: Date.now() + SESSION_MAX_AGE * 1000 });
  return Buffer.from(payload, 'utf8').toString('base64url');
}

export function decodeMockSession(
  value: string | undefined,
): { email: string; exp: number } | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(value, 'base64url').toString('utf8'),
    ) as { email?: unknown; exp?: unknown };
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return { email: parsed.email, exp: parsed.exp };
  } catch {
    return null;
  }
}

/** Returns the current admin session, or null when not authenticated. */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (hasSupabaseConfig) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return null;
    return { email: session.user.email ?? '', mode: 'supabase' };
  }

  const cookieStore = await cookies();
  const decoded = decodeMockSession(cookieStore.get(MOCK_ADMIN_COOKIE)?.value);
  return decoded ? { email: decoded.email, mode: 'mock' } : null;
}

/** Guard for the admin area — redirects to the login page when absent. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect('/admin/login');
  return session;
}

/** True when the given email is the configured admin (mock mode only). */
export function isMockAdminEmail(email: string): boolean {
  return email.trim().toLowerCase() === mockAdminEmail.toLowerCase();
}
