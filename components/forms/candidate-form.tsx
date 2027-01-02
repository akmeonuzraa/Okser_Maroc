'use client';

import { useActionState, useState } from 'react';
import CaptchaField from '@/components/captcha-field';
import {
  submitMessageAction,
  type MessageState,
} from '@/lib/actions/messages';
import { candidateSchema } from '@/lib/schemas/message';
import { fieldErrors } from '@/lib/schemas/common';

const INITIAL: MessageState = { ok: false, message: '', errors: {} };

function readForm(form: HTMLFormElement) {
  const fd = new FormData(form);
  return {
    email: String(fd.get('email') ?? ''),
    emailConfirm: String(fd.get('emailConfirm') ?? ''),
    lastName: String(fd.get('lastName') ?? ''),
    firstName: String(fd.get('firstName') ?? ''),
    sex: String(fd.get('sex') ?? ''),
    birthDate: String(fd.get('birthDate') ?? ''),
    situation: String(fd.get('situation') ?? ''),
    city: String(fd.get('city') ?? ''),
    address: String(fd.get('address') ?? ''),
    phone: String(fd.get('phone') ?? ''),
    phone2: String(fd.get('phone2') ?? ''),
    diploma: String(fd.get('diploma') ?? ''),
    experience: String(fd.get('experience') ?? ''),
    skills: String(fd.get('skills') ?? ''),
    human: String(fd.get('human') ?? ''),
  };
}

/**
 * Candidate page form ("Formulaire de Candidat").
 *
 * Same markup/classes as the original static page, now with named fields,
 * honeypot, double Zod validation (browser + server action) and inline errors.
 *
 * The account fields (password + confirm) are rendered WITHOUT `name`
 * attributes on purpose: public sign-up is disabled, so the passwords must
 * never be transmitted or stored anywhere.
 */
