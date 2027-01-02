import Link from 'next/link';
import { getOffers } from '@/lib/offers';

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

/** "Nos Services" sidebar card (was: buildServicesNavCard) */
export function ServicesNavCard() {
  return (
    <div className="sidebar-card">
      <div className="sidebar-card-header">Nos Services</div>
      <ul className="services-nav">
        <li>
          <Link href="/gard/gardiennage">
            Gardiennage et Surveillance{' '}
            <span className="chevron">&rsaquo;</span>
          </Link>
        </li>
        <li>
          <Link href="/gard/recrutement">
            Recrutement et mise à disposition du personnel{' '}
            <span className="chevron">&rsaquo;</span>
          </Link>
        </li>
        <li>
          <Link href="/gard/externalisation">
            Externalisation des taches et services{' '}
            <span className="chevron">&rsaquo;</span>
          </Link>
        </li>
      </ul>
    </div>
  );
}

/** Company contact sidebar card (was: buildOkserCard) */
export function OkserCard() {
  return (
    <div className="sidebar-card">
      <div className="sidebar-card-header">OKSER Maroc</div>
      <div className="sidebar-card-body okser-card-body">
        <div className="okser-name">OKSER MAROC</div>
        <div className="info-line">
          <span className="ico">{ICO.home}</span>
          <span>
            5, Imm LAHRACH, Bd Mohamed VI, AIT MELLOUL, Agadir, Maroc
          </span>
        </div>
        <div className="info-line">
          <span className="ico">{ICO.phone}</span>
          <span>(+212)528-837555</span>
        </div>
        <div className="info-line">
          <span className="ico">{ICO.phone}</span>
          <span>(+212)662-086277</span>
        </div>
        <div className="info-line">
          <span className="ico">{ICO.mail}</span>
          <span>abdelkabir.amoura@okser-maroc.com</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Decorative candidate login card (was: buildConnexionCard).
 * NOTE: purely visual for now — replaced by Supabase Auth in step 2/3.
 */
export function ConnexionCard() {
  return (
    <div className="sidebar-card">
      <div className="sidebar-card-header">Connexion Candidat</div>
      <div className="sidebar-card-body connexion-body">
        <p className="desc">
          Accedez à votre compte, actualiser votre profil ou votre CV
        </p>
        <label htmlFor="sidebar-login-email">Email</label>
        <input id="sidebar-login-email" type="email" />
        <label htmlFor="sidebar-login-password">Mot de passe</label>
        <input id="sidebar-login-password" type="password" />
        <button className="btn-rouge">Connexion</button>
        <div className="connexion-links">
          <span>Mot de passe Oublie?</span>
          <Link href="/candidat">creer un compte</Link>
        </div>
        <button className="share-btn">Partager</button>
      </div>
    </div>
  );
}

/** Latest job offers sidebar card (was: buildOffresCard) */
export async function OffresCard() {
  const offers = await getOffers();
  const offer = offers[0];
  if (!offer) return null;

  return (
    <div className="sidebar-card">
      <div className="sidebar-card-header">Derniers Offres</div>
      <div className="sidebar-card-body offres-body">
        <div className="offre-item">
          <span className="date-badge">{offer.date}</span>
          <div className="offre-title">{offer.title}</div>
          <div className="offre-location">{offer.location}</div>
        </div>
      </div>
    </div>
  );
}

/** Left column: services nav + company card (was: buildLeftSidebar) */
export function LeftSidebar() {
  return (
    <div className="col-left">
      <ServicesNavCard />
      <OkserCard />
    </div>
  );
}

/** Right column with optional cards (was: buildRightSidebar) */
export function RightSidebar({
  showConnexion = true,
  showOffres = true,
  showOkser = false,
}: {
  showConnexion?: boolean;
  showOffres?: boolean;
  showOkser?: boolean;
}) {
  let html: React.ReactNode = null;
  if (showOffres) html = <OffresCard />;
  if (showConnexion) html = <>{html}<ConnexionCard /></>;
  if (showOkser) html = <>{html}<OkserCard /></>;
  if (!showConnexion && !showOffres)
    html = (
      <>
        <ServicesNavCard />
        <OkserCard />
      </>
    );
  return <div className="col-right">{html}</div>;
}
