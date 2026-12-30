'use server';

import { storeApplication } from '@/lib/applications';
import { validateFiles } from '@/lib/files';
import { checkApplicationRateLimit } from '@/lib/rate-limit';
import { applicationSchema } from '@/lib/schemas/application';
import { fieldErrors } from '@/lib/schemas/common';

export type ApplyState = {
  ok: boolean;
  message: string;
  errors: Record<string, string>;
};

const EMPTY: ApplyState = { ok: false, message: '', errors: {} };

/**
 * Job application submission.
 *
 * Order matters:
 *  1. honeypot — silently pretend success so bots learn nothing
 *  2. Zod validation of the text fields (also validated in the browser)
 *  3. file size/MIME validation
 *  4. rate limiting (3 per email per hour)
 *  5. store (Supabase upload + insert, or mock in-memory)
 *
 * Errors come back as { field: message } so the form can show them inline.
 */
export async function submitApplicationAction(
  _prev: ApplyState,
  formData: FormData,
): Promise<ApplyState> {
  // 1. Honeypot: a real human never fills the hidden "website" field.
  const honeypot = String(formData.get('website') ?? '').trim();
  if (honeypot !== '') {
    return {
      ok: true,
      message:
        'Votre candidature a bien été envoyée. Nous vous recontacterons rapidement.',
      errors: {},
    };
  }

  // 2. Text fields.
  const parsed = applicationSchema.safeParse({
    offerId: String(formData.get('offerId') ?? ''),
    fullName: String(formData.get('fullName') ?? ''),
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    city: String(formData.get('city') ?? ''),
    message: String(formData.get('message') ?? ''),
    human: String(formData.get('human') ?? ''),
  });

  if (!parsed.success) {
    return {
      ...EMPTY,
      errors: fieldErrors(parsed.error.issues),
      message: 'Merci de corriger les champs en rouge.',
    };
  }

  // 3. Files.
  const files = validateFiles(formData.get('cv'), formData.get('photo'));
  if (Object.keys(files.errors).length > 0) {
    return {
      ...EMPTY,
      errors: files.errors,
      message: 'Merci de corriger les champs en rouge.',
    };
  }

  // 4. Rate limiting.
  const allowed = await checkApplicationRateLimit(parsed.data.email);
  if (!allowed) {
    return {
      ...EMPTY,
      errors: {
        email: 'Trop de candidatures envoyées depuis cette adresse. Réessayez dans une heure.',
      },
      message: 'Trop de tentatives. Réessayez dans une heure.',
    };
  }

  // 5. Store.
  const result = await storeApplication({
    offerId: parsed.data.offerId || null,
    fullName: parsed.data.fullName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    city: parsed.data.city,
    message: parsed.data.message,
    cv: files.cv!,
    photo: files.photo,
  });

  if (!result.ok) {
    return { ...EMPTY, ...result, errors: result.errors ?? {} };
  }

  return { ok: true, message: result.message, errors: {} };
}
