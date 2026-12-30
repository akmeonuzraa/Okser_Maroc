import type { Metadata } from 'next';
import CaptchaField from '@/components/captcha-field';
import { OkserCard, ServicesNavCard } from '@/components/sidebar-cards';
import { bannerBackground } from '@/lib/images';

export const metadata: Metadata = {
  title: 'Espace Entreprise',
  description:
    "Vous êtes une entreprise, une collectivité ou un organisme public ? Demandez votre devis auprès d'OKSER MAROC : gardiennage, recrutement, externalisation.",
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

            <div className="form-section">
              <div className="form-group">
                <label>Sujet</label>
                <select defaultValue="">
                  <option value=""></option>
                  <option value="gardiennage">
                    Gardiennage et Surveillance
                  </option>
                  <option value="recrutement">
                    Recrutement et mise à disposition
                  </option>
                  <option value="externalisation">
                    Externalisation des taches et services
                  </option>
                  <option value="autre">Autre</option>
                </select>
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label>
                    Nom &amp; Prénom <span className="req">*</span>
                  </label>
                  <input type="text" placeholder="Nom prénom *" />
                </div>
                <div className="form-group">
                  <label>
                    Société <span className="req">*</span>
                  </label>
                  <input type="text" placeholder="Société *" />
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label>
                    E-mail <span className="req">*</span>
                  </label>
                  <input type="email" placeholder="E-mail *" />
                </div>
                <div className="form-group">
                  <label>
                    Tél <span className="req">*</span>
                  </label>
                  <input type="tel" placeholder="Tél *" />
                </div>
              </div>
              <div className="form-group">
                <label>
                  Adresse <span className="req">*</span>
                </label>
                <textarea placeholder="Adresse *" />
              </div>
              <div className="form-group">
                <label>
                  Message <span className="req">*</span>
                </label>
                <textarea placeholder="Message *" style={{ minHeight: '120px' }} />
              </div>

              {/* Captcha */}
              <CaptchaField />
              <div className="form-group">
                <label>
                  Vous êtes un être Humain <span className="req">*</span>
                </label>
                <input type="text" placeholder="Recopiez le code" />
              </div>

              <button className="btn-rouge" type="button">
                Envoyer
              </button>
            </div>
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
