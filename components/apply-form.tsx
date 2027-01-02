'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import CaptchaField from '@/components/captcha-field';
import {
  submitApplicationAction,
  type ApplyState,
} from '@/lib/actions/applications';
import { validateFiles } from '@/lib/files';
import { applicationSchema } from '@/lib/schemas/application';
import { fieldErrors } from '@/lib/schemas/common';

const INITIAL: ApplyState = { ok: false, message: '', errors: {} };

function readForm(form: HTMLFormElement) {
  const fd = new FormData(form);
  return {
    fd,
    values: {
      offerId: String(fd.get('offerId') ?? ''),
      fullName: String(fd.get('fullName') ?? ''),
      email: String(fd.get('email') ?? ''),
      phone: String(fd.get('phone') ?? ''),
      city: String(fd.get('city') ?? ''),
      message: String(fd.get('message') ?? ''),
      human: String(fd.get('human') ?? ''),
    },
  };
}

/**
 * Job application form.
 *
 * Validation runs TWICE with the same Zod schema: in the browser on submit
 * (instant inline errors, no round-trip) and again inside the server action
 * (authoritative — never trust the client).
 */
export default function ApplyForm({
  offerId,
  offerTitle,
}: {
  offerId?: string;
  offerTitle?: string;
}) {
  const [serverState, formAction, pending] = useActionState(
    submitApplicationAction,
    INITIAL,
  );
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  if (serverState.ok) {
    return (
      <div className="form-section">
        <div className="form-success" role="status">
          {serverState.message}
        </div>
        <p className="form-intro">
          {offerTitle ? (
            <>
              Votre candidature à « {offerTitle} » a été enregistrée.
            </>
          ) : (
            'Votre candidature a été enregistrée.'
          )}
        </p>
        <Link href="/offres" className="btn-plus">
          &#9666; Retour aux offres
        </Link>
      </div>
    );
  }

  const errors = { ...serverState.errors, ...clientErrors };
  const errorFor = (name: string) => errors[name];

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const { values } = readForm(event.currentTarget);
    const parsed = applicationSchema.safeParse(values);
    const files = validateFiles(
      event.currentTarget.elements.namedItem('cv'),
      event.currentTarget.elements.namedItem('photo'),
    );

    const next: Record<string, string> = {
      ...(parsed.success ? {} : fieldErrors(parsed.error.issues)),
      ...files.errors,
    };

    if (Object.keys(next).length > 0) {
      event.preventDefault(); // block the server round-trip
      setClientErrors(next);
      return;
    }
    setClientErrors({});
  };

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="form-section"
    >
      {serverState.message && !serverState.ok && (
        <div className="form-error" role="alert">
          {serverState.message}
        </div>
      )}

      {offerId && <input type="hidden" name="offerId" value={offerId} />}

      {/* Honeypot — hidden from humans, tempting for bots */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hp-field"
        aria-hidden="true"
      />

      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="apply-fullName">
            Nom complet <span className="req">*</span>
          </label>
          <input id="apply-fullName"
            type="text"
            name="fullName"
            placeholder="Nom complet *"
            aria-invalid={Boolean(errorFor('fullName'))}
          />
          {errorFor('fullName') && (
            <div className="field-error">{errorFor('fullName')}</div>
          )}
        </div>
        <div className="form-group">
          <label htmlFor="apply-email">
            E-mail <span className="req">*</span>
          </label>
          <input id="apply-email"
            type="email"
            name="email"
            placeholder="E-mail *"
            aria-invalid={Boolean(errorFor('email'))}
          />
          {errorFor('email') && (
            <div className="field-error">{errorFor('email')}</div>
          )}
        </div>
      </div>

      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="apply-phone">
            Tél ou Gsm <span className="req">*</span>
          </label>
          <input id="apply-phone"
            type="tel"
            name="phone"
            placeholder="Tél ou Gsm *"
            aria-invalid={Boolean(errorFor('phone'))}
          />
          {errorFor('phone') && (
            <div className="field-error">{errorFor('phone')}</div>
          )}
        </div>
        <div className="form-group">
          <label htmlFor="apply-city">
            Ville <span className="req">*</span>
          </label>
          <input id="apply-city"
            type="text"
            name="city"
            placeholder="Ville *"
            aria-invalid={Boolean(errorFor('city'))}
          />
          {errorFor('city') && (
            <div className="field-error">{errorFor('city')}</div>
          )}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="apply-message">
          Votre message <span className="req">*</span>
        </label>
        <textarea id="apply-message"
          name="message"
          placeholder="Présentez votre expérience et votre profil *"
          style={{ minHeight: '120px' }}
          aria-invalid={Boolean(errorFor('message'))}
        />
        {errorFor('message') && (
          <div className="field-error">{errorFor('message')}</div>
        )}
      </div>

      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="apply-cv">
            CV (PDF ou Word) <span className="req">*</span>
          </label>
          <input id="apply-cv" type="file" name="cv" accept=".pdf,.doc,.docx" />
          <small className="field-hint">4 Mo maximum</small>
          {errorFor('cv') && <div className="field-error">{errorFor('cv')}</div>}
        </div>
        <div className="form-group">
          <label htmlFor="apply-photo">Photo</label>
          <input id="apply-photo"
            type="file"
            name="photo"
            accept="image/jpeg,image/png,image/webp"
          />
          <small className="field-hint">JPEG, PNG ou WEBP — 2 Mo max</small>
          {errorFor('photo') && (
            <div className="field-error">{errorFor('photo')}</div>
          )}
        </div>
      </div>

      <CaptchaField />

      <div className="form-group">
        <label htmlFor="apply-human">
          Vous êtes un être Humain <span className="req">*</span>
        </label>
        <input id="apply-human"
          type="text"
          name="human"
          placeholder="Recopiez le code ci-dessus *"
          aria-invalid={Boolean(errorFor('human'))}
        />
        {errorFor('human') && (
          <div className="field-error">{errorFor('human')}</div>
        )}
      </div>

      <button className="btn-rouge" type="submit" disabled={pending}>
        {pending ? 'Envoi en cours…' : 'Envoyer ma candidature'}
      </button>
    </form>
  );
}
