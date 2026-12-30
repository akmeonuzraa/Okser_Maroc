import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { hasSupabaseConfig, supabaseAnonKey, supabaseUrl } from './config';

/**
 * Cookie-free Supabase client for PUBLIC reads (offer lists, public bucket
 * listings, banner lookups).
 *
 * Why not createSupabaseServerClient() here: that one calls cookies(), which
 * opts the route into dynamic rendering — every public page would stop being
 * statically prerendered. This client always acts as `anon`, which is exactly
 * what the public RLS policies expect, and it never touches the session.
 *
 * Returns null in mock mode.
 */
export function createPublicSupabaseClient(): SupabaseClient | null {
  if (!hasSupabaseConfig) return null;

  return createClient(supabaseUrl!, supabaseAnonKey!, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
