/**
 * Application storage.
 *
 * Supabase mode: uploads the CV/photo to the PRIVATE `cvs` bucket, then
 * inserts the row (RLS allows anonymous inserts — candidates have no account).
 * Mock mode: keeps submissions in memory so the admin dashboard (step 4)
 * has something to show during preview.
 *
 * Imported only from server code (Server Actions).
 */
import { createClient } from '@supabase/supabase-js';
import {
  hasSupabaseConfig,
  supabaseAnonKey,
  supabaseServiceRoleKey,
  supabaseUrl,
} from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { storageKey, type FileLike } from '@/lib/files';

export type ApplicationRecord = {
  id: string;
  offerId: string | null;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  message: string;
  cvPath: string | null;
  photoPath: string | null;
  cvName: string | null;
  status: 'new' | 'accepted' | 'declined';
  createdAt: string;
};

export type SubmitResult = {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
};

/** In-memory store used when Supabase is not configured (preview/demo). */
const mockApplications: ApplicationRecord[] = [
  {
    id: 'mock_app_1',
    offerId: '1',
    fullName: 'Yassine El Amrani',
    email: 'yassine.elamrani@demo.ma',
    phone: '+212 6 12 34 56 78',
    city: 'Agadir',
    message:
      "Bonjour, je suis disponible immédiatement pour un poste de gardien de nuit et je possède une expérience de 4 ans dans la surveillance de sites industriels.",
    cvPath: null,
    photoPath: null,
    cvName: 'cv_yassine_elamrani.pdf',
    status: 'new',
    createdAt: '2026-12-29T09:30:00.000Z',
  },
  {
    id: 'mock_app_2',
    offerId: '1',
    fullName: 'Fatima Zahra Bennis',
    email: 'f.zahra.bennis@demo.ma',
    phone: '+212 6 98 76 54 32',
    city: 'Inezgane',
    message:
      "Diplômée en gestion des ressources humaines, je souhaite rejoindre OKSER MAROC en tant que chargée de relations clients. Références disponibles sur demande.",
    cvPath: null,
    photoPath: null,
    cvName: 'cv_fatima_zahra_bennis.pdf',
    status: 'accepted',
    createdAt: '2026-12-27T14:05:00.000Z',
  },
  {
    id: 'mock_app_3',
    offerId: null,
    fullName: 'Mohamed Ouhssaine',
    email: 'm.ouhssaine@demo.ma',
    phone: '+212 6 55 44 33 22',
    city: 'Dcheira',
    message:
      "Candidature spontanée pour un poste d'agent de nettoyage. Je travaille dans le secteur depuis six ans et je suis disponible en horaires décalés.",
    cvPath: null,
    photoPath: null,
    cvName: null,
    status: 'declined',
    createdAt: '2026-12-24T08:45:00.000Z',
  },
];

