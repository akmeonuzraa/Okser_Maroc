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

1. **Port the current pages with the same look** — ✅ done.
2. **Database and admin login** — ✅ done (code complete, activates when you
   add Supabase keys; runs in mock mode until then).
3. **Job ads and the application form** — offers from the database, Zod
   validation checked on the server, CV upload to a private storage bucket.
4. **Admin dashboard and image manager** — accept/decline applications,
   CRUD for offers, image manager (public bucket).
5. **Test access rules, then check the Vercel preview before merging.**

## Step 2 — Supabase setup (when you are ready)

The site runs **today without any keys** (mock mode). To switch to the real
database, auth and storage:

1. Create a project at <https://supabase.com>.
2. **SQL Editor → New query** → paste the whole of
   `supabase/migrations/0001_init.sql` → **Run**.
   It creates `profiles`, `job_offers`, `applications`, `messages`, the two
   storage buckets (`site-images` public, `cvs` private) and all Row Level
   Security policies.
3. **Authentication → Users → Add user** → create the admin account
   (email + password, *Auto Confirm User* ON — public sign-up is disabled).
4. In the SQL Editor run:
   ```sql
   select public.make_admin('admin@okser-maroc.com');
   ```
5. Copy `supabase/migrations` … no: copy **Project Settings → API** values
   into `.env.local` (see `.env.example`):

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...      # server only, never NEXT_PUBLIC_
   ```
6. `npm run build` (Next.js inlines `NEXT_PUBLIC_*` at build time).

### Mock mode (default, no keys)

- Admin login: `admin@okser-maroc.com` / `okser-admin-dev`
- Override with `MOCK_ADMIN_EMAIL` / `MOCK_ADMIN_PASSWORD` in `.env.local`.
- The admin bar shows a **“mode démo”** badge whenever mock mode is active.
- Mock sessions are stateless cookies for preview only — Supabase Auth
  (signed, httpOnly, server-verified) replaces them as soon as keys exist.

### Access rules already in place

| Check | Result |
| --- | --- |
| `/admin`, `/admin/offres`, `/admin/images` without session | `307 → /admin/login` |
| `/admin/login` reachable (and bounces to `/admin` when signed in) | ✅ |
| Login with correct password (server action + Zod) | `303 → /admin` + cookie |
| Login with wrong password | error shown, **no** session issued |
| Logout | `303 → /admin/login`, cookie cleared |
| Public pages | unaffected |

## Environment variables

`.env.example` lists every variable. Nothing is required to run the site —
it starts in mock mode. See “Step 2 — Supabase setup” above for the real
values. `.env*` files are gitignored; only `.env.example` may be committed.

## Company contact

**OKSER Maroc**
5, Imm LAHRACH, Bd Mohamed VI, Aït Melloul, Agadir, Maroc
+212 528-837555 · +212 662-086277
abdelkabir.amoura@okser-maroc.com
