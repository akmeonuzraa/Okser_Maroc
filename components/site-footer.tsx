import Link from 'next/link';

/**
 * Site footer.
 *
 * The original site rendered six social icons that all pointed at `href="#"`
 * (no real profiles ever existed — checked in the Vite history too). They are
 * removed rather than kept as dead links; when real URLs exist, add them back
 * as `<a href="…" aria-label="…">` inside a `.footer-social` row.
 */
export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-copyright">
        &copy; Copyright 2026, by <Link href="/">OKSER Maroc</Link>
      </div>
    </footer>
  );
}
