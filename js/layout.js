// Shared layout builder for OKSER Maroc site
// Injects header, footer, and sidebar cards into pages

const ICO = {
  home: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/></svg>',
  phone: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.300.2 2.500.6 3.600.1.300 0 .700-.2 1z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M2 5h20v14H2zm2 2v.5l8 5.500 8-5.500V7zm16 3-8 5.500L4 10v7h16z"/></svg>',
};

export function buildHeader(activePage) {
  const pages = [
    { name: 'Accueil', url: 'index.html' },
    { name: 'Présentation', url: 'presentation.html' },
    { name: 'Espace Candidat', url: 'candidat.html' },
    { name: 'Espace Entreprise', url: 'entreprise.html' },
    { name: 'Contact', url: 'contact.html' },
  ];

  const navItems = pages.map(p =>
    `<a href="${p.url}" class="${p.name === activePage ? 'active' : ''}">${p.name}</a>`
  ).join('');

  return `
  <div class="topbar">
    <div class="topbar-inner">
      <span class="topbar-item"><span class="ico">${ICO.home}</span> 5, Imm LAHRACH, Bd Mohamed VI, AIT MELLOUL, Agadir, Maroc</span>
      <span class="topbar-item"><span class="ico">${ICO.phone}</span> Okser siège (+212)528-837555</span>
      <span class="topbar-item"><span class="ico">${ICO.mail}</span> abdelkabir.amoura@okser-maroc.com</span>
    </div>
  </div>
  <header class="header">
    <div class="header-inner">
      <a href="index.html" class="logo-area">
        <img src="/images/logo-okser.jpeg" alt="OKSER Logo" class="logo-img" />
      </a>
      <nav class="nav">${navItems}</nav>
    </div>
  </header>`;
}

export function buildFooter() {
  const socials = [
    ['facebook', '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M14 8V6c0-.9.2-1.500 1.600-1.500H17V1h-2.800C11 1 10 3 10 5.500V8H7.500v3.500H10V23h4V11.500h2.800L17.300 8z"/></svg>'],
    ['twitter', '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M23 4.600a9.300 9.300 0 0 1-2.700.7 4.700 4.700 0 0 0 2-2.600 9.400 9.400 0 0 1-3 1.100 4.700 4.700 0 0 0-8 4.300A13.300 13.300 0 0 1 1.700 3.200a4.700 4.700 0 0 0 1.500 6.300 4.700 4.700 0 0 1-2.100-.6c0 2.300 1.600 4.200 3.800 4.700a4.700 4.700 0 0 1-2.100.1 4.700 4.700 0 0 0 4.400 3.300A9.400 9.400 0 0 1 0 18.900 13.300 13.300 0 0 0 7.200 21c8.600 0 13.400-7.200 13.400-13.400v-.6A9.600 9.600 0 0 0 23 4.600z"/></svg>'],
    ['google+', '<svg viewBox="0 0 24 24" width="20" height="20"><text x="12" y="16.500" text-anchor="middle" font-size="13" font-weight="700" font-family="Arial, sans-serif" fill="currentColor">G+</text></svg>'],
    ['instagram', '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.500" cy="6.500" r="1" fill="currentColor" stroke="none"/></svg>'],
    ['pinterest', '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 0a12 12 0 0 0-4.400 23.200c-.1-.9-.2-2.400 0-3.400l1.400-6s-.4-.7-.4-1.800c0-1.700 1-2.900 2.200-2.900 1 0 1.500.8 1.500 1.700 0 1-.7 2.600-1 4-.3 1.200.6 2.200 1.800 2.200 2.100 0 3.800-2.200 3.800-5.500 0-2.900-2.100-4.900-5-4.900-3.400 0-5.400 2.600-5.400 5.200 0 1 .4 2.100.9 2.700.1.100.1.200.1.300l-.3 1.400c0 .2-.2.300-.4.200-1.500-.7-2.400-2.900-2.400-4.600 0-3.800 2.700-7.300 7.900-7.300 4.200 0 7.400 3 7.400 6.900 0 4.100-2.600 7.500-6.200 7.500-1.200 0-2.400-.6-2.800-1.400l-.7 2.800c-.3 1-1 2.400-1.500 3.100A12 12 0 1 0 12 0z"/></svg>'],
    ['skype', '<svg viewBox="0 0 24 24" width="20" height="20"><text x="12" y="17" text-anchor="middle" font-size="15" font-weight="700" font-family="Arial, sans-serif" fill="currentColor">S</text></svg>'],
  ];
  const socialHtml = socials.map(([n, svg]) =>
    `<a href="#" aria-label="${n}">${svg}</a>`
  ).join('');

  return `
  <footer class="footer">
    <div class="footer-social">
      ${socialHtml}
    </div>
    <div class="footer-copyright">
      &copy; Copyright 2016, by <a href="#">Medo Freelance</a>
    </div>
  </footer>`;
}

