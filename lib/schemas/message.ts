import { z } from 'zod';

/**
 * Public contact / enterprise / candidate forms.
 *
 * One schema per form kind, shared by the browser (instant inline errors)
 * and the server action (authoritative re-check) — the same double-validation
 * pattern as the job application form.
 *
 * NOTE: the candidate form also renders account fields (password + confirm).
 * Public sign-up is disabled by design, so those inputs are deliberately
 * submitted WITHOUT a `name` attribute: they never reach the server and are
 * not part of this schema.
 */

const humanField = z
  .string()
  .trim()
  .min(1, 'Veuillez répondre à la question.');

const emailField = z.email('Adresse e-mail invalide.');

const phoneField = z
  .string()
  .trim()
  .min(8, 'Numéro de téléphone invalide.')
  .max(30, 'Numéro de téléphone trop long.');

const nameField = z
  .string()
  .trim()
  .min(2, 'Indiquez votre nom.')
  .max(120, 'Nom trop long (120 caractères maximum).');

const cityField = z
  .string()
  .trim()
  .min(2, 'Indiquez votre ville.')
  .max(80, 'Ville trop longue.');

const bodyField = z
  .string()
  .trim()
  .min(10, 'Décrivez votre demande en quelques mots (10 caractères minimum).')
  .max(3000, 'Message trop long (3000 caractères maximum).');

const addressField = z
  .string()
  .trim()
  .min(5, 'Indiquez votre adresse.')
  .max(300, 'Adresse trop longue.');

// ---------------------------------------------------------------------------
// Contact form — Nom / Raison Sociale, e-mail, ville, tél, message
// ---------------------------------------------------------------------------

export const contactSchema = z.object({
  name: nameField,
  email: emailField,
  city: cityField,
  phone: phoneField,
  message: bodyField,
  human: humanField,
});

export type ContactInput = z.infer<typeof contactSchema>;

// ---------------------------------------------------------------------------
// Enterprise form — sujet, nom, société, e-mail, tél, adresse, message
// ---------------------------------------------------------------------------

export const ENTERPRISE_SUBJECTS = [
  'gardiennage',
  'recrutement',
  'externalisation',
  'autre',
] as const;

/** Select value → label stored in the `subject` column (readable in admin). */
export const ENTERPRISE_SUBJECT_LABELS: Record<(typeof ENTERPRISE_SUBJECTS)[number], string> = {
  gardiennage: 'Gardiennage et Surveillance',
  recrutement: 'Recrutement et mise à disposition',
  externalisation: 'Externalisation des taches et services',
  autre: 'Autre',
};

export const enterpriseSchema = z.object({
  subject: z
    .string()
    .trim()
    .refine(
      (v) => (ENTERPRISE_SUBJECTS as readonly string[]).includes(v),
      'Choisissez un sujet.',
    ),
  name: nameField,
  company: z
    .string()
    .trim()
    .min(2, 'Indiquez le nom de la société.')
    .max(120, 'Nom de société trop long.'),
  email: emailField,
  phone: phoneField,
  address: addressField,
  message: bodyField,
  human: humanField,
});

export type EnterpriseInput = z.infer<typeof enterpriseSchema>;

// ---------------------------------------------------------------------------
// Candidate form — e-mail (+ confirmation), identité, coordonnées, formation,
// expériences, compétences. CV file validated separately (lib/files.ts).
// ---------------------------------------------------------------------------

export const candidateSchema = z
  .object({
    email: emailField,
    emailConfirm: z
      .string()
      .trim()
      .min(1, 'Confirmez votre adresse e-mail.'),
    lastName: nameField,
    firstName: nameField,
    sex: z.enum(['', 'M', 'F'], 'Choisissez un sexe.'),
    birthDate: z
      .string()
      .trim()
      .min(4, 'Indiquez votre date de naissance.')
      .max(60, 'Date de naissance trop longue.'),
    situation: z.enum(['', 'celibataire', 'marie', 'divorce', 'veuf']),
    city: cityField,
    address: addressField,
    phone: phoneField,
    phone2: z.string().trim().max(30, 'Numéro de téléphone trop long.'),
    diploma: z.enum(['', 'aucun', 'cep', 'bepc', 'bac', 'bac2', 'bac3', 'bac5']),
    experience: bodyField,
    skills: bodyField,
    human: humanField,
  })
  .refine((data) => data.email.toLowerCase() === data.emailConfirm.toLowerCase(), {
    message: 'Les adresses e-mail ne correspondent pas.',
    path: ['emailConfirm'],
  });

export type CandidateInput = z.infer<typeof candidateSchema>;
