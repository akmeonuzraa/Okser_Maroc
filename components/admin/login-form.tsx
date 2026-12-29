'use client';

import { useActionState } from 'react';
import { loginAction, type LoginState } from '@/lib/auth/actions';

/**
 * Admin sign-in form. Server action + useActionState: validation happens
 * here for UX and AGAIN in the action (Zod) for security.
 */
export default function AdminLoginForm({
  mockMode,
  mockEmail,
}: {
  mockMode: boolean;
  mockEmail: string;
}) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    loginAction,
    { error: null },
  );

  return (
    <form
      action={formAction}
      className="form-section"
      style={{ maxWidth: 420, margin: '0 auto' }}
    >
      <div className="form-section-title">Connexion administrateur</div>

      {state.error && (
        <div className="form-error" role="alert">
          {state.error}
        </div>
      )}

      <div className="form-group">
        <label htmlFor="admin-email">
          Email <span className="req">*</span>
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          required
          autoComplete="username"
          placeholder="Email"
        />
      </div>

      <div className="form-group">
        <label htmlFor="admin-password">
          Mot de passe <span className="req">*</span>
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Mot de passe"
        />
      </div>

      <button className="btn-rouge" type="submit" disabled={pending}>
        {pending ? 'Connexion…' : 'Connexion'}
      </button>

      {mockMode && (
        <p className="form-hint">
          Mode démo : Supabase n&apos;est pas encore configuré. Identifiant{' '}
          <code>{mockEmail}</code>, mot de passe <code>okser-admin-dev</code>{' '}
          (surchargeables avec <code>MOCK_ADMIN_EMAIL</code> /{' '}
          <code>MOCK_ADMIN_PASSWORD</code>). Renseignez les clés Supabase dans{' '}
          <code>.env.local</code> pour activer la vraie authentification.
        </p>
      )}
    </form>
  );
}
