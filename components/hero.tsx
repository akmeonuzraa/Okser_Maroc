'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { JobOffer } from '@/lib/offers';

const SLIDE_INTERVAL_MS = 15000;

/**
 * Home page hero: 3 cross-fading service slides + job offer card.
 * Ported from index.html + initHeroSlider (js/layout.js).
 *
 * The offer is passed in from the server (page.tsx) because client
 * components cannot query the database.
 *
 * Accessibility: the slider (WCAG 2.2.2) can be paused with a visible
 * toggle, pauses while hovered or while focus is inside it, and does not
 * auto-advance at all when the user prefers reduced motion. Inactive
 * slides are aria-hidden so assistive tech only reads the visible one.
 */
export default function Hero({ offer }: { offer: JobOffer | null }) {
  const [current, setCurrent] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const paused = userPaused || hovering || reducedMotion;

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setCurrent((c) => (c + 1) % 3);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused]);

  return (
    <section
      className="hero"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocusCapture={() => setHovering(true)}
      onBlurCapture={() => setHovering(false)}
    >
      <div
        className={`hero-slide fade-edges${current === 0 ? ' active' : ''}`}
        aria-hidden={current !== 0}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/5.png"
          alt="Gardiennage et Surveillance"
          className="hero-slide-bg"
        />
        <div className="hero-bar hero-bar-left">
          Gardiennage et Surveillance
        </div>
        <ul className="hero-list">
          <li>Sécurité et Surveillance</li>
          <li>Accueil et Animation</li>
          <li>Conseil et Formation</li>
        </ul>
      </div>

      <div
        className={`hero-slide fade-edges bar-wide${current === 1 ? ' active' : ''}`}
        aria-hidden={current !== 1}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/3.png"
          alt="Recrutement et mise à disposition du personnel"
          className="hero-slide-bg"
        />
        <div className="hero-bar hero-bar-left">
          Recrutement et mise à disposition du personnel
        </div>
        <ul className="hero-list">
          <li>Recrutement</li>
          <li>Mission Temporaire</li>
          <li>Gestion de Contrat</li>
        </ul>
      </div>

      <div
        className={`hero-slide${current === 2 ? ' active' : ''}`}
        aria-hidden={current !== 2}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/4.png"
          alt="Externalisation des taches et services"
          className="hero-slide-bg"
        />
        <div className="hero-bar hero-bar-left">
          Externalisation des taches et services
        </div>
        <ul className="hero-list">
          <li>Nettoyage industriel</li>
          <li>Jardinage et Traitement des espaces verts</li>
          <li>Désinsectisation Dératisation</li>
        </ul>
      </div>

      <div className="hero-bar hero-bar-right">
        <Link href="/offres">Offres D&apos;emploi</Link>
      </div>
      {offer && (
        <div className="hero-offre">
          <div className="hero-offre-card">
            <span className="date-badge">{offer.date}</span>
            <div className="offre-title">{offer.title}</div>
            <div className="offre-location">{offer.location}</div>
          </div>
        </div>
      )}

      <button
        type="button"
        className="hero-pause"
        aria-pressed={userPaused}
        aria-label={
          userPaused
            ? 'Reprendre le défilement des images'
            : 'Mettre en pause le défilement des images'
        }
        onClick={() => setUserPaused((p) => !p)}
      >
        {userPaused ? '▶ Reprendre' : '❚❚ Pause'}
      </button>
    </section>
  );
}
