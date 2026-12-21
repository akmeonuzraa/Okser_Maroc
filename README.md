# OKSER Maroc

A French-language website for **OKSER Maroc**, presenting the company’s services and giving candidates and businesses a place to learn more and get in touch. The site is built as a lightweight, multi-page frontend with Vite.

## Explore the site

- **Accueil** (`index.html`) — overview of the company, featured services and job opportunities.
- **Présentation** (`presentation.html`) — company introduction.
- **Espace Candidat** (`candidat.html`) — candidate information and resources.
- **Espace Entreprise** (`entreprise.html`) — services and information for businesses.
- **Services** (`gard.html`) — detailed service pages. Select a service with the `id` query parameter:
  - `gard.html?id=1` — Gardiennage et surveillance
  - `gard.html?id=2` — Recrutement et mise à disposition du personnel
  - `gard.html?id=3` — Externalisation des tâches et services
- **Contact** (`contact.html`) — contact information and enquiry page.

## Getting started

### Requirements

- Node.js (compatible with the Vite version in `package.json`)
- npm

### Install and run locally

```bash
npm install
npm run dev
```

Vite prints the local development URL in the terminal. Open it in a browser to explore the site.

### Production build

```bash
npm run build
```

The generated production site is written to `dist/`.

### Preview the production build

```bash
npm run preview
```

## Project structure

```text
.
├── index.html             # Home page
├── presentation.html      # Company presentation
├── candidat.html          # Candidate area
├── entreprise.html        # Business area
├── gard.html              # Service details (selected by query parameter)
├── contact.html           # Contact page
├── css/
│   └── style.css          # Shared site styles
├── js/
│   ├── layout.js          # Shared header, footer and reusable sections
│   └── pages/              # Page-specific rendering and behavior
├── public/
│   └── images/            # Logos, banners and service imagery
├── vite.config.js         # Vite multi-page build configuration
└── package.json
```

## Making changes

Each page is a Vite entry point. Shared visual styles live in `css/style.css`, while reusable layout elements are assembled in `js/layout.js`. Page-specific scripts are in `js/pages/`. Images and other static assets belong in `public/` and can be referenced from the site root, for example `/images/logo-okser.jpeg`.

When adding a new HTML page, add it to the `input` map in `vite.config.js` so it is included in production builds.

## Company contact

**OKSER Maroc**  
5, Imm LAHRACH, Bd Mohamed VI, Aït Melloul, Agadir, Maroc  
+212 528-837555 · +212 662-086277  
abdelkabir.amoura@okser-maroc.com
