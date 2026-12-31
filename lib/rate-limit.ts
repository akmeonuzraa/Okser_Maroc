/**
 * Rate limiting for form submissions.
 *
 * Two layers:
 *  1. Local sliding window (always on) — protects a single warm server
 *     instance; this is what runs in mock mode and on localhost.
 *  2. Supabase RPC `application_rate_ok` when configured — authoritative and
 *     shared across serverless instances (see 0002_rate_limit.sql).
 *
 * If the RPC is unavailable we degrade to layer 1 rather than blocking
 * legitimate candidates.
 */
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_PER_WINDOW = 3;

const hits = new Map<string, number[]>();

/** In-memory sliding window. Returns true when the request is allowed. */
export function checkLocalRateLimit(
  key: string,
  limit = MAX_PER_WINDOW,
  windowMs = WINDOW_MS,
): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

/**
 * Application-specific limit: at most 3 submissions per email per hour,
 * counted in the database when Supabase is configured.
 */
export async function checkApplicationRateLimit(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();

  // Local layer always applies.
  if (!checkLocalRateLimit(`application:${normalized}`)) return false;

  if (!hasSupabaseConfig) return true;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return true;

  try {
    const { data, error } = await supabase.rpc('application_rate_ok', {
      p_email: normalized,
      p_window_minutes: 60,
      p_max: MAX_PER_WINDOW,
    });
    if (error) {
      console.error('[rate-limit] rpc failed:', error.message);
      return true; // degrade to the local layer
    }
    return data !== false;
  } catch (err) {
    console.error('[rate-limit] rpc threw:', err);
    return true;
  }
}

/**
 * Public message limit (contact / enterprise / candidate forms): at most 3
 * submissions per email per hour. Same two layers as applications, but with
 * its own RPC (`message_rate_ok`, see 0003_messages_followup.sql) so the
 * counter only ever sees the messages table.
 */
export async function checkMessageRateLimit(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();

  if (!checkLocalRateLimit(`message:${normalized}`)) return false;

  if (!hasSupabaseConfig) return true;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return true;

  try {
    const { data, error } = await supabase.rpc('message_rate_ok', {
      p_email: normalized,
      p_window_minutes: 60,
      p_max: MAX_PER_WINDOW,
    });
    if (error) {
      console.error('[rate-limit] message rpc failed:', error.message);
      return true; // degrade to the local layer
    }
    return data !== false;
  } catch (err) {
    console.error('[rate-limit] message rpc threw:', err);
    return true;
  }
}
