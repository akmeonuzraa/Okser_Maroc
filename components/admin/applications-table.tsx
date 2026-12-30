'use client';

import { useActionState } from 'react';
import {
  setApplicationStatusAction,
  type AdminFormState,
} from '@/lib/actions/admin';
import type { ApplicationRecord } from '@/lib/applications';

/**
 * Applications dashboard: list, status badges, accept/decline, CV download.
 * Rows are client components so each one can drive its own server action
 * (useActionState) and show failures inline.
 */
const EMPTY: AdminFormState = { ok: false, message: '', errors: {} };

const STATUS_LABELS: Record<ApplicationRecord['status'], string> = {
  new: 'Nouvelle',
  accepted: 'Acceptée',
  declined: 'Refusée',
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ApplicationsTable({
  applications,
  offerTitles,
  cvUrls,
}: {
  applications: ApplicationRecord[];
  /** offer id → title, so rows can name the offer applied to. */
  offerTitles: Record<string, string>;
  /** application id → short-lived signed URL for its CV (Supabase mode). */
  cvUrls: Record<string, string>;
}) {
  const counts = {
    new: applications.filter((a) => a.status === 'new').length,
    accepted: applications.filter((a) => a.status === 'accepted').length,
    declined: applications.filter((a) => a.status === 'declined').length,
  };

  if (applications.length === 0) {
    return (
      <div style={{ padding: '25px 0 40px' }}>
        <div className="admin-notice">
          Aucune candidature pour le moment. Déposez une candidature depuis{' '}
          <code>/offres</code> pour tester le tableau de bord.
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '25px 0 40px' }}>
      <div className="admin-stats">
        <span className="stat-chip">
          <b>{applications.length}</b> candidature
          {applications.length > 1 ? 's' : ''}
        </span>
        <span className="stat-chip">
          <b>{counts.new}</b> nouvelle{counts.new > 1 ? 's' : ''}
        </span>
        <span className="stat-chip">
          <b>{counts.accepted}</b> acceptée{counts.accepted > 1 ? 's' : ''}
        </span>
        <span className="stat-chip">
          <b>{counts.declined}</b> refusée{counts.declined > 1 ? 's' : ''}
        </span>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Candidat</th>
            <th>Ville</th>
            <th>Message</th>
            <th>Offre</th>
            <th>Déposée le</th>
            <th>CV</th>
            <th>Statut</th>
            <th style={{ width: 220 }}>Décision</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((app) => (
            <ApplicationRow
              key={app.id}
              app={app}
              offerTitle={
                app.offerId ? offerTitles[app.offerId] ?? '—' : 'Spontanée'
              }
              cvUrl={cvUrls[app.id] ?? null}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ApplicationRow({
  app,
  offerTitle,
  cvUrl,
}: {
  app: ApplicationRecord;
  offerTitle: string;
  cvUrl: string | null;
}) {
  const [state, formAction, pending] = useActionState<
    AdminFormState,
    FormData
  >(setApplicationStatusAction, EMPTY);

  return (
    <tr>
      <td>
        <strong>{app.fullName}</strong>
        <div className="cell-sub">{app.email}</div>
        <div className="cell-sub">{app.phone}</div>
      </td>
      <td>{app.city}</td>
      <td className="cell-message" title={app.message}>
        {app.message}
      </td>
      <td>{offerTitle}</td>
      <td className="cell-sub">{formatDate(app.createdAt)}</td>
      <td>
        {cvUrl ? (
          <a href={cvUrl} target="_blank" rel="noopener noreferrer">
            Télécharger
          </a>
        ) : app.cvName ? (
          <span className="cell-sub" title="Fichier non stocké (mode démo)">
            {app.cvName}
          </span>
        ) : (
          '—'
        )}
      </td>
      <td>
        <span className={`status-badge status-${app.status}`}>
          {STATUS_LABELS[app.status]}
        </span>
        {!state.ok && state.message && (
          <div className="field-error">{state.message}</div>
        )}
      </td>
      <td>
        <form action={formAction} className="admin-actions">
          <input type="hidden" name="id" defaultValue={app.id} />
          {app.status !== 'accepted' && (
            <button
              className="btn-small btn-success"
              type="submit"
              name="status"
              value="accepted"
              disabled={pending}
            >
              Accepter
            </button>
          )}
          {app.status !== 'declined' && (
            <button
              className="btn-small btn-danger"
              type="submit"
              name="status"
              value="declined"
              disabled={pending}
            >
              Refuser
            </button>
          )}
          {app.status !== 'new' && (
            <button
              className="btn-small"
              type="submit"
              name="status"
              value="new"
              disabled={pending}
            >
              Annuler
            </button>
          )}
        </form>
      </td>
    </tr>
  );
}
