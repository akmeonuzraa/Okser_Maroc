'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

/** Pre-hydration viewport height; replaced by the measured image height. */
const FALLBACK_SLIDE_HEIGHT = 290; // px

type Tab = { id: string; label: string };

/**
 * Service page body: vertical image carousel + tabbed content.
 * Ported from js/pages/gard.js rendering + initTabs / initCarousel
 * (js/layout.js).
 *
 * `content` HTML comes from lib/services.ts (first-party static copy only).
 *
 * Accessibility: the carousel step follows the rendered image height (no
 * hardcoded px), the arrows disable at both ends, tabs use a roving
 * tabindex with Arrow/Home/End keyboard navigation (APG pattern), and the
 * inactive tabpanels are hidden from assistive tech.
 */
export default function ServiceViewer({
  images,
  imageLabel,
  tabs,
  content,
}: {
  images: string[];
  imageLabel: string;
  tabs: Tab[];
  content: Record<string, string>;
}) {
  const [activeTab, setActiveTab] = useState(tabs[0]?.id);
  const [index, setIndex] = useState(0);
  const [slideHeight, setSlideHeight] = useState<number | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Measure the rendered image so the viewport and the carousel step stay
  // correct at any viewport width (ResizeObserver covers resizes too).
  useEffect(() => {
    const viewport = viewportRef.current;
    const img = viewport?.querySelector('img');
    if (!img) return;
    const update = () => setSlideHeight(img.getBoundingClientRect().height);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(img);
    return () => ro.disconnect();
  }, []);

  const step = slideHeight ?? FALLBACK_SLIDE_HEIGHT;
  const maxIndex = Math.max(0, images.length - 1);
  const current = Math.min(index, maxIndex);
  const offset = current * step;

  const move = (dir: 'prev' | 'next') => {
    setIndex((i) =>
      dir === 'next'
        ? Math.min(Math.min(i, maxIndex) + 1, maxIndex)
        : Math.max(Math.min(i, maxIndex) - 1, 0),
    );
  };

  const onTabKeyDown = (e: KeyboardEvent<HTMLDivElement>, idx: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveTab(tabs[idx].id);
      return;
    }
    let next: number | undefined;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      next = (idx + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      next = (idx - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      next = 0;
    } else if (e.key === 'End') {
      next = tabs.length - 1;
    }
    if (next === undefined) return;
    e.preventDefault();
    const target = tabs[next];
    setActiveTab(target.id);
    tabRefs.current[target.id]?.focus();
  };

  return (
    <>
      <div className="gard-carousel">
        <div
          className="carousel-viewport"
          ref={viewportRef}
          style={slideHeight ? { height: `${slideHeight}px` } : undefined}
        >
          <button
            type="button"
            className="carousel-arrow carousel-up"
            aria-label="Image précédente"
            disabled={current === 0}
            onClick={() => move('prev')}
          >
            &#9650;
          </button>
          <div
            className="carousel-track"
            style={{ transform: `translateY(-${offset}px)` }}
          >
            {images.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={src}
                src={src}
                alt={`${imageLabel} (illustration ${i + 1})`}
              />
            ))}
          </div>
          <button
            type="button"
            className="carousel-arrow carousel-down"
            aria-label="Image suivante"
            disabled={current >= maxIndex}
            onClick={() => move('next')}
          >
            &#9660;
          </button>
        </div>
      </div>

      <div className="gard-tabs" role="tablist" aria-label="Sections du service">
        {tabs.map((t, i) => (
          <div
            key={t.id}
            id={`tabbtn-${t.id}`}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            role="tab"
            tabIndex={activeTab === t.id ? 0 : -1}
            aria-selected={activeTab === t.id}
            aria-controls={`tab-${t.id}`}
            className={`gard-tab${activeTab === t.id ? ' active' : ''}`}
            onClick={() => setActiveTab(t.id)}
            onKeyDown={(e) => onTabKeyDown(e, i)}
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
            aria-labelledby={`tabbtn-${t.id}`}
            hidden={activeTab !== t.id}
            className={`tab-panel${activeTab === t.id ? ' active' : ''}`}
            // Static first-party HTML from lib/services.ts — never user input.
            dangerouslySetInnerHTML={{ __html: content[t.id] ?? '' }}
          />
        ))}
      </div>
    </>
  );
}
