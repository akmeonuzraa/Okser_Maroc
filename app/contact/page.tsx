import type { Metadata } from 'next';
import CaptchaField from '@/components/captcha-field';
import { bannerBackground } from '@/lib/images';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    "Contactez OKSER MAROC : 5, Imm LAHRACH, Bd Mohamed VI, Aït Melloul, Agadir. Tél (+212)528-837555 — lundi au samedi de 8h00 à 12h30 et de 14h30 à 18h00.",
};

export default async function ContactPage() {
  const bannerUrl = await bannerBackground('contact');

  return (
    <main>
      <div
        className="page-banner banner-contact"
        style={bannerUrl ? { backgroundImage: `url("${bannerUrl}")` } : undefined}
      >
        <div>
          <h1>Contact</h1>
          <div className="subtitle">
            Notre Agence est ouverte du lundi au Samedi de 8h00 12h30 et de
            14h30 à18h00
          </div>
        </div>
      </div>

      <div className="container">
        <div className="contact-layout">
          <div className="contact-main">
            <h2 className="form-title-main">Contact</h2>
            <div className="contact-company">OKSER MAROC</div>

            <div className="contact-info-row">
              <div className="contact-info-line">
                <span className="ci-icon">📍</span>
                <div className="ci-text">
                  <strong>Adresse :</strong> 5, Imm LAHRACH, Bd Mohamed VI, AIT
                  MELLOUL, Agadir, Maroc
                </div>
              </div>
              <div>
                <div className="contact-info-line">
                  <span className="ci-icon">☎</span>
                  <div className="ci-text">
                    <strong>Tél / Fax :</strong> (+212)528-837555
                  </div>
                </div>
                <div className="contact-info-line">
                  <span className="ci-icon">📱</span>
                  <div className="ci-text">
                    <strong>Gsm :</strong> (+212)662-086277
                  </div>
                </div>
              </div>
            </div>
            <div className="contact-info-line">
              <span className="ci-icon">✉</span>
              <div className="ci-text">
                <strong>Email :</strong> abdelkabir.amoura@okser-maroc.com
              </div>
            </div>

            <iframe
              className="map-frame"
              title="Plan d'accès"
              loading="lazy"
              src="https://www.google.com/maps?q=Imm+Lahrach,+Bd+Mohamed+VI,+Ait+Melloul,+Agadir&output=embed"
            />
          </div>

          <div className="contact-side">
            <div className="contact-right-block">
              <h3>Laissez nous un message</h3>
              <div className="phone">
                <span className="ci-icon">☎</span> (+212)528-837555
              </div>
            </div>
            <div className="contact-or">
              <span>OU</span>
            </div>
            <div className="contact-form-block">
              <div className="form-group">
                <input type="text" placeholder="Nom / Raison Sociale *" />
              </div>
              <div className="form-group">
                <input type="email" placeholder="Address E-mail *" />
              </div>
              <div className="form-group">
                <input type="text" placeholder="Ville *" />
              </div>
              <div className="form-group">
                <input type="tel" placeholder="Tél *" />
              </div>
              <div className="form-group">
                <textarea placeholder="Votre Message *" />
              </div>
              <CaptchaField />
              <div className="contact-human-row">
                <input type="text" placeholder="êtes-vous un être humain ? *" />
                <button className="btn-rouge" type="button">
                  Envoyer
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
