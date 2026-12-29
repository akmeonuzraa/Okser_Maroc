import { z } from 'zod';

/**
 * Application form — used BOTH by the browser (inline errors) and by the
 * server action (authoritative re-check). Files are validated separately in
 * lib/files.ts because size/MIME checks need clearer messages.
 */
export const applicationSchema = z.object({
  offerId: z.string().max(64).optional().or(z.literal('')),
  fullName: z
    .string()
    .trim()
    .min(2, 'Indiquez votre nom complet.')
    .max(120, 'Nom trop long (120 caractères maximum).'),
  email: z.email('Adresse e-mail invalide.'),
  phone: z
    .string()
    .trim()
    .min(8, 'Numéro de téléphone invalide.')
    .max(30, 'Numéro de téléphone trop long.'),
  city: z
    .string()
    .trim()
    .min(2, 'Indiquez votre ville.')
    .max(80, 'Ville trop longue.'),
  message: z
    .string()
    .trim()
    .min(10, 'Décrivez votre profil en quelques mots (10 caractères minimum).')
    .max(3000, 'Message trop long (3000 caractères maximum).'),
  human: z.string().trim().min(1, 'Veuillez répondre à la question.'),
});

export type ApplicationInput = z.infer<typeof applicationSchema>;

/** Zod issue list → { field: message } for inline form errors. */
export function fieldErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
