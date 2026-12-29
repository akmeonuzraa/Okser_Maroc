/**
 * Supabase configuration.
 *
 * The site runs in MOCK MODE until both public env vars are set, so the
 * whole app can be previewed (and the admin login exercised) before a
 * Supabase project exists.
 */

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** True when real Supabase credentials are present at build/runtime. */
export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);

/** Server-only key — must never be imported into a client component. */
export const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/** Demo credentials used only in mock mode (`||` so an empty .env value falls back). */
export const mockAdminEmail =
  process.env.MOCK_ADMIN_EMAIL || 'admin@okser-maroc.com';
export const mockAdminPassword =
  process.env.MOCK_ADMIN_PASSWORD || 'okser-admin-dev';

/** Name of the mock-mode session cookie (Supabase owns its own cookies). */
export const MOCK_ADMIN_COOKIE = 'okser_admin_session';
