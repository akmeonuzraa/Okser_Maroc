import type { Metadata } from 'next';
import EnterpriseForm from '@/components/forms/enterprise-form';
import { OkserCard, ServicesNavCard } from '@/components/sidebar-cards';
import { bannerBackground } from '@/lib/images';
import { pageSeo } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Espace Entreprise',
  description:
    "Vous êtes une entreprise, une collectivité ou un organisme public ? Demandez votre devis auprès d'OKSER MAROC : gardiennage, recrutement, externalisation.",
  ...pageSeo('/entreprise'),
};

export default async function EntreprisePage() {
  const bannerUrl = await bannerBackground('entreprise');

  return (
    <main>
      <div
        className="page-banner banner-entreprise"
        style={bannerUrl ? { backgroundImage: `url("${bannerUrl}")` } : undefined}
      >
        <div>
          <h1>Espace Entreprise</h1>
          <div className="subtitle">
            Vous êtes une <b>Entreprise</b>, une <b>collectivité</b> , un{' '}
            <b>organisme publique</b> ...?
          </div>
        </div>
      </div>

      <div className="container">
        <div className="layout-3col">
          <div className="col-center">
            <h2 className="form-title-main">Formulaire Entreprise</h2>

            <EnterpriseForm />
          </div>

          <div className="col-right">
            <ServicesNavCard />
            <OkserCard />
          </div>
        </div>
      </div>
    </main>
  );
}
