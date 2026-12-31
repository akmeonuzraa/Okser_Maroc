'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/session';
import {
  deleteOffer,
  createOffer,
  updateOffer,
} from '@/lib/offers';
import { setApplicationStatus } from '@/lib/applications';
import { setMessageStatus } from '@/lib/messages';
import { deleteSiteImage, uploadSiteImage } from '@/lib/images';
import { fieldErrors } from '@/lib/schemas/common';
import { offerSchema } from '@/lib/schemas/offer';

/**
 * Server actions for the admin area (step 4).
 *
 * EVERY action starts with `requireAdmin()` — the route guard protects the
 * pages, this protects the actions themselves (they can be POSTed directly).
 * In Supabase mode RLS is a third, independent gate.
 *
 * Mutations revalidate the public pages so /offres and the banners refresh
 * immediately after a change.
 */
export type AdminFormState = {
  ok: boolean;
  message: string;
  errors: Record<string, string>;
};

const EMPTY: AdminFormState = { ok: false, message: '', errors: {} };

/** Public + admin pages read offers/banners from these paths. */
function revalidatePublic(): void {
  revalidatePath('/', 'layout');
}

// ---------------------------------------------------------------------------
// Job offers
// ---------------------------------------------------------------------------

/** Create (no `id`) or update (hidden `id` field) a job offer. */
export async function saveOfferAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const id = String(formData.get('id') ?? '').trim();
  const parsed = offerSchema.safeParse({
    title: String(formData.get('title') ?? ''),
    location: String(formData.get('location') ?? ''),
    description: String(formData.get('description') ?? ''),
    status: String(formData.get('status') ?? ''),
  });

  if (!parsed.success) {
    return {
      ...EMPTY,
      errors: fieldErrors(parsed.error.issues),
      message: 'Merci de corriger les champs en rouge.',
    };
  }

  const result = id
    ? await updateOffer(id, parsed.data)
    : await createOffer(parsed.data);

  if (!result.ok) {
    return { ...EMPTY, message: result.error ?? "Enregistrement impossible." };
  }

  revalidatePublic();
  return {
    ok: true,
    message: id ? 'Offre mise à jour.' : 'Offre créée.',
    errors: {},
  };
}

export async function deleteOfferAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return { ...EMPTY, message: 'Offre introuvable.' };

  const result = await deleteOffer(id);
  if (!result.ok) {
    return { ...EMPTY, message: result.error ?? 'Suppression impossible.' };
  }

  revalidatePublic();
  return { ok: true, message: 'Offre supprimée.', errors: {} };
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------

/** Accept / decline / reset an application (buttons submit status value). */
export async function setApplicationStatusAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const id = String(formData.get('id') ?? '').trim();
  const status = String(formData.get('status') ?? '');

  if (!id || (status !== 'accepted' && status !== 'declined' && status !== 'new')) {
    return { ...EMPTY, message: 'Action invalide.' };
  }

  const result = await setApplicationStatus(id, status);
  if (!result.ok) {
    return { ...EMPTY, message: result.error ?? 'Mise à jour impossible.' };
  }

  // Admin pages are dynamic — no revalidation needed, the list re-renders.
  return { ok: true, message: 'Candidature mise à jour.', errors: {} };
}

// ---------------------------------------------------------------------------
// Messages (public contact / enterprise / candidate forms)
// ---------------------------------------------------------------------------

/** Mark a message as new / read / handled (buttons submit the status value). */
export async function setMessageStatusAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const id = String(formData.get('id') ?? '').trim();
  const status = String(formData.get('status') ?? '');

  if (!id || (status !== 'new' && status !== 'read' && status !== 'handled')) {
    return { ...EMPTY, message: 'Action invalide.' };
  }

  const result = await setMessageStatus(id, status);
  if (!result.ok) {
    return { ...EMPTY, message: result.error ?? 'Mise à jour impossible.' };
  }

  return { ok: true, message: 'Message mis à jour.', errors: {} };
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

export async function uploadImageAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const file = formData.get('image');
  if (!(file instanceof File) || file.size === 0) {
    return {
      ...EMPTY,
      errors: { image: 'Choisissez une image à envoyer.' },
      message: 'Aucun fichier sélectionné.',
    };
  }

  const result = await uploadSiteImage(file);
  if (!result.ok) {
    return { ...EMPTY, message: result.error ?? "L'envoi a échoué." };
  }

  // Banners are read by static pages — refresh everything that shows one.
  revalidatePublic();
  return {
    ok: true,
    message: `Image « ${result.name} » enregistrée.`,
    errors: {},
  };
}

export async function deleteImageAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();

  const name = String(formData.get('name') ?? '').trim();
  if (!name) return { ...EMPTY, message: 'Image introuvable.' };

  const result = await deleteSiteImage(name);
  if (!result.ok) {
    return { ...EMPTY, message: result.error ?? 'Suppression impossible.' };
  }

  revalidatePublic();
  return { ok: true, message: 'Image supprimée.', errors: {} };
}
