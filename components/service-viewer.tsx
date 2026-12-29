'use client';

import { useState } from 'react';

const SLIDE_HEIGHT = 290; // px — matches the original carousel step

type Tab = { id: string; label: string };

/**
 * Service page body: vertical image carousel + tabbed content.
 * Ported from js/pages/gard.js rendering + initTabs / initCarousel
 * (js/layout.js).
 *
 * `content` HTML comes from lib/services.ts (first-party static copy only).
 */
export default function ServiceViewer({
  images,
  tabs,
  content,
}: {
  images: string[];
  tabs: Tab[];
  content: Record<string, string>;
}) {
  const [activeTab, setActiveTab] = useState(tabs[0]?.id);
  const [offset, setOffset] = useState(0);

  const maxOffset = Math.max(0, (images.length - 1) * SLIDE_HEIGHT);

  const move = (dir: 'prev' | 'next') => {
    setOffset((o) =>
      dir === 'next'
        ? Math.min(o + SLIDE_HEIGHT, maxOffset)
        : Math.max(o - SLIDE_HEIGHT, 0),
    );
  };

  return (
    <>
      <div className="gard-carousel">
        <div className="carousel-viewport">
          <button
            type="button"
            className="carousel-arrow carousel-up"
            aria-label="Image précédente"
            onClick={() => move('prev')}
          >
            &#9650;
          </button>
          <div
            className="carousel-track"
            style={{ transform: `translateY(-${offset}px)` }}
          >
            {images.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="Image service" />
            ))}
          </div>
          <button
            type="button"
            className="carousel-arrow carousel-down"
            aria-label="Image suivante"
            onClick={() => move('next')}
          >
            &#9660;
          </button>
        </div>
      </div>

      <div className="gard-tabs" role="tablist">
        {tabs.map((t) => (
          <div
            key={t.id}
            role="tab"
            tabIndex={0}
            aria-selected={activeTab === t.id}
            className={`gard-tab${activeTab === t.id ? ' active' : ''}`}
            onClick={() => setActiveTab(t.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveTab(t.id);
              }
            }}
          >
            {t.label}
          </div>
        ))}
      </div>

      <div className="gard-content">
        {tabs.map((t) => (
          <div
            key={t.id}
            id={`tab-${t.id}`}
            role="tabpanel"
            className={`tab-panel${activeTab === t.id ? ' active' : ''}`}
            // Static first-party HTML from lib/services.ts — never user input.
            dangerouslySetInnerHTML={{ __html: content[t.id] ?? '' }}
          />
        ))}
      </div>
    </>
  );
}
