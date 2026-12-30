'use client';

import { useActionState } from 'react';
import {
  deleteImageAction,
  uploadImageAction,
  type AdminFormState,
} from '@/lib/actions/admin';
import type { SiteImage } from '@/lib/images';

/**
 * Image manager for the public `site-images` bucket.
 *
 * Upload with the SAME filename = replace (storage upsert / mock overwrite).
 * A file named `banner-<variant>.<ext>` overrides the background of the
 * matching page banner — the badge below tells the admin which one.
 */
const EMPTY: AdminFormState = { ok: false, message: '', errors: {} };

const BANNER_LABELS: Record<string, string> = {
  gard: 'Bannière Services / Jardinage',
  presentation: 'Bannière Présentation',
  candidat: 'Bannière Espace Candidat',
  entreprise: 'Bannière Espace Entreprise',
  contact: 'Bannière Contact',
};

function bannerLabel(name: string): string | null {
  const match = /^banner-([a-z0-9-]+)\.[a-z0-9]+$/i.exec(name);
  if (!match) return null;
  return BANNER_LABELS[match[1].toLowerCase()] ?? null;
}

function formatSize(bytes: number | null): string {
  if (bytes === null) return '';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export default function ImageManager({ images }: { images: SiteImage[] }) {
  const [state, formAction, pending] = useActionState<
    AdminFormState,
    FormData
  >(uploadImageAction, EMPTY);

  return (
    <div style={{ padding: '25px 0 40px' }}>
      <form action={formAction} className="form-section admin-form">
        <div className="form-section-title">Ajouter / remplacer une image</div>

        {state.message && (
          <div className={state.ok ? 'form-success' : 'form-error'} role="alert">
            {state.message}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="image-file">
            Fichier <span className="req">*</span>
          </label>
          <input
            id="image-file"
            name="image"
            type="file"
            accept="image/*"
            required
          />
          {state.errors.image && (
            <div className="field-error">{state.errors.image}</div>
          )}
          <small className="field-hint">
            JPEG, PNG, WEBP, GIF ou SVG — 4 Mo maximum. Envoyez à nouveau un
            fichier portant le même nom pour le remplacer.
          </small>
        </div>

        <button className="btn-rouge" type="submit" disabled={pending}>
          {pending ? 'Envoi…' : "Envoyer l'image"}
        </button>

        <p className="form-hint">
          Pour remplacer le fond d&apos;une bannière publique, nommez le fichier{' '}
          <code>banner-contact.svg</code>, <code>banner-presentation.svg</code>,{' '}
          <code>banner-candidat.svg</code>, <code>banner-entreprise.svg</code>{' '}
          ou <code>banner-gard.svg</code> — la page correspondante l&apos;utilise
          automatiquement. Les CV des candidatures, eux, restent dans le bucket
          privé <code>cvs</code>.
        </p>
      </form>

      <h3 className="admin-subtitle">
        Images en ligne ({images.length})
      </h3>

      {images.length === 0 ? (
        <div className="admin-notice">
          Aucune image dans le bucket <code>site-images</code> pour le moment.
        </div>
      ) : (
        <div className="admin-grid">
          {images.map((image) => (
            <ImageTile key={image.name} image={image} />
          ))}
        </div>
      )}
    </div>
  );
}

function ImageTile({ image }: { image: SiteImage }) {
  const [state, formAction, pending] = useActionState<
    AdminFormState,
    FormData
  >(deleteImageAction, EMPTY);

  const banner = bannerLabel(image.name);

  return (
    <div className="admin-thumb-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="admin-thumb"
        src={image.url}
        alt={image.name}
        loading="lazy"
      />
      <div className="admin-thumb-name" title={image.name}>
        {image.name}
      </div>
      <div className="cell-sub">
        {[formatSize(image.size), image.source === 'demo' ? 'démo' : null]
          .filter(Boolean)
          .join(' · ')}
      </div>

      {banner && <span className="banner-tag">{banner}</span>}

      {!state.ok && state.message && (
        <div className="field-error">{state.message}</div>
      )}

      <form action={formAction} className="admin-actions">
        <input type="hidden" name="name" defaultValue={image.name} />
        <button
          className="btn-small btn-danger"
          type="submit"
          disabled={pending}
          onClick={(event) => {
            if (
              !window.confirm(`Supprimer définitivement « ${image.name} » ?`)
            ) {
              event.preventDefault();
            }
          }}
        >
          {pending ? '…' : 'Supprimer'}
        </button>
      </form>
    </div>
  );
}
