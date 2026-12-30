'use client';

import { useActionState, useState } from 'react';
import {
  deleteOfferAction,
  saveOfferAction,
  type AdminFormState,
} from '@/lib/actions/admin';
import type { JobOffer } from '@/lib/offers';

/**
 * Offers admin: list every status, inline create/edit form, delete.
 * Server data arrives as props from the (server) /admin/offres page; every
 * mutation is a Server Action guarded by requireAdmin() + RLS.
 */
const EMPTY: AdminFormState = { ok: false, message: '', errors: {} };

const STATUS_LABELS: Record<JobOffer['status'], string> = {
  open: 'Publiée',
  draft: 'Brouillon',
  closed: 'Clôturée',
};

export default function OffersAdmin({ offers }: { offers: JobOffer[] }) {
  // 'new' = create form (always rendered so the form works without JS and
  // is present in the server HTML); a JobOffer = edit mode.
  const [editing, setEditing] = useState<JobOffer | 'new'>('new');

  const counts = {
    open: offers.filter((o) => o.status === 'open').length,
    draft: offers.filter((o) => o.status === 'draft').length,
    closed: offers.filter((o) => o.status === 'closed').length,
  };

  return (
    <div style={{ padding: '25px 0 40px' }}>
      <div className="admin-stats">
        <span className="stat-chip">
          <b>{offers.length}</b> offre{offers.length > 1 ? 's' : ''} au total
        </span>
        <span className="stat-chip">
          <b>{counts.open}</b> publiée{counts.open > 1 ? 's' : ''}
        </span>
        <span className="stat-chip">
          <b>{counts.draft}</b> brouillon{counts.draft > 1 ? 's' : ''}
        </span>
        <span className="stat-chip">
          <b>{counts.closed}</b> clôturée{counts.closed > 1 ? 's' : ''}
        </span>
      </div>

      <div className="admin-toolbar">
        <p className="form-hint" style={{ margin: 0 }}>
          Seules les offres <strong>publiées</strong> apparaissent sur{' '}
          <code>/offres</code> et dans le panneau « Derniers Offres ».
        </p>
        {editing !== 'new' && (
          <button
            className="btn-rouge"
            type="button"
            onClick={() => setEditing('new')}
          >
            Nouvelle offre
          </button>
        )}
      </div>

      {/* key: remount when switching create ↔ edit so defaultValues refresh */}
      <OfferForm
        key={editing === 'new' ? 'new' : editing.id}
        offer={editing === 'new' ? null : editing}
        onCancel={() => setEditing('new')}
      />

      {offers.length === 0 ? (
        <div className="admin-notice">
          Aucune offre pour le moment — créez la première avec « Nouvelle
          offre ».
        </div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Localisation</th>
              <th>Statut</th>
              <th>Date</th>
              <th style={{ width: 210 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {offers.map((offer) => (
              <OfferRow
                key={offer.id}
                offer={offer}
                onEdit={() => setEditing(offer)}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function OfferForm({
  offer,
  onCancel,
}: {
  offer: JobOffer | null;
  onCancel: () => void;
}) {
  const [state, formAction, pending] = useActionState<
    AdminFormState,
    FormData
  >(saveOfferAction, EMPTY);

  return (
    <form action={formAction} className="form-section admin-form">
      <div className="form-section-title">
        {offer ? `Modifier : ${offer.title}` : 'Nouvelle offre'}
      </div>

      {state.message && (
        <div className={state.ok ? 'form-success' : 'form-error'} role="alert">
          {state.message}
        </div>
      )}

      {offer && <input type="hidden" name="id" defaultValue={offer.id} />}

      <div className="form-group">
        <label htmlFor="offer-title">
          Titre <span className="req">*</span>
        </label>
        <input
          id="offer-title"
          name="title"
          type="text"
          required
          defaultValue={offer?.title ?? ''}
          placeholder="Titre de l'offre"
        />
        {state.errors.title && (
          <div className="field-error">{state.errors.title}</div>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="offer-location">
          Localisation <span className="req">*</span>
        </label>
        <input
          id="offer-location"
          name="location"
          type="text"
          required
          defaultValue={offer?.location ?? ''}
          placeholder="Ville / région"
        />
        {state.errors.location && (
          <div className="field-error">{state.errors.location}</div>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="offer-description">
          Description <span className="req">*</span>
        </label>
        <textarea
          id="offer-description"
          name="description"
          required
          rows={6}
          defaultValue={offer?.description ?? ''}
          placeholder="Description du poste…"
        />
        {state.errors.description && (
          <div className="field-error">{state.errors.description}</div>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="offer-status">Statut</label>
        <select
          id="offer-status"
          name="status"
          defaultValue={offer?.status ?? 'draft'}
        >
          <option value="draft">Brouillon (invisible)</option>
          <option value="open">Publiée (visible sur /offres)</option>
          <option value="closed">Clôturée (invisible)</option>
        </select>
        {state.errors.status && (
          <div className="field-error">{state.errors.status}</div>
        )}
        <small className="field-hint">
          La date affichée publiquement est figée à la première publication.
        </small>
      </div>

      <div className="admin-actions">
        <button className="btn-rouge" type="submit" disabled={pending}>
          {pending
            ? 'Enregistrement…'
            : offer
              ? 'Enregistrer'
              : "Créer l'offre"}
        </button>
        {offer && (
          <button className="btn-small" type="button" onClick={onCancel}>
            Retour
          </button>
        )}
      </div>
    </form>
  );
}

function OfferRow({ offer, onEdit }: { offer: JobOffer; onEdit: () => void }) {
  const [state, formAction, pending] = useActionState<
    AdminFormState,
    FormData
  >(deleteOfferAction, EMPTY);

  return (
    <tr>
      <td>
        <strong>{offer.title}</strong>
        {!state.ok && state.message && (
          <div className="field-error">{state.message}</div>
        )}
      </td>
      <td>{offer.location}</td>
      <td>
        <span className={`status-badge status-${offer.status}`}>
          {STATUS_LABELS[offer.status]}
        </span>
      </td>
      <td>{offer.date || '—'}</td>
      <td>
        <div className="admin-actions">
          <button className="btn-small" type="button" onClick={onEdit}>
            Modifier
          </button>
          <form action={formAction}>
            <input type="hidden" name="id" defaultValue={offer.id} />
            <button
              className="btn-small btn-danger"
              type="submit"
              disabled={pending}
              onClick={(event) => {
                if (
                  !window.confirm(
                    `Supprimer définitivement « ${offer.title} » ?`,
                  )
                ) {
                  event.preventDefault();
                }
              }}
            >
              {pending ? '…' : 'Supprimer'}
            </button>
          </form>
        </div>
      </td>
    </tr>
  );
}
