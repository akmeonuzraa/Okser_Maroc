'use client';

import { useActionState, useState } from 'react';
import CaptchaField from '@/components/captcha-field';
import {
  submitMessageAction,
  type MessageState,
} from '@/lib/actions/messages';
import { enterpriseSchema } from '@/lib/schemas/message';
import { fieldErrors } from '@/lib/schemas/common';

const INITIAL: MessageState = { ok: false, message: '', errors: {} };

function readForm(form: HTMLFormElement) {
  const fd = new FormData(form);
  return {
    subject: String(fd.get('subject') ?? ''),
    name: String(fd.get('name') ?? ''),
    company: String(fd.get('company') ?? ''),
    email: String(fd.get('email') ?? ''),
    phone: String(fd.get('phone') ?? ''),
    address: String(fd.get('address') ?? ''),
    message: String(fd.get('message') ?? ''),
    human: String(fd.get('human') ?? ''),
  };
}

/**
 * Enterprise page form ("Formulaire Entreprise").
 *
 * Same markup/classes as the original static page, now with named fields,
 * honeypot, double Zod validation (browser + server action) and inline errors.
 */
export default function EnterpriseForm() {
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
    const parsed = enterpriseSchema.safeParse(readForm(event.currentTarget));
    if (!parsed.success) {
      event.preventDefault(); // block the server round-trip
      setClientErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setClientErrors({});
  };

  return (
    <form
      className="form-section"
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
    >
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
      <input type="hidden" name="kind" value="enterprise" />

      <div className="form-group">
        <label htmlFor="enterprise-subject">Sujet</label>
        <select id="enterprise-subject"
          name="subject"
          defaultValue=""
          aria-invalid={Boolean(errorFor('subject'))}
        >
          <option value=""></option>
          <option value="gardiennage">Gardiennage et Surveillance</option>
          <option value="recrutement">Recrutement et mise à disposition</option>
          <option value="externalisation">
            Externalisation des taches et services
          </option>
          <option value="autre">Autre</option>
        </select>
        {errorFor('subject') && (
          <div className="field-error">{errorFor('subject')}</div>
        )}
      </div>
      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="enterprise-name">
            Nom &amp; Prénom <span className="req">*</span>
          </label>
          <input id="enterprise-name"
            type="text"
            name="name"
            placeholder="Nom prénom *"
            aria-invalid={Boolean(errorFor('name'))}
          />
          {errorFor('name') && (
            <div className="field-error">{errorFor('name')}</div>
          )}
        </div>
        <div className="form-group">
          <label htmlFor="enterprise-company">
            Société <span className="req">*</span>
          </label>
          <input id="enterprise-company"
            type="text"
            name="company"
            placeholder="Société *"
            aria-invalid={Boolean(errorFor('company'))}
          />
          {errorFor('company') && (
            <div className="field-error">{errorFor('company')}</div>
          )}
        </div>
      </div>
      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor="enterprise-email">
            E-mail <span className="req">*</span>
          </label>
          <input id="enterprise-email"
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
          <label htmlFor="enterprise-phone">
            Tél <span className="req">*</span>
          </label>
          <input id="enterprise-phone"
            type="tel"
            name="phone"
            placeholder="Tél *"
            aria-invalid={Boolean(errorFor('phone'))}
          />
          {errorFor('phone') && (
            <div className="field-error">{errorFor('phone')}</div>
          )}
        </div>
      </div>
      <div className="form-group">
        <label htmlFor="enterprise-address">
          Adresse <span className="req">*</span>
        </label>
        <textarea id="enterprise-address"
          name="address"
          placeholder="Adresse *"
          aria-invalid={Boolean(errorFor('address'))}
        />
        {errorFor('address') && (
          <div className="field-error">{errorFor('address')}</div>
        )}
      </div>
      <div className="form-group">
        <label htmlFor="enterprise-message">
          Message <span className="req">*</span>
        </label>
        <textarea id="enterprise-message"
          name="message"
          placeholder="Message *"
          style={{ minHeight: '120px' }}
          aria-invalid={Boolean(errorFor('message'))}
        />
        {errorFor('message') && (
          <div className="field-error">{errorFor('message')}</div>
        )}
      </div>

      {/* Captcha */}
      <CaptchaField />
      <div className="form-group">
        <label htmlFor="enterprise-human">
          Vous êtes un être Humain <span className="req">*</span>
        </label>
        <input id="enterprise-human"
          type="text"
          name="human"
          placeholder="Recopiez le code"
          aria-invalid={Boolean(errorFor('human'))}
        />
        {errorFor('human') && (
          <div className="field-error">{errorFor('human')}</div>
        )}
      </div>

      <button className="btn-rouge" type="submit" disabled={pending}>
        {pending ? 'Envoi…' : 'Envoyer'}
      </button>
    </form>
  );
}
