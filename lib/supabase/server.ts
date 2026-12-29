import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { hasSupabaseConfig, supabaseAnonKey, supabaseUrl } from './config';

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Cookie-aware thanks to @supabase/ssr (session lives in httpOnly cookies).
 *
 * Returns null in mock mode — callers must check `hasSupabaseConfig` first.
 */
export async function createSupabaseServerClient() {
  if (!hasSupabaseConfig) return null;

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl!, supabaseAnonKey!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component — middleware refreshes instead.
        }
      },
    },
  });
}
