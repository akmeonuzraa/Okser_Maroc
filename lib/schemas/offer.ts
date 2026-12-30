import { z } from 'zod';

/**
 * Job offer create/update — used by the admin form in the browser AND
 * re-checked inside the server action (never trust the client).
 */
export const offerSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Titre trop court (3 caractères minimum).')
    .max(200, 'Titre trop long (200 caractères maximum).'),
  location: z
    .string()
    .trim()
    .min(2, 'Indiquez la localisation.')
    .max(120, 'Localisation trop longue.'),
  description: z
    .string()
    .trim()
    .min(10, 'Décrivez le poste (10 caractères minimum).')
    .max(5000, 'Description trop longue (5000 caractères maximum).'),
  status: z.enum(['draft', 'open', 'closed'], {
    message: 'Statut invalide.',
  }),
});

export type OfferInput = z.infer<typeof offerSchema>;
