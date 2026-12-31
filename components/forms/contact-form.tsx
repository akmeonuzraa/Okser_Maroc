'use client';

import { useActionState, useState } from 'react';
import CaptchaField from '@/components/captcha-field';
import {
  submitMessageAction,
  type MessageState,
} from '@/lib/actions/messages';
import { contactSchema } from '@/lib/schemas/message';
import { fieldErrors } from '@/lib/schemas/common';

const INITIAL: MessageState = { ok: false, message: '', errors: {} };

function readForm(form: HTMLFormElement) {
  const fd = new FormData(form);
  return {
    name: String(fd.get('name') ?? ''),
    email: String(fd.get('email') ?? ''),
    city: String(fd.get('city') ?? ''),
    phone: String(fd.get('phone') ?? ''),
    message: String(fd.get('message') ?? ''),
    human: String(fd.get('human') ?? ''),
  };
}

/**
 * Contact page message form ("Laissez nous un message").
 *
 * Same markup/classes as the original static page, now with named fields,
 * honeypot, double Zod validation (browser + server action) and inline errors.
 */
export default function ContactForm() {
  const [serverState, formAction, pending] = useActionState(
    submitMessageAction,
    INITIAL,
  );
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

  if (serverState.ok) {
    return (
      <div className="contact-form-block">
        <div className="form-success" role="status">
          {serverState.message}
        </div>
      </div>
    );
  }

  const errors = { ...serverState.errors, ...clientErrors };
  const errorFor = (name: string) => errors[name];

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const parsed = contactSchema.safeParse(readForm(event.currentTarget));
    if (!parsed.success) {
      event.preventDefault(); // block the server round-trip
      setClientErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setClientErrors({});
  };

  return (
    <form
      className="contact-form-block"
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
      <input type="hidden" name="kind" value="contact" />

      <div className="form-group">
        <input
          type="text"
          name="name"
          placeholder="Nom / Raison Sociale *"
          aria-invalid={Boolean(errorFor('name'))}
        />
        {errorFor('name') && (
          <div className="field-error">{errorFor('name')}</div>
        )}
      </div>
      <div className="form-group">
        <input
          type="email"
          name="email"
          placeholder="Address E-mail *"
          aria-invalid={Boolean(errorFor('email'))}
        />
        {errorFor('email') && (
          <div className="field-error">{errorFor('email')}</div>
        )}
      </div>
      <div className="form-group">
        <input
          type="text"
          name="city"
          placeholder="Ville *"
          aria-invalid={Boolean(errorFor('city'))}
        />
        {errorFor('city') && (
          <div className="field-error">{errorFor('city')}</div>
        )}
      </div>
      <div className="form-group">
        <input
          type="tel"
          name="phone"
          placeholder="Tél *"
          aria-invalid={Boolean(errorFor('phone'))}
        />
        {errorFor('phone') && (
          <div className="field-error">{errorFor('phone')}</div>
        )}
      </div>
      <div className="form-group">
        <textarea
          name="message"
          placeholder="Votre Message *"
          aria-invalid={Boolean(errorFor('message'))}
        />
        {errorFor('message') && (
          <div className="field-error">{errorFor('message')}</div>
        )}
      </div>

      <CaptchaField />

      <div className="contact-human-row">
        <input
          type="text"
          name="human"
          placeholder="êtes-vous un être humain ? *"
          aria-invalid={Boolean(errorFor('human'))}
        />
        {errorFor('human') && (
          <div className="field-error">{errorFor('human')}</div>
        )}
        <button className="btn-rouge" type="submit" disabled={pending}>
          {pending ? 'Envoi…' : 'Envoyer'}
        </button>
      </div>
    </form>
  );
}
