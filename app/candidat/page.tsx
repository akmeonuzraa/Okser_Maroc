import type { Metadata } from 'next';
import CaptchaField from '@/components/captcha-field';
import {
  ConnexionCard,
  OffresCard,
  ServicesNavCard,
} from '@/components/sidebar-cards';
import { bannerBackground } from '@/lib/images';

export const metadata: Metadata = {
  title: 'Espace Candidat',
  description:
    "Vous cherchez un emploi ? Déposez votre candidature auprès d'OKSER MAROC à Agadir : inscrivez-vous, envoyez votre CV et vos expériences.",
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

            {/* Inscrivez-vous */}
            <div className="form-section">
              <div className="form-section-title">Inscrivez-vous</div>
              <div className="form-section-desc">
                Inscrivez- vous pour ouvrir un compte
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label>
                    E-mail <span className="req">*</span>
                  </label>
                  <input type="email" placeholder="E-mail *" />
                </div>
                <div className="form-group">
                  <label>Confirmer</label>
                  <input type="email" placeholder={"Confirmer l'E-mail *"} />
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label>
                    Mot de passe <span className="req">*</span>
                  </label>
                  <input type="password" placeholder="Mot de passe *" />
                </div>
                <div className="form-group">
                  <label>Confirmer</label>
                  <input
                    type="password"
                    placeholder="Confirmer le mot de passe *"
                  />
                </div>
              </div>
            </div>

            {/* Identification */}
            <div className="form-section">
              <div className="form-section-title">Identification</div>
              <div className="form-row-2">
                <div className="form-group">
                  <label>
                    Nom <span className="req">*</span>
                  </label>
                  <input type="text" placeholder="Nom *" />
                </div>
                <div className="form-group">
                  <label>
                    Prénom <span className="req">*</span>
                  </label>
                  <input type="text" placeholder="prénom *" />
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label>Sexe</label>
                  <select defaultValue="">
                    <option value="">-- Sélectionner --</option>
                    <option value="M">Masculin</option>
                    <option value="F">Féminin</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>
                    Date de Naissance <span className="req">*</span>
                  </label>
                  <input type="text" placeholder="Date de Naissance *" />
                </div>
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label>Situation</label>
                  <select defaultValue="">
                    <option value="">-- Sélectionner --</option>
                    <option value="celibataire">Célibataire</option>
                    <option value="marie">Marié(e)</option>
                    <option value="divorce">Divorcé(e)</option>
                    <option value="veuf">Veuf(ve)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>
                    Ville <span className="req">*</span>
                  </label>
                  <input type="text" placeholder="ville *" />
                </div>
              </div>
              <div className="form-group">
                <label>
                  Adresse <span className="req">*</span>
                </label>
                <textarea placeholder="Adresse" />
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label>
                    Tél ou Gsm <span className="req">*</span>
                  </label>
                  <input type="tel" placeholder="Tél ou Gsm" />
                </div>
                <div className="form-group">
                  <label>Tél ou Gsm 2</label>
                  <input type="tel" placeholder="Tél ou Gsm 2" />
                </div>
              </div>
            </div>

            {/* Formations & Expériences */}
            <div className="form-section">
              <div className="form-section-title">
                Formations &amp; Expériences
              </div>
              <div className="form-group">
                <label>Diplômes</label>
                <select defaultValue="">
                  <option value="">-- Sélectionner --</option>
                  <option value="aucun">Aucun diplôme</option>
                  <option value="cep">CEP</option>
                  <option value="bepc">BEP/BEP</option>
                  <option value="bac">Baccalauréat</option>
                  <option value="bac2">Bac +2</option>
                  <option value="bac3">Bac +3</option>
                  <option value="bac5">Bac +5 et plus</option>
                </select>
              </div>
              <div className="form-group">
                <label>
                  Expériences <span className="req">*</span>
                </label>
                <textarea placeholder="Vos Expériences *" />
              </div>
            </div>

            {/* Compétences */}
            <div className="form-section">
              <div className="form-section-title">Compétences</div>
              <div className="form-group">
                <label>
                  Compétences Spécifiques <span className="req">*</span>
                </label>
                <textarea placeholder="Compétences Spécifiques*" />
              </div>
            </div>

            {/* CV */}
            <div className="form-section">
              <div className="form-section-title">Envoyez votre CV</div>
              <div className="form-group">
                <label>CV + Photo</label>
                <input type="file" />
                <small style={{ color: '#999', fontSize: '11px' }}>
                  Parcourir… / Aucun fichier sélectionné
                </small>
              </div>
            </div>

            <div className="form-section">
              <CaptchaField />
              <div className="form-group">
                <label>
                  Vous êtes un être Humain <span className="req">*</span>
                </label>
                <input type="text" placeholder="Vous êtes un être Humain *" />
              </div>
            </div>

            <button
              className="btn-rouge"
              style={{ marginBottom: '30px' }}
              type="button"
            >
              Envoyer la candidature
            </button>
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