export function buildServicesNavCard() {
  return `
  <div class="sidebar-card">
    <div class="sidebar-card-header">Nos Sevices</div>
    <ul class="services-nav">
      <li><a href="gard.html?id=1">Gardiennage et Surveillance <span class="chevron">&rsaquo;</span></a></li>
      <li><a href="gard.html?id=2">Recrutement et mise à disposition du personnel <span class="chevron">&rsaquo;</span></a></li>
      <li><a href="gard.html?id=3">Externalisation des taches et services <span class="chevron">&rsaquo;</span></a></li>
    </ul>
  </div>`;
}

export function buildOkserCard() {
  return `
  <div class="sidebar-card">
    <div class="sidebar-card-header">OKSER Maroc</div>
    <div class="sidebar-card-body okser-card-body">
      <div class="okser-name">OKser OKSER MAROC</div>
      <div class="info-line"><span class="ico">${ICO.home}</span><span>5, Imm LAHRACH, Bd Mohamed VI, AIT MELLOUL, Agadir, Maroc</span></div>
      <div class="info-line"><span class="ico">${ICO.phone}</span><span>(+212)528-837555</span></div>
      <div class="info-line"><span class="ico">${ICO.phone}</span><span>(+212)662-086277</span></div>
      <div class="info-line"><span class="ico">${ICO.mail}</span><span>abdelkabir.amoura@okser-maroc.com</span></div>
    </div>
  </div>`;
}

export function buildConnexionCard() {
  return `
  <div class="sidebar-card">
    <div class="sidebar-card-header">Connexion Candidat</div>
    <div class="sidebar-card-body connexion-body">
      <p class="desc">Accedez à votre compte, actualiser votre profil ou votre CV</p>
      <label>Email</label>
      <input type="email" />
      <label>Mot de passe</label>
      <input type="password" />
      <button class="btn-rouge">Connexion</button>
      <div class="connexion-links">
        <a href="#">Mot de passe Oublie?</a>
        <a href="candidat.html">creer un compte</a>
      </div>
      <button class="share-btn">Partager</button>
    </div>
  </div>`;
}
export function buildOffresCard() {
  return `
  <div class="sidebar-card">
    <div class="sidebar-card-header">Derniers Offres</div>
    <div class="sidebar-card-body offres-body">
      <div class="offre-item">
        <span class="date-badge">29/07/2019</span>
        <div class="offre-title">Relations clients / Chargé de relations clientèle Services aux Entreprises</div>
        <div class="offre-location">Agadir et région</div>
      </div>
    </div>
  </div>`;
}

export function buildLeftSidebar() {
  return `<div class="col-left">${buildServicesNavCard()}${buildOkserCard()}</div>`;
}

export function buildRightSidebar(options = {}) {
  const { showConnexion = true, showOffres = true, showOkser = false } = options;
  let html = '';
  if (showOffres) html += buildOffresCard();
  if (showConnexion) html += buildConnexionCard();
  if (showOkser) html += buildOkserCard();
  if (!showConnexion && !showOffres) html += buildServicesNavCard() + buildOkserCard();
  return `<div class="col-right">${html}</div>`;
}

export function injectLayout(activePage) {
  const headerSlot = document.getElementById('header-slot');
  const footerSlot = document.getElementById('footer-slot');
  if (headerSlot) headerSlot.innerHTML = buildHeader(activePage);
  if (footerSlot) footerSlot.innerHTML = buildFooter();
}

export function initHeroSlider() {
  const slides = document.querySelectorAll('.hero-slide');
  if (slides.length === 0) return;
  let current = 0;
  setInterval(() => {
    slides[current].classList.remove('active');
    current = (current + 1) % slides.length;
    slides[current].classList.add('active');
  }, 5000);
}

export function initTabs() {
  const tabs = document.querySelectorAll('.gard-tab');
  const panels = document.querySelectorAll('.tab-panel');
  if (tabs.length === 0) return;
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      const panel = document.getElementById('tab-' + target);
      if (panel) panel.classList.add('active');
    });
  });
}

export function initCarousel() {
  const arrows = document.querySelectorAll('.carousel-arrow');
  const track = document.querySelector('.carousel-track');
  if (!track || arrows.length === 0) return;
  const slideHeight = 290;
  let offset = 0;
  const totalSlides = track.children.length;
  arrows.forEach(arrow => {
    arrow.addEventListener('click', () => {
      const dir = arrow.dataset.dir;
      if (dir === 'next') {
        offset = Math.min(offset + slideHeight, (totalSlides - 1) * slideHeight);
      } else {
        offset = Math.max(offset - slideHeight, 0);
      }
      track.style.transform = `translateY(-${offset}px)`;
    });
  });
}

export function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}
