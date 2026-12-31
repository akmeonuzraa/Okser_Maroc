'use client';

import { useActionState } from 'react';
import {
  setMessageStatusAction,
  type AdminFormState,
} from '@/lib/actions/admin';
import type { MessageKind, MessageRecord, MessageStatus } from '@/lib/messages';

/**
 * Messages dashboard: contact / enterprise / candidate enquiries with
 * read/handled status actions. Same row pattern as the applications table.
 */
const EMPTY: AdminFormState = { ok: false, message: '', errors: {} };

const KIND_LABELS: Record<MessageKind, string> = {
  contact: 'Contact',
  enterprise: 'Entreprise',
  candidate: 'Candidature',
};

const STATUS_LABELS: Record<MessageStatus, string> = {
  new: 'Nouvelle',
  read: 'Lue',
  handled: 'Traitée',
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

export default function MessagesTable({
  messages,
  fileUrls,
}: {
  messages: MessageRecord[];
  /** message id → short-lived signed URL for its attachment (Supabase mode). */
  fileUrls: Record<string, string>;
}) {
  const counts = {
    new: messages.filter((m) => m.status === 'new').length,
    read: messages.filter((m) => m.status === 'read').length,
    handled: messages.filter((m) => m.status === 'handled').length,
  };

  if (messages.length === 0) {
    return (
      <div style={{ padding: '25px 0 40px' }}>
        <div className="admin-notice">
          Aucun message pour le moment. Utilisez le formulaire de{' '}
          <code>/contact</code> pour en tester un.
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '25px 0 40px' }}>
      <div className="admin-stats">
        <span className="stat-chip">
          <b>{messages.length}</b> message{messages.length > 1 ? 's' : ''}
        </span>
        <span className="stat-chip">
          <b>{counts.new}</b> nouvelle{counts.new > 1 ? 's' : ''}
        </span>
        <span className="stat-chip">
          <b>{counts.read}</b> lue{counts.read > 1 ? 's' : ''}
        </span>
        <span className="stat-chip">
          <b>{counts.handled}</b> traitée{counts.handled > 1 ? 's' : ''}
        </span>
      </div>

      <table className="admin-table">
        <thead>
          <tr>
            <th>Type</th>
            <th>Expéditeur</th>
            <th>Sujet</th>
            <th>Message</th>
            <th>Reçu le</th>
            <th>Pièce</th>
            <th>Statut</th>
            <th style={{ width: 220 }}>Décision</th>
          </tr>
        </thead>
        <tbody>
          {messages.map((msg) => (
            <MessageRow
              key={msg.id}
              msg={msg}
              fileUrl={fileUrls[msg.id] ?? null}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MessageRow({
  msg,
  fileUrl,
}: {
  msg: MessageRecord;
  fileUrl: string | null;
}) {
  const [state, formAction, pending] = useActionState<
    AdminFormState,
    FormData
  >(setMessageStatusAction, EMPTY);

  const detail = [msg.email, msg.phone, msg.city, msg.address]
    .filter(Boolean)
    .join(' · ');

  return (
    <tr>
      <td>
        <span className={`kind-badge kind-${msg.kind}`}>
          {KIND_LABELS[msg.kind]}
        </span>
      </td>
      <td>
        <strong>{msg.name}</strong>
        {msg.company && <div className="cell-sub">{msg.company}</div>}
        <div className="cell-sub">{detail}</div>
      </td>
      <td>{msg.subject || '—'}</td>
      <td className="cell-message" title={msg.body}>
        {msg.body}
      </td>
      <td className="cell-sub">{formatDate(msg.createdAt)}</td>
      <td>
        {fileUrl ? (
          <a href={fileUrl} target="_blank" rel="noopener noreferrer">
            Télécharger
          </a>
        ) : (
          '—'
        )}
      </td>
      <td>
        <span className={`status-badge status-${msg.status}`}>
          {STATUS_LABELS[msg.status]}
        </span>
        {!state.ok && state.message && (
          <div className="field-error">{state.message}</div>
        )}
      </td>
      <td>
        <form action={formAction} className="admin-actions">
          <input type="hidden" name="id" defaultValue={msg.id} />
          {msg.status !== 'read' && (
            <button
              className="btn-small"
              type="submit"
              name="status"
              value="read"
              disabled={pending}
            >
              Marquer lu
            </button>
          )}
          {msg.status !== 'handled' && (
            <button
              className="btn-small btn-success"
              type="submit"
              name="status"
              value="handled"
              disabled={pending}
            >
              Traiter
            </button>
          )}
          {msg.status !== 'new' && (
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
