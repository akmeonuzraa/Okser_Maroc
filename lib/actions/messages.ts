'use server';

import { storeMessage, type MessageKind } from '@/lib/messages';
import { validateMessageFile, type FileLike } from '@/lib/files';
import { checkMessageRateLimit } from '@/lib/rate-limit';
import {
  candidateSchema,
  contactSchema,
  enterpriseSchema,
  ENTERPRISE_SUBJECT_LABELS,
} from '@/lib/schemas/message';
import { fieldErrors } from '@/lib/schemas/common';

export type MessageState = {
  ok: boolean;
  message: string;
  errors: Record<string, string>;
};

const EMPTY: MessageState = { ok: false, message: '', errors: {} };

const KINDS: MessageKind[] = ['contact', 'enterprise', 'candidate'];

/**
 * Public form submission (contact / enterprise / candidate).
 *
 * Same order and protections as the job application action:
 *  1. honeypot — silently pretend success so bots learn nothing
 *  2. Zod validation of the text fields (also validated in the browser)
 *  3. optional file validation (candidate CV/photo)
 *  4. rate limiting (3 per email per hour)
 *  5. store (Supabase insert + optional upload, or mock in-memory)
 *
 * The `kind` hidden field selects which schema applies — never trust it:
 * an unknown kind is rejected before anything is read.
 */
export async function submitMessageAction(
  _prev: MessageState,
  formData: FormData,
): Promise<MessageState> {
  // 1. Honeypot: a real human never fills the hidden "website" field.
  const honeypot = String(formData.get('website') ?? '').trim();
  if (honeypot !== '') {
    return {
      ok: true,
      message: 'Votre message a bien été envoyé. Nous vous répondrons rapidement.',
      errors: {},
    };
  }

  // 2. Kind → schema.
  const kind = String(formData.get('kind') ?? '') as MessageKind;
  if (!KINDS.includes(kind)) {
    return { ...EMPTY, message: 'Formulaire inconnu. Rechargez la page.' };
  }

  let parsed:
    | { success: true; data: Record<string, string> }
    | { success: false; errors: Record<string, string> };

  if (kind === 'contact') {
    const result = contactSchema.safeParse({
      name: String(formData.get('name') ?? ''),
      email: String(formData.get('email') ?? ''),
      city: String(formData.get('city') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      message: String(formData.get('message') ?? ''),
      human: String(formData.get('human') ?? ''),
    });
    parsed = result.success
      ? { success: true, data: result.data as unknown as Record<string, string> }
      : { success: false, errors: fieldErrors(result.error.issues) };
  } else if (kind === 'enterprise') {
    const result = enterpriseSchema.safeParse({
      subject: String(formData.get('subject') ?? ''),
      name: String(formData.get('name') ?? ''),
      company: String(formData.get('company') ?? ''),
      email: String(formData.get('email') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      address: String(formData.get('address') ?? ''),
      message: String(formData.get('message') ?? ''),
      human: String(formData.get('human') ?? ''),
    });
    parsed = result.success
      ? { success: true, data: result.data as unknown as Record<string, string> }
      : { success: false, errors: fieldErrors(result.error.issues) };
  } else {
    const result = candidateSchema.safeParse({
      email: String(formData.get('email') ?? ''),
      emailConfirm: String(formData.get('emailConfirm') ?? ''),
      lastName: String(formData.get('lastName') ?? ''),
      firstName: String(formData.get('firstName') ?? ''),
      sex: String(formData.get('sex') ?? ''),
      birthDate: String(formData.get('birthDate') ?? ''),
      situation: String(formData.get('situation') ?? ''),
      city: String(formData.get('city') ?? ''),
      address: String(formData.get('address') ?? ''),
      phone: String(formData.get('phone') ?? ''),
      phone2: String(formData.get('phone2') ?? ''),
      diploma: String(formData.get('diploma') ?? ''),
      experience: String(formData.get('experience') ?? ''),
      skills: String(formData.get('skills') ?? ''),
      human: String(formData.get('human') ?? ''),
    });
    parsed = result.success
      ? { success: true, data: result.data as unknown as Record<string, string> }
      : { success: false, errors: fieldErrors(result.error.issues) };
  }

  if (!parsed.success) {
    return {
      ...EMPTY,
      errors: parsed.errors,
      message: 'Merci de corriger les champs en rouge.',
    };
  }

  // 3. Optional attachment (candidate only).
  let file: FileLike | undefined;
  if (kind === 'candidate') {
    const check = validateMessageFile(formData.get('cv'));
    if (Object.keys(check.errors).length > 0) {
      return {
        ...EMPTY,
        errors: check.errors,
        message: 'Merci de corriger les champs en rouge.',
      };
    }
    file = check.file;
  }

  // 4. Rate limiting.
  const allowed = await checkMessageRateLimit(parsed.data.email);
  if (!allowed) {
    return {
      ...EMPTY,
      errors: {
        email: 'Trop de messages envoyés depuis cette adresse. Réessayez dans une heure.',
      },
      message: 'Trop de tentatives. Réessayez dans une heure.',
    };
  }

  // 5. Store.
  const subject =
    kind === 'enterprise'
      ? ENTERPRISE_SUBJECT_LABELS[
          parsed.data.subject as keyof typeof ENTERPRISE_SUBJECT_LABELS
        ] ?? parsed.data.subject
      : kind === 'candidate'
        ? 'Candidature spontanée'
        : '';

  const name =
    kind === 'candidate'
      ? `${parsed.data.lastName} ${parsed.data.firstName}`.trim()
      : parsed.data.name;

  const body =
    kind === 'candidate'
      ? [
          parsed.data.experience && `Expériences : ${parsed.data.experience}`,
          parsed.data.skills && `Compétences : ${parsed.data.skills}`,
        ]
          .filter(Boolean)
          .join('\n\n')
      : parsed.data.message;

  const result = await storeMessage({
    kind,
    name,
    company: kind === 'enterprise' ? parsed.data.company : '',
    email: parsed.data.email,
    phone: parsed.data.phone,
    city: parsed.data.city,
    address: kind === 'contact' ? '' : parsed.data.address ?? '',
    subject,
    body: body ?? '',
    file,
  });

  if (!result.ok) {
    return { ...EMPTY, ...result, errors: result.errors ?? {} };
  }

  return { ok: true, message: result.message, errors: {} };
}
