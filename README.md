# OKSER Maroc

A French-language website for **OKSER Maroc**, presenting the company’s services and giving candidates and businesses a place to learn more and get in touch.

The site is a **Next.js (App Router) + TypeScript** application, originally ported from a static Vite site with an identical look. It is designed to be hosted on **Vercel**, with **Supabase** providing PostgreSQL, authentication and file storage.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Accueil — hero slider, services, job offer |
| `/presentation` | Company presentation |
| `/candidat` | Espace Candidat — application form |
| `/entreprise` | Espace Entreprise — enquiry form |
| `/gard?id=1\|2\|3` | Service details (gardiennage, recrutement, externalisation) |
| `/contact` | Contact details, map, enquiry form |
| `/offres` | Published job ads |
| `/offres/[id]` | Ad details + apply form |
| `/admin/login` | Admin sign-in (Supabase Auth) |
| `/admin` | Applications: accept / decline |
| `/admin/offres` | Create, edit, delete ads |
| `/admin/images` | Add, replace, delete pictures |

## Getting started

### Requirements

- Node.js 20+ (Node 24 recommended)
- npm

### Install and run locally

```bash
npm install
npm run dev
```

Vite is gone — `npm run dev` starts the Next.js dev server and prints the local URL.

### Other scripts

```bash
npm run build       # production build
npm run start       # serve the production build
npm run typecheck   # tsc --noEmit
```

## Project structure

```text
.
├── app/                     # App Router routes (one folder per route)
│   ├── layout.tsx           # Root layout: header, footer, global CSS
│   ├── page.tsx             # Accueil
│   ├── presentation/ candidat/ entreprise/ gard/ contact/
│   ├── offres/              # Job ads (list + [id] detail)
│   └── admin/               # login, applications, offres, images
├── components/              # site-header, site-footer, sidebar-cards,
│                            # hero, service-viewer, captcha-field
├── lib/                     # Data layer (mock today, Supabase next)
│   ├── offers.ts            # Job offers (getOffers / getOffer)
│   └── services.ts          # Service pages content (tabs, copy, images)
├── css/style.css            # Global stylesheet (ported from the Vite site)
├── public/images/           # Logos, banners and service imagery
├── next.config.ts
├── tsconfig.json
└── package.json
```

## Roadmap (build order)

1. **Port the current pages with the same look** — done.
2. **Database and admin login** — Supabase project, schema, Supabase Auth
   (single admin account, public sign-up disabled).
3. **Job ads and the application form** — offers from the database, Zod
   validation checked on the server, CV upload to a private storage bucket.
4. **Admin dashboard and image manager** — accept/decline applications,
   CRUD for offers, image manager (public bucket).
5. **Test access rules, then check the Vercel preview before merging.**

## Environment variables

Nothing is required to run the site today (mock data layer). The Supabase
step will add a `.env.local` with at least:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

`.env*` files are gitignored; only `.env.example` may be committed.

## Company contact

**OKSER Maroc**
5, Imm LAHRACH, Bd Mohamed VI, Aït Melloul, Agadir, Maroc
+212 528-837555 · +212 662-086277
abdelkabir.amoura@okser-maroc.com