function mockId(): string {
  return `mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Storage client for uploads. Uses the service-role key when available
 * (server-side only — never shipped to the browser) so uploads do not
 * depend on the caller's session.
 */
function createStorageClient() {
  if (supabaseServiceRoleKey && supabaseUrl) {
    return createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return null;
}

export async function storeApplication(input: {
  offerId: string | null;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  message: string;
  cv: FileLike;
  photo?: FileLike;
}): Promise<SubmitResult> {
  const id = hasSupabaseConfig ? crypto.randomUUID() : mockId();

  if (!hasSupabaseConfig) {
    mockApplications.unshift({
      id,
      offerId: input.offerId,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      city: input.city,
      message: input.message,
      cvPath: null,
      photoPath: null,
      cvName: input.cv.name,
      status: 'new',
      createdAt: new Date().toISOString(),
    });
    return {
      ok: true,
      message:
        `Votre candidature a bien été enregistrée (mode démo : aucune donnée n'est envoyée tant que Supabase n'est pas configuré).`,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, message: 'Service momentanément indisponible.' };
  }

  const serviceClient = createStorageClient();
  const uploadClient = serviceClient ?? supabase;

  // ---- 1. Upload the files to the private bucket -------------------------
  const cvKey = storageKey(id, 'cv', input.cv.name);
  const { error: cvError } = await uploadClient.storage
    .from('cvs')
    .upload(cvKey, input.cv as unknown as File, {
      contentType: input.cv.type || 'application/octet-stream',
      upsert: false,
    });

  if (cvError) {
    console.error('[applications] cv upload failed:', cvError.message);
    return {
      ok: false,
      message:
        "Impossible d'enregistrer votre CV. Réessayez dans un instant.",
      errors: { cv: "Impossible d'envoyer le fichier." },
    };
  }

  let photoKey: string | null = null;
  if (input.photo) {
    photoKey = storageKey(id, 'photo', input.photo.name);
    const { error: photoError } = await uploadClient.storage
      .from('cvs')
      .upload(photoKey, input.photo as unknown as File, {
        contentType: input.photo.type || 'application/octet-stream',
        upsert: false,
      });
    if (photoError) {
      // Photo is optional: keep going, but log it.
      console.error('[applications] photo upload failed:', photoError.message);
      photoKey = null;
    }
  }

  // ---- 2. Insert the row (RLS allows anonymous inserts) -------------------
  const { error: insertError } = await supabase.from('applications').insert({
    id,
    offer_id: input.offerId || null,
    full_name: input.fullName,
    email: input.email,
    phone: input.phone,
    city: input.city,
    message: input.message,
    cv_path: cvKey,
    photo_path: photoKey,
    status: 'new',
  });

  if (insertError) {
    console.error('[applications] insert failed:', insertError.message);
    return {
      ok: false,
      message: "Impossible d'enregistrer votre candidature. Réessayez.",
    };
  }

  return {
    ok: true,
    message:
      'Votre candidature a bien été envoyée. Nous vous recontacterons rapidement.',
  };
}

/** All applications, newest first (admin only — see RLS). Used in step 4. */
export async function listApplications(): Promise<ApplicationRecord[]> {
  if (!hasSupabaseConfig) return mockApplications;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return mockApplications;

  const { data, error } = await supabase
    .from('applications')
    .select(
      'id, offer_id, full_name, email, phone, city, message, cv_path, photo_path, status, created_at',
    )
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.error('[applications] list failed:', error?.message);
    return mockApplications;
  }

  return data.map((row) => ({
    id: row.id,
    offerId: row.offer_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    message: row.message,
    cvPath: row.cv_path,
    photoPath: row.photo_path,
    cvName: row.cv_path ? row.cv_path.split('/').pop() ?? null : null,
    status:
      row.status === 'accepted'
        ? 'accepted'
        : row.status === 'declined'
          ? 'declined'
          : 'new',
    createdAt: row.created_at,
  }));
}

/**
 * Accept or decline an application (admin action, RLS-gated in Supabase
 * mode; in-memory in mock mode).
 */
export async function setApplicationStatus(
  id: string,
  status: 'accepted' | 'declined' | 'new',
): Promise<{ ok: boolean; error?: string }> {
  if (!hasSupabaseConfig) {
    const record = mockApplications.find((a) => a.id === id);
    if (!record) return { ok: false, error: 'Candidature introuvable.' };
    record.status = status;
    return { ok: true };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Service indisponible.' };

  const { error } = await supabase
    .from('applications')
    .update({ status })
    .eq('id', id);

  if (error) {
    console.error('[applications] status update failed:', error.message);
    return { ok: false, error: 'Impossible de mettre à jour la candidature.' };
  }
  return { ok: true };
}

/**
 * Short-lived signed URL to download a CV/photo from the PRIVATE bucket.
 * Returns null in mock mode (files were never stored) or when the path is
 * missing — the admin UI then hides the link.
 */
export async function signedFileUrl(
  path: string | null,
): Promise<string | null> {
  if (!path || !hasSupabaseConfig) return null;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.storage
    .from('cvs')
    .createSignedUrl(path, 60 * 15); // 15 minutes

  if (error) {
    console.error('[applications] signed url failed:', error.message);
    return null;
  }
  return data.signedUrl;
}
