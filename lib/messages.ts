/**
 * Public message storage (contact / enterprise / candidate forms).
 *
 * Supabase mode: an optional candidate CV is uploaded to the PRIVATE `cvs`
 * bucket (same policy as job applications), then the row is inserted — RLS
 * allows anonymous inserts because visitors have no account.
 * Mock mode: keeps submissions in memory so the admin dashboard has
 * something to show during preview (same trade-off as applications).
 *
 * Imported only from server code (Server Actions).
 */
import { createClient } from '@supabase/supabase-js';
import {
  hasSupabaseConfig,
  supabaseServiceRoleKey,
  supabaseUrl,
} from '@/lib/supabase/config';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { storageKey, type FileLike } from '@/lib/files';

export type MessageKind = 'contact' | 'enterprise' | 'candidate';
export type MessageStatus = 'new' | 'read' | 'handled';

export type MessageRecord = {
  id: string;
  kind: MessageKind;
  name: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  subject: string;
  body: string;
  filePath: string | null;
  status: MessageStatus;
  createdAt: string;
};

export type StoreResult = {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
};

/** In-memory store used when Supabase is not configured (preview/demo). */
const mockMessages: MessageRecord[] = [
  {
    id: 'mock_msg_1',
    kind: 'enterprise',
    name: 'Hassan Tazi',
    company: 'Atlas Distribution',
    email: 'h.tazi@atlas-distribution.ma',
    phone: '+212 522 44 55 66',
    city: 'Aït Melloul',
    address: 'Zone Industrielle, Lot 45, Aït Melloul',
    subject: 'Gardiennage et Surveillance',
    body: "Bonjour, nous cherchons une équipe de gardiennage pour notre entrepôt d'Aït Melloul (3 équipes, 24/7). Pouvez-vous nous transmettre un devis ?",
    filePath: null,
    status: 'read',
    createdAt: '2026-12-30T10:15:00.000Z',
  },
  {
    id: 'mock_msg_2',
    kind: 'contact',
    name: 'OKSER Visiteur Demo',
    company: '',
    email: 'visiteur@demo.ma',
    phone: '+212 6 11 22 33 44',
    city: 'Agadir',
    address: '',
    subject: '',
    body: 'Bonjour, quelles sont vos horaires de réception pour un dépôt de candidature spontanée ?',
    filePath: null,
    status: 'new',
    createdAt: '2026-12-31T08:05:00.000Z',
  },
];

function mockId(): string {
  return `mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Service-role storage client so uploads don't depend on the visitor session. */
function createStorageClient() {
  if (supabaseServiceRoleKey && supabaseUrl) {
    return createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return null;
}

export async function storeMessage(input: {
  kind: MessageKind;
  name: string;
  company: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  subject: string;
  body: string;
  file?: FileLike;
}): Promise<StoreResult> {
  const id = hasSupabaseConfig ? crypto.randomUUID() : mockId();

  if (!hasSupabaseConfig) {
    mockMessages.unshift({
      id,
      kind: input.kind,
      name: input.name,
      company: input.company,
      email: input.email,
      phone: input.phone,
      city: input.city,
      address: input.address,
      subject: input.subject,
      body: input.body,
      filePath: null, // files are not stored in mock mode
      status: 'new',
      createdAt: new Date().toISOString(),
    });
    return {
      ok: true,
      message:
        "Votre message a bien été enregistré (mode démo : aucune donnée n'est envoyée tant que Supabase n'est pas configuré).",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, message: 'Service momentanément indisponible.' };
  }

  // ---- 1. Optional attachment (candidate form) ----------------------------
  let fileKey: string | null = null;
  if (input.file) {
    const serviceClient = createStorageClient();
    const uploadClient = serviceClient ?? supabase;
    fileKey = storageKey(id, 'cv', input.file.name);
    const { error: uploadError } = await uploadClient.storage
      .from('cvs')
      .upload(fileKey, input.file as unknown as File, {
        contentType: input.file.type || 'application/octet-stream',
        upsert: false,
      });
    if (uploadError) {
      console.error('[messages] file upload failed:', uploadError.message);
      return {
        ok: false,
        message: "Impossible d'enregistrer la pièce jointe. Réessayez.",
        errors: { cv: "Impossible d'envoyer le fichier." },
      };
    }
  }

  // ---- 2. Insert the row (RLS allows anonymous inserts) -------------------
  const { error: insertError } = await supabase.from('messages').insert({
    id,
    kind: input.kind,
    name: input.name,
    company: input.company,
    email: input.email,
    phone: input.phone,
    city: input.city,
    address: input.address,
    subject: input.subject,
    body: input.body,
    file_path: fileKey,
    status: 'new',
  });

  if (insertError) {
    console.error('[messages] insert failed:', insertError.message);
    return { ok: false, message: "Impossible d'enregistrer votre message. Réessayez." };
  }

  return {
    ok: true,
    message: 'Votre message a bien été envoyé. Nous vous répondrons rapidement.',
  };
}

/** All messages, newest first (admin only — see RLS). */
export async function listMessages(): Promise<MessageRecord[]> {
  if (!hasSupabaseConfig) return mockMessages;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return mockMessages;

  const { data, error } = await supabase
    .from('messages')
    .select(
      'id, kind, name, company, email, phone, city, address, subject, body, file_path, status, created_at',
    )
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.error('[messages] list failed:', error?.message);
    return mockMessages;
  }

  return data.map((row) => ({
    id: row.id,
    kind: row.kind === 'enterprise' ? 'enterprise' : row.kind === 'candidate' ? 'candidate' : 'contact',
    name: row.name,
    company: row.company,
    email: row.email,
    phone: row.phone,
    city: row.city,
    address: row.address,
    subject: row.subject,
    body: row.body,
    filePath: row.file_path,
    status: row.status === 'read' ? 'read' : row.status === 'handled' ? 'handled' : 'new',
    createdAt: row.created_at,
  }));
}

/** Mark a message as new / read / handled (admin action, RLS-gated). */
export async function setMessageStatus(
  id: string,
  status: MessageStatus,
): Promise<{ ok: boolean; error?: string }> {
  if (!hasSupabaseConfig) {
    const record = mockMessages.find((m) => m.id === id);
    if (!record) return { ok: false, error: 'Message introuvable.' };
    record.status = status;
    return { ok: true };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Service indisponible.' };

  const { error } = await supabase
    .from('messages')
    .update({ status })
    .eq('id', id);

  if (error) {
    console.error('[messages] status update failed:', error.message);
    return { ok: false, error: 'Impossible de mettre à jour le message.' };
  }
  return { ok: true };
}

/** Short-lived signed URL for an attached file (Supabase mode only). */
export async function signedMessageFileUrl(path: string | null): Promise<string | null> {
  if (!path || !hasSupabaseConfig) return null;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.storage
    .from('cvs')
    .createSignedUrl(path, 60 * 15); // 15 minutes

  if (error) {
    console.error('[messages] signed url failed:', error.message);
    return null;
  }
  return data.signedUrl;
}
