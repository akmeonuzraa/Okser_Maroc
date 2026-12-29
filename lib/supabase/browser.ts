'use client';

import { createBrowserClient } from '@supabase/ssr';
import { hasSupabaseConfig, supabaseAnonKey, supabaseUrl } from './config';

/**
 * Supabase client for Client Components (browser only).
 * Returns null in mock mode.
 */
export function createSupabaseBrowserClient() {
  if (!hasSupabaseConfig) return null;
  return createBrowserClient(supabaseUrl!, supabaseAnonKey!);
}
