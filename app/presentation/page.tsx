import type { Metadata } from 'next';
import Link from 'next/link';
import { LeftSidebar, RightSidebar } from '@/components/sidebar-cards';
import { bannerBackground } from '@/lib/images';
import { pageSeo } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Présentation',
  description:
    "OKSER MAROC est une société de services et de sécurité fondée à Agadir en 2014 par Abdelkabir AMOURA, agréée par le ministère de l'Intérieur.",
  ...pageSeo('/presentation'),
};

export default async function PresentationPage() {
  // Optional override: an uploaded `banner-presentation.*` replaces the
  // CSS background (image manager, step 4).
  const bannerUrl = await bannerBackground('presentation');

  return (
    <main>
      <div
        className="page-banner banner-presentation"
        style={bannerUrl ? { backgroundImage: `url("${bannerUrl}")` } : undefined}
      >
        <div>
          <h1>PRÉSENTATION OKSER MAROC</h1>
        </div>
      </div>

      <div className="container">
        <div className="layout-3col">
          <LeftSidebar />

          <div className="col-center">
            <h2 className="presentation-title">PRÉSENTATION OKSER MAROC</h2>
            <div className="presentation-content">
              <p>
                OKSER MAROC est une société de services et de sécurité fondée à
                Agadir en 2014 par Monsieur Abdelkabir AMOURA, fort de son
                expérience dans l&apos;industrie des services liés aux
                ressources humaines, apporte ses compétences et sa grande
                connaissance des stratégies d&apos;expansion commerciale et
                d&apos;apport de valeur sur le marché à travers tout le Royaume
                du Maroc.
              </p>
              <p>
                Agréé par le ministère de l&apos;intérieur, OKSER MAROC offre
                des services de surveillance et gardiennage des locaux, de
                protection physique des personnes et de transport des fonds
                sécurisé. OKSER MAROC vous offre aussi ses meilleures
                compétences pour vos besoins de Mise à Disposition de Personnel
                Saisonnier, de Recrutement, de Nettoyage et de Jardinage.
              </p>
              <p>
                Le Label OKSER, c&apos;est non seulement une prestation de
                qualité en matière de services fournis, mais également une
                économie de temps et une plus grande flexibilité dans le
                management des effectifs professionnels. La réputation
                professionnelle d&apos;OKSER dépend entièrement de notre
                capacité à intégrer nos valeurs essentielles à notre travail :
              </p>
              <div className="presentation-quote">
                « Respect, responsabilité, honnêteté et intégrité »
              </div>
              <p>
                OKSER, met à votre disposition une équipe spécialisée pour
                répondre à vos besoins, quelle que soit la taille de votre
                entreprise ou le secteur d&apos;activité dans lequel vous
                évoluez.
              </p>
              <div className="presentation-block">
                <div className="okser-name-block">OKSER MAROC</div>
                <div className="okser-slogan-block">
                  Votre Confiance est en lieu sur
                </div>
                <Link href="/candidat" className="btn-rouge">
                  Formulaire
                </Link>
              </div>
            </div>
          </div>

          <RightSidebar />
        </div>
      </div>
    </main>
  );
}
