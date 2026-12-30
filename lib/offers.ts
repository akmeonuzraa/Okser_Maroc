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
  // Two extra rows so the admin table (step 4) shows every status in preview.
  // Neither appears on the public list — only `open` offers are published.
  {
    id: '2',
    title: 'Agent de nettoyage — offre de démonstration (brouillon)',
    location: 'Aït Melloul',
    date: '',
    description:
      "Brouillon : cette offre n'est pas encore publiée. Modifiez-la depuis /admin/offres pour la mettre en ligne.",
    status: 'draft',
  },
  {
    id: '3',
    title: 'Agent de surveillance — offre clôturée (démonstration)',
    location: 'Inezgane',
    date: '15/11/2025',
    description:
      'Exemple d\'offre close : elle n\'est plus visible sur /offres mais reste consultable dans le tableau de bord admin.',
    status: 'closed',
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

/** Single PUBLISHED offer by id, or undefined (drafts/closed are admin-only). */
export async function getOffer(id: string): Promise<JobOffer | undefined> {
  if (!hasSupabaseConfig) {
    const found = mockOffers.find((o) => o.id === id);
    return found?.status === 'open' ? found : undefined;
  }

  // UUIDs only — rejects mock ids like "1" before they reach Postgres.
  if (!z.uuid().safeParse(id).success) return undefined;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    const found = mockOffers.find((o) => o.id === id);
    return found?.status === 'open' ? found : undefined;
  }

  const { data, error } = await supabase
    .from('job_offers')
    .select('id, title, location, description, status, published_at, created_at')
    .eq('id', id)
    .eq('status', 'open') // drafts/closed never reach the public page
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

// ---------------------------------------------------------------------------
// Admin CRUD — called only from server actions behind requireAdmin().
// RLS (`job_offers_admin_write`) is the real gate in Supabase mode; these
// functions just translate intent into rows.
// ---------------------------------------------------------------------------

function toRow(input: {
  title: string;
  location: string;
  description: string;
  status: 'draft' | 'open' | 'closed';
}) {
  return {
    title: input.title,
    location: input.location,
    description: input.description,
    status: input.status,
  };
}

function mockId(): string {
  return `mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Every offer, every status — admin list at /admin/offres. */
export async function listAllOffers(): Promise<JobOffer[]> {
  if (!hasSupabaseConfig) return [...mockOffers];

  const supabase = await createSupabaseServerClient();
  if (!supabase) return [...mockOffers];

  const { data, error } = await supabase
    .from('job_offers')
    .select('id, title, location, description, status, published_at, created_at')
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.error('[offers] admin list failed:', error?.message);
    return [];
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

export type SaveResult = { ok: boolean; error?: string; id?: string };

export async function createOffer(input: {
  title: string;
  location: string;
  description: string;
  status: 'draft' | 'open' | 'closed';
}): Promise<SaveResult> {
  if (!hasSupabaseConfig) {
    const id = mockId();
    mockOffers.unshift({
      id,
      ...input,
      date: formatDate(new Date().toISOString()),
    });
    return { ok: true, id };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Service indisponible.' };

  const { data, error } = await supabase
    .from('job_offers')
    .insert({
      ...toRow(input),
      // A newly published offer gets its public date immediately.
      ...(input.status === 'open' ? { published_at: new Date().toISOString() } : {}),
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[offers] create failed:', error?.message);
    return { ok: false, error: "Impossible d'enregistrer l'offre." };
  }
  return { ok: true, id: data.id };
}

export async function updateOffer(
  id: string,
  input: {
    title: string;
    location: string;
    description: string;
    status: 'draft' | 'open' | 'closed';
  },
): Promise<SaveResult> {
  if (!hasSupabaseConfig) {
    const index = mockOffers.findIndex((o) => o.id === id);
    if (index === -1) return { ok: false, error: 'Offre introuvable.' };
    const previous = mockOffers[index];
    mockOffers[index] = {
      ...previous,
      ...input,
      date:
        input.status === 'open' && previous.status !== 'open'
          ? formatDate(new Date().toISOString())
          : previous.date,
    };
    return { ok: true, id };
  }

  if (!z.uuid().safeParse(id).success) {
    return { ok: false, error: 'Offre introuvable.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Service indisponible.' };

  const { data: current, error: readError } = await supabase
    .from('job_offers')
    .select('published_at')
    .eq('id', id)
    .maybeSingle();

  if (readError || !current) {
    console.error('[offers] update read failed:', readError?.message);
    return { ok: false, error: 'Offre introuvable.' };
  }

  const { error } = await supabase
    .from('job_offers')
    .update({
      ...toRow(input),
      // Stamp the public date the first time an offer is published; keep it
      // stable across later edits so the date badge does not jump around.
      ...(input.status === 'open' && !current.published_at
        ? { published_at: new Date().toISOString() }
        : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) {
    console.error('[offers] update failed:', error.message);
    return { ok: false, error: "Impossible de modifier l'offre." };
  }
  return { ok: true, id };
}

export async function deleteOffer(id: string): Promise<SaveResult> {
  if (!hasSupabaseConfig) {
    const index = mockOffers.findIndex((o) => o.id === id);
    if (index === -1) return { ok: false, error: 'Offre introuvable.' };
    mockOffers.splice(index, 1);
    return { ok: true, id };
  }

  if (!z.uuid().safeParse(id).success) {
    return { ok: false, error: 'Offre introuvable.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Service indisponible.' };

  const { error } = await supabase.from('job_offers').delete().eq('id', id);

  if (error) {
    console.error('[offers] delete failed:', error.message);
    return { ok: false, error: "Impossible de supprimer l'offre." };
  }
  return { ok: true, id };
}
