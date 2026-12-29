'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ICO = {
  home: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z" />
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.300.2 2.500.6 3.600.1.300 0 .700-.2 1z" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <path d="M2 5h20v14H2zm2 2v.5l8 5.500 8-5.500V7zm16 3-8 5.500L4 10v7h16z" />
    </svg>
  ),
};

const pages = [
  { name: 'Accueil', url: '/' },
  { name: 'Présentation', url: '/presentation' },
  { name: 'Espace Candidat', url: '/candidat' },
  { name: 'Espace Entreprise', url: '/entreprise' },
  { name: 'Contact', url: '/contact' },
];

export default function SiteHeader() {
  const pathname = usePathname();

  return (
    <>
      <div className="topbar">
        <div className="topbar-inner">
          <span className="topbar-item">
            <span className="ico">{ICO.home}</span> 5, Imm LAHRACH, Bd Mohamed
            VI, AIT MELLOUL, Agadir, Maroc
          </span>
          <span className="topbar-item">
            <span className="ico">{ICO.phone}</span> Okser siège
            (+212)528-837555
          </span>
          <span className="topbar-item">
            <span className="ico">{ICO.mail}</span>{' '}
            abdelkabir.amoura@okser-maroc.com
          </span>
        </div>
      </div>
      <header className="header">
        <div className="header-inner">
          <Link href="/" className="logo-area">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-okser.jpeg"
              alt="OKSER Logo"
              className="logo-img"
            />
          </Link>
          <nav className="nav">
            {pages.map((p) => (
              <Link
                key={p.url}
                href={p.url}
                className={pathname === p.url ? 'active' : ''}
              >
                {p.name}
              </Link>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}
