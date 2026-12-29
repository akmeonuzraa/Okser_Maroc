/**
 * Job offers data layer.
 *
 * Reads from Supabase when configured, otherwise falls back to the mock
 * list carried over from the original static site — so /offres works today
 * and switches to the database with no component changes.
 */
import { z } from 'zod';
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type JobOffer = {
  id: string;
  title: string;
  location: string;
  /** Display date, dd/mm/yyyy (matches the original site's date-badge) */
  date: string;
  description: string;
  status: 'draft' | 'open' | 'closed';
};

/** Single offer carried over from the original static site (29/07/2019). */
export const mockOffers: JobOffer[] = [
  {
    id: '1',
    title:
      'Relations clients / Chargé de relations clientèle / Services aux Entreprises',
    location: 'Agadir et région',
    date: '29/07/2019',
    description:
      "Offre d'emploi à Agadir et en région : relations clients et chargé de relations clientèle au sein du pôle Services aux Entreprises d'OKSER MAROC.",
    status: 'open',
  },
];

const offerRow = z.object({
  id: z.string(),
  title: z.string(),
  location: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  status: z.string(),
  published_at: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
});

function formatDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${date.getFullYear()}`;
}

function mockOpenOffers(): JobOffer[] {
  return mockOffers.filter((o) => o.status === 'open');
}

/** All published offers (public list at /offres). */
export async function getOffers(): Promise<JobOffer[]> {
  if (!hasSupabaseConfig) return mockOpenOffers();

  const supabase = await createSupabaseServerClient();
  if (!supabase) return mockOpenOffers();

  const { data, error } = await supabase
    .from('job_offers')
    .select('id, title, location, description, status, published_at, created_at')
    .eq('status', 'open')
    .order('published_at', { ascending: false, nullsFirst: false });

  if (error || !data) {
    // Keep the site working if the database is unreachable.
    console.error('[offers] supabase query failed:', error?.message);
    return mockOpenOffers();
  }

  const offers: JobOffer[] = [];
  for (const row of data) {
    const parsed = offerRow.safeParse(row);
    if (!parsed.success) continue;
    const r = parsed.data;
    offers.push({
      id: r.id,
      title: r.title,
      location: r.location ?? 'Agadir et région',
      description: r.description ?? '',
      date: formatDate(r.published_at ?? r.created_at),
      status: r.status === 'open' ? 'open' : r.status === 'closed' ? 'closed' : 'draft',
    });
  }
  return offers;
}

/** Single offer by id, or undefined. */
export async function getOffer(id: string): Promise<JobOffer | undefined> {
  if (!hasSupabaseConfig) return mockOffers.find((o) => o.id === id);

  // UUIDs only — rejects mock ids like "1" before they reach Postgres.
  if (!z.uuid().safeParse(id).success) return undefined;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return mockOffers.find((o) => o.id === id);

  const { data, error } = await supabase
    .from('job_offers')
    .select('id, title, location, description, status, published_at, created_at')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    if (error) console.error('[offers] supabase query failed:', error.message);
    return undefined;
  }

  const parsed = offerRow.safeParse(data);
  if (!parsed.success) return undefined;
  const r = parsed.data;
  return {
    id: r.id,
    title: r.title,
    location: r.location ?? 'Agadir et région',
    description: r.description ?? '',
    date: formatDate(r.published_at ?? r.created_at),
    status: r.status === 'open' ? 'open' : r.status === 'closed' ? 'closed' : 'draft',
  };
}
