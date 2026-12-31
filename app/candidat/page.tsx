import type { Metadata } from 'next';
import CandidateForm from '@/components/forms/candidate-form';
import {
  ConnexionCard,
  OffresCard,
  ServicesNavCard,
} from '@/components/sidebar-cards';
import { bannerBackground } from '@/lib/images';
import { pageSeo } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Espace Candidat',
  description:
    "Vous cherchez un emploi ? Déposez votre candidature auprès d'OKSER MAROC à Agadir : inscrivez-vous, envoyez votre CV et vos expériences.",
  ...pageSeo('/candidat'),
};

export default async function CandidatPage() {
  const bannerUrl = await bannerBackground('candidat');

  return (
    <main>
      <div
        className="page-banner banner-candidat"
        style={bannerUrl ? { backgroundImage: `url("${bannerUrl}")` } : undefined}
      >
        <div>
          <h1>Espace Candidat</h1>
          <div className="subtitle">
            Vous Cherchez un emploi envoyer vos CV
          </div>
        </div>
      </div>

      <div className="container">
        <div className="layout-3col">
          <div className="col-center">
            <h2 className="form-title-main">Formulaire de Candidat</h2>
            <p className="form-intro">
              Remplissez soigneusement ce formulaire pour déposer votre
              candidature
            </p>

            <CandidateForm />
          </div>

          <div className="col-right">
            <ConnexionCard />
            <ServicesNavCard />
            <OffresCard />
          </div>
        </div>
      </div>
    </main>
  );
}