export default function CandidateForm() {
  const [serverState, formAction, pending] = useActionState(
    submitMessageAction,
    INITIAL,
  );
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  if (serverState.ok) {
    return (
      <div className="form-section">
        <div className="form-success" role="status">
          {serverState.message}
        </div>
      </div>
    );
  }

  const errors = { ...serverState.errors, ...clientErrors };
  const errorFor = (name: string) => errors[name];

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const parsed = candidateSchema.safeParse(readForm(event.currentTarget));
    if (!parsed.success) {
      event.preventDefault(); // block the server round-trip
      setClientErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setClientErrors({});
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      {serverState.message && !serverState.ok && (
        <div className="form-error" role="alert">
          {serverState.message}
        </div>
      )}

      {/* Honeypot — hidden from humans, tempting for bots */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hp-field"
        aria-hidden="true"
      />
      <input type="hidden" name="kind" value="candidate" />

      {/* Inscrivez-vous */}
      <div className="form-section">
        <div className="form-section-title">Inscrivez-vous</div>
        <div className="form-section-desc">
          Inscrivez- vous pour ouvrir un compte
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="candidate-email">
              E-mail <span className="req">*</span>
            </label>
            <input id="candidate-email"
              type="email"
              name="email"
              placeholder="E-mail *"
              aria-invalid={Boolean(errorFor('email'))}
            />
            {errorFor('email') && (
              <div className="field-error">{errorFor('email')}</div>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="candidate-emailConfirm">Confirmer</label>
            <input id="candidate-emailConfirm"
              type="email"
              name="emailConfirm"
              placeholder={"Confirmer l'E-mail *"}
              aria-invalid={Boolean(errorFor('emailConfirm'))}
            />
            {errorFor('emailConfirm') && (
              <div className="field-error">{errorFor('emailConfirm')}</div>
            )}
          </div>
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="candidate-password">
              Mot de passe <span className="req">*</span>
            </label>
            {/* No `name` on purpose: sign-up is disabled, the value is never sent. */}
            <input id="candidate-password" type="password" placeholder="Mot de passe *" />
          </div>
          <div className="form-group">
            <label htmlFor="candidate-password-confirm">Confirmer</label>
            <input id="candidate-password-confirm"
              type="password"
              placeholder="Confirmer le mot de passe *"
            />
          </div>
        </div>
      </div>

      {/* Identification */}
      <div className="form-section">
        <div className="form-section-title">Identification</div>
        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="candidate-lastName">
              Nom <span className="req">*</span>
            </label>
            <input id="candidate-lastName"
              type="text"
              name="lastName"
              placeholder="Nom *"
              aria-invalid={Boolean(errorFor('lastName'))}
            />
            {errorFor('lastName') && (
              <div className="field-error">{errorFor('lastName')}</div>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="candidate-firstName">
              Prénom <span className="req">*</span>
            </label>
            <input id="candidate-firstName"
              type="text"
              name="firstName"
              placeholder="prénom *"
              aria-invalid={Boolean(errorFor('firstName'))}
            />
            {errorFor('firstName') && (
              <div className="field-error">{errorFor('firstName')}</div>
            )}
          </div>
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="candidate-sex">Sexe</label>
            <select id="candidate-sex" name="sex" defaultValue="">
              <option value="">-- Sélectionner --</option>
              <option value="M">Masculin</option>
              <option value="F">Féminin</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="candidate-birthDate">
              Date de Naissance <span className="req">*</span>
            </label>
            <input id="candidate-birthDate"
              type="text"
              name="birthDate"
              placeholder="Date de Naissance *"
              aria-invalid={Boolean(errorFor('birthDate'))}
            />
            {errorFor('birthDate') && (
              <div className="field-error">{errorFor('birthDate')}</div>
            )}
          </div>
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="candidate-situation">Situation</label>
            <select id="candidate-situation" name="situation" defaultValue="">
              <option value="">-- Sélectionner --</option>
              <option value="celibataire">Célibataire</option>
              <option value="marie">Marié(e)</option>
              <option value="divorce">Divorcé(e)</option>
              <option value="veuf">Veuf(ve)</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="candidate-city">
              Ville <span className="req">*</span>
            </label>
            <input id="candidate-city"
              type="text"
              name="city"
              placeholder="ville *"
              aria-invalid={Boolean(errorFor('city'))}
            />
            {errorFor('city') && (
              <div className="field-error">{errorFor('city')}</div>
            )}
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="candidate-address">
            Adresse <span className="req">*</span>
          </label>
          <textarea id="candidate-address"
            name="address"
            placeholder="Adresse"
            aria-invalid={Boolean(errorFor('address'))}
          />
          {errorFor('address') && (
            <div className="field-error">{errorFor('address')}</div>
          )}
        </div>
        <div className="form-row-2">
          <div className="form-group">
            <label htmlFor="candidate-phone">
              Tél ou Gsm <span className="req">*</span>
            </label>
            <input id="candidate-phone"
              type="tel"
              name="phone"
              placeholder="Tél ou Gsm"
              aria-invalid={Boolean(errorFor('phone'))}
            />
            {errorFor('phone') && (
              <div className="field-error">{errorFor('phone')}</div>
            )}
          </div>
          <div className="form-group">
            <label htmlFor="candidate-phone2">Tél ou Gsm 2</label>
            <input id="candidate-phone2" type="tel" name="phone2" placeholder="Tél ou Gsm 2" />
          </div>
        </div>
      </div>

      {/* Formations & Expériences */}
      <div className="form-section">
        <div className="form-section-title">Formations &amp; Expériences</div>
        <div className="form-group">
          <label htmlFor="candidate-diploma">Diplômes</label>
          <select id="candidate-diploma" name="diploma" defaultValue="">
            <option value="">-- Sélectionner --</option>
            <option value="aucun">Aucun diplôme</option>
            <option value="cep">CEP</option>
            <option value="bepc">BEP/BEP</option>
            <option value="bac">Baccalauréat</option>
            <option value="bac2">Bac +2</option>
            <option value="bac3">Bac +3</option>
            <option value="bac5">Bac +5 et plus</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="candidate-experience">
            Expériences <span className="req">*</span>
          </label>
          <textarea id="candidate-experience"
            name="experience"
            placeholder="Vos Expériences *"
            aria-invalid={Boolean(errorFor('experience'))}
          />
          {errorFor('experience') && (
            <div className="field-error">{errorFor('experience')}</div>
          )}
        </div>
      </div>

      {/* Compétences */}
      <div className="form-section">
        <div className="form-section-title">Compétences</div>
        <div className="form-group">
          <label htmlFor="candidate-skills">
            Compétences Spécifiques <span className="req">*</span>
          </label>
          <textarea id="candidate-skills"
            name="skills"
            placeholder="Compétences Spécifiques*"
            aria-invalid={Boolean(errorFor('skills'))}
          />
          {errorFor('skills') && (
            <div className="field-error">{errorFor('skills')}</div>
          )}
        </div>
      </div>

      {/* CV */}
      <div className="form-section">
        <div className="form-section-title">Envoyez votre CV</div>
        <div className="form-group">
          <label htmlFor="candidate-cv">CV + Photo</label>
          <input id="candidate-cv" type="file" name="cv" accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp" />
          <small style={{ color: '#666', fontSize: '11px' }}>
            PDF, Word, JPEG, PNG ou WEBP — 4 Mo maximum
          </small>
          {errorFor('cv') && (
            <div className="field-error">{errorFor('cv')}</div>
          )}
        </div>
      </div>

      <div className="form-section">
        <CaptchaField />
        <div className="form-group">
          <label htmlFor="candidate-human">
            Vous êtes un être Humain <span className="req">*</span>
          </label>
          <input id="candidate-human"
            type="text"
            name="human"
            placeholder="Vous êtes un être Humain *"
            aria-invalid={Boolean(errorFor('human'))}
          />
          {errorFor('human') && (
            <div className="field-error">{errorFor('human')}</div>
          )}
        </div>
      </div>

      <button
        className="btn-rouge"
        style={{ marginBottom: '30px' }}
        type="submit"
        disabled={pending}
      >
        {pending ? 'Envoi…' : 'Envoyer la candidature'}
      </button>
    </form>
  );
}
