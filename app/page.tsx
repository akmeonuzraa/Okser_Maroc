import type { Metadata } from 'next';
import Link from 'next/link';
import Hero from '@/components/hero';
import { getOffers } from '@/lib/offers';
import { pageSeo } from '@/lib/site';

export const metadata: Metadata = {
  // The root layout's title template only applies to child segments, so the
  // home page (root segment) sets its full title explicitly.
  title: 'OKSER Maroc - Accueil',
  description:
    "OKSER MAROC à Agadir : sécurité et surveillance, recrutement et mise à disposition de personnel, externalisation des tâches et services. Découvrez nos services et nos offres d'emploi.",
  ...pageSeo('/'),
};

const services = [
  {
    img: '/images/service-gardiennage.png',
    alt: 'Gardiennage et Surveillance',
    title: 'Gardiennage et Surveillance',
    text: "La sécurité de votre patrimoine et de vos collaborateurs - quelle que soit la nature des risques auxquels vous êtes exposés - est une composante à part entière de votre stratégie d'entreprise, nos collaborateurs sont présents jour et nuit, tout au long de l'année pour assurer votre protection.",
    href: '/gard/gardiennage',
  },
  {
    img: '/images/service-recrutement.png',
    alt: 'Recrutement et mise à disposition du personnel',
    title: 'Recrutement et mise à disposition du personnel',
    text: "Une équipe de professionnels est à votre disposition pour répondre à vos besoins de recrutement et gestion de votre personnel. Notre mission est de vous accompagner dans vos besoins en flexibilité pour : 1- Ajuster les effectifs 2- Intégrer les compétences 3- Simplifier la gestion",
    href: '/gard/recrutement',
  },
  {
    img: '/images/service-externalisation.png',
    alt: 'Externalisation des taches et services',
    title: 'Externalisation des taches et services',
    text: "L'externalisation est un moyen très efficace pour améliorer le quotidien de votre entreprise et augmenter ses profits et la gamme de ses compétences",
    href: '/gard/externalisation',
  },
];

export default async function HomePage() {
  const offers = await getOffers();
  const offer = offers[0] ?? null;

  return (
    <main>
      <Hero offer={offer} />

      <div className="container">
        <h2 className="section-title">Nos Services</h2>
        <div className="services-row">
          {services.map((s) => (
            <div key={s.href} className="service-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt={s.alt} className="service-card-img" />
              <div className="service-card-body">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <Link href={s.href} className="btn-plus">
                  Plus &#9656;
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
