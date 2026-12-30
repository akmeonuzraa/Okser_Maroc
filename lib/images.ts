/**
 * Site image manager — the public `site-images` bucket.
 *
 *  - Supabase mode: images live in the public bucket; uploads use the admin
 *    session (RLS `site_images_admin_write`), listings are public reads.
 *  - Mock mode: images are kept IN MEMORY as data URLs so the whole
 *    manager (upload → thumbnail → replace → delete → banner override) can
 *    be exercised in a preview without any keys. They vanish on restart.
 *
 * Banner integration: a file named `banner-<variant>.<ext>` (e.g.
 * `banner-contact.svg`) overrides the CSS background of the matching page
 * banner — that is how "replace an image" visibly changes the site.
 *
 * Imported only from server code (pages, Server Actions).
 */
import { hasSupabaseConfig } from '@/lib/supabase/config';
import { createPublicSupabaseClient } from '@/lib/supabase/public';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { safeFileName } from '@/lib/files';

export type SiteImage = {
  name: string;
  /** Public URL (Supabase) or data URL (mock mode). */
  url: string;
  size: number | null;
  createdAt: string | null;
  source: 'bucket' | 'demo';
};

export type ImageResult = { ok: boolean; error?: string; name?: string };

const BUCKET = 'site-images';
// 4 MB: stays under Vercel's 4.5 MB request-body limit for Server Actions.
const IMAGE_MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const MOCK_MAX_IMAGES = 20;

const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
};

const BANNER_EXTENSIONS = ['svg', 'png', 'jpg', 'jpeg', 'webp'];

/** Mock-mode store (data URLs). Ephemeral — preview/demo only. */
const mockImages: SiteImage[] = [];

// ---------------------------------------------------------------------------
// Listing
// ---------------------------------------------------------------------------

export async function listSiteImages(): Promise<SiteImage[]> {
  if (!hasSupabaseConfig) return [...mockImages];

  // Public read — no session needed, keeps this callable from static code.
  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase.storage.from(BUCKET).list('', {
    limit: 200,
    sortBy: { column: 'created_at', order: 'desc' },
  });

  if (error || !data) {
    console.error('[images] list failed:', error?.message);
    return [];
  }

  return data
    // Directories have no id — keep real files only.
    .filter((entry) => Boolean(entry.id))
    .map((entry) => ({
      name: entry.name,
      url: supabase.storage.from(BUCKET).getPublicUrl(entry.name).data
        .publicUrl,
      size: typeof entry.metadata?.size === 'number' ? entry.metadata.size : null,
      createdAt: entry.created_at ?? null,
      source: 'bucket' as const,
    }));
}

// ---------------------------------------------------------------------------
// Upload (also used as "replace": same name overwrites, upsert)
// ---------------------------------------------------------------------------

export async function uploadSiteImage(file: File): Promise<ImageResult> {
  if (!file || typeof file !== 'object' || file.size === 0) {
    return { ok: false, error: 'Aucun fichier reçu.' };
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return { ok: false, error: 'Image trop lourde : 4 Mo maximum.' };
  }
  if (!IMAGE_TYPES[file.type]) {
    return {
      ok: false,
      error: 'Format non accepté : JPEG, PNG, WEBP, GIF ou SVG.',
    };
  }

  let name = safeFileName(file.name || 'image');
  if (!/\.[a-z0-9]+$/i.test(name)) name += IMAGE_TYPES[file.type];

  // ---- Mock mode: keep it in memory as a data URL -----------------------
  if (!hasSupabaseConfig) {
    const exists = mockImages.some((image) => image.name === name);
    if (!exists && mockImages.length >= MOCK_MAX_IMAGES) {
      return {
        ok: false,
        error: `Limite de ${MOCK_MAX_IMAGES} images atteinte en mode démo.`,
      };
    }

    const base64 = Buffer.from(await file.arrayBuffer()).toString('base64');
    const record: SiteImage = {
      name,
      url: `data:${file.type};base64,${base64}`,
      size: file.size,
      createdAt: new Date().toISOString(),
      source: 'demo',
    };

    const index = mockImages.findIndex((image) => image.name === name);
    if (index >= 0) mockImages[index] = record;
    else mockImages.unshift(record);

    return { ok: true, name };
  }

  // ---- Supabase: needs the admin session (RLS enforces is_admin) --------
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Service indisponible.' };

  const { error } = await supabase.storage.from(BUCKET).upload(name, file, {
    contentType: file.type,
    upsert: true, // same name = replace
    cacheControl: '3600',
  });

  if (error) {
    console.error('[images] upload failed:', error.message);
    return { ok: false, error: "L'envoi de l'image a échoué." };
  }
  return { ok: true, name };
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

export async function deleteSiteImage(name: string): Promise<ImageResult> {
  // No path traversal: flat bucket, plain file names only.
  if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) {
    return { ok: false, error: 'Nom de fichier invalide.' };
  }

  if (!hasSupabaseConfig) {
    const index = mockImages.findIndex((image) => image.name === name);
    if (index === -1) return { ok: false, error: 'Image introuvable.' };
    mockImages.splice(index, 1);
    return { ok: true, name };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Service indisponible.' };

  const { error } = await supabase.storage.from(BUCKET).remove([name]);
  if (error) {
    console.error('[images] delete failed:', error.message);
    return { ok: false, error: "Impossible de supprimer l'image." };
  }
  return { ok: true, name };
}

// ---------------------------------------------------------------------------
// Banner override — `banner-<variant>.<ext>` replaces the CSS background
// ---------------------------------------------------------------------------

/**
 * Returns the URL of an uploaded banner for `variant` (garden pages use
 * `gard`, plus `presentation`, `candidat`, `entreprise`, `contact`), or
 * undefined when no override exists (the CSS class background applies).
 *
 * Uses the public client on purpose: banner pages stay statically
 * prerendered, and revalidatePath() refreshes them after an upload.
 */
export async function bannerBackground(
  variant: string,
): Promise<string | undefined> {
  if (!/^[a-z0-9-]+$/.test(variant)) return undefined;
  const expected = `banner-${variant}.`;

  if (!hasSupabaseConfig) {
    const hit = mockImages.find((image) =>
      image.name.toLowerCase().startsWith(expected),
    );
    return hit?.url;
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) return undefined;

  const { data, error } = await supabase.storage.from(BUCKET).list('', {
    limit: 200,
  });
  if (error || !data) {
    if (error) console.error('[images] banner lookup failed:', error.message);
    return undefined;
  }

  const hit = data.find(
    (entry) =>
      Boolean(entry.id) &&
      BANNER_EXTENSIONS.includes(
        entry.name.split('.').pop()?.toLowerCase() ?? '',
      ) &&
      entry.name.toLowerCase().startsWith(expected),
  );
  if (!hit) return undefined;

  return supabase.storage.from(BUCKET).getPublicUrl(hit.name).data.publicUrl;
}
