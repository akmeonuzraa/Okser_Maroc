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
| `/gard/[slug]` | Service details — `/gard/gardiennage`, `/gard/recrutement`, `/gard/externalisation` (legacy `/gard?id=1\|2\|3` URLs permanently redirect) |
| `/contact` | Contact details, map, enquiry form |
| `/offres` | Published job ads |
| `/offres/[id]` | Ad details + apply form |
| `/admin/login` | Admin sign-in (Supabase Auth) |
| `/admin` | Applications (accept / decline) + messages (read / handled) |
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
npm run lint        # ESLint (eslint-config-next, flat config)
npm test            # build + run every E2E suite (tests/*.ps1)
```

### Tests

All HTTP-level suites live in `tests/` and run against a freshly built
`next start` server (one restart per suite so mock-mode state is clean):

| Suite | Covers |
| --- | --- |
| `test-admin-login.ps1` | Step 2 — login, session, guards (legacy print-only) |
| `test-apply.ps1` / `test-apply2.ps1` | Step 3 — apply form validation, CV, rate limit (legacy print-only) |
| `test-step4.ps1` | 73 checks — dashboard, offers CRUD, image manager, banners |
| `test-step5.ps1` | 47 checks — access rules, 404s, honeypot, logout |
| `test-messages.ps1` | 44 checks — the three public message forms |

`npm test` runs `tests/run-tests.ps1` (PowerShell; also used by CI on
Windows). It builds first — pass `-SkipBuild` (`npm test -- -SkipBuild`) to
reuse an existing `.next`. The three `Ok()`-based suites fail the run on any
failed check; the legacy print-only suites fail it if their output contains
a failed line.

### Continuous integration

`.github/workflows/ci.yml` runs on every push to `main`/`okser` and on pull
requests: `npm ci` → `npm run lint` → `npm run typecheck` on Ubuntu, and the
full `npm test` E2E run on Windows.

## Project structure

```text
.
├── .github/workflows/ci.yml # CI: lint + typecheck (Ubuntu), E2E (Windows)
├── app/                     # App Router routes (one folder per route)
│   ├── layout.tsx           # Root layout: header, footer, global CSS,
│   │                        # metadataBase/OpenGraph, Organization JSON-LD
│   ├── page.tsx             # Accueil
│   ├── presentation/ candidat/ entreprise/ contact/
│   ├── gard/                # [id] slug pages + legacy ?id= redirect
│   ├── offres/              # Job ads (list + [id] detail, JobPosting JSON-LD)
│   └── admin/               # login, applications, offres, images
├── components/              # site-header, site-footer, sidebar-cards,
│   │                        # hero, service-viewer, captcha-field,
│   │                        # apply-form, forms/{contact,enterprise,
│   │                        # candidate}-form, admin/login-form,
│   │                        # admin/offers-admin, admin/applications-table,
│   │                        # admin/messages-table, admin/image-manager
├── lib/
│   ├── site.ts              # Canonical URL, site name, Organization JSON-LD
│   ├── offers.ts            # Job offers (Supabase + mock fallback + admin CRUD)
│   ├── services.ts          # Service pages content (tabs, copy, images, slugs)
│   ├── applications.ts      # Store/list applications, status, signed URLs
│   ├── messages.ts          # Public form messages, status, signed URLs
│   ├── images.ts            # site-images bucket + banner overrides
│   ├── files.ts             # Upload validation (size, MIME, safe names)
│   ├── rate-limit.ts        # Sliding window + Supabase RPC
│   ├── auth/                # Session, Zod login schema, server actions
│   ├── actions/             # Server actions (apply, messages, login/logout, admin)
│   ├── schemas/             # Shared Zod schemas (browser + server)
│   └── supabase/            # config / server / browser / public clients
├── supabase/migrations/     # 0001_init.sql, 0002_rate_limit.sql,
│                            # 0003_messages_followup.sql
├── tests/                   # E2E suites (test-*.ps1) + run-tests.ps1 runner
├── docs/                    # Archived analysis of the original Vite site
├── css/style.css            # Global stylesheet (ported from the Vite site)
├── public/images/           # Logos, banners and service imagery
├── eslint.config.mjs        # Flat ESLint config (eslint-config-next)
├── next.config.ts
├── tsconfig.json
└── package.json
```

## Roadmap (build order)

1. **Port the current pages with the same look** — ✅ done.
2. **Database and admin login** — ✅ done (code complete, activates when you
   add Supabase keys; runs in mock mode until then).
3. **Job ads and the application form** — ✅ done (database-backed with mock
   fallback, shared Zod validation, CV upload, rate limiting).
4. **Admin dashboard and image manager** — ✅ done (applications table with
   accept/decline, offers CRUD, image manager with banner overrides).
5. **Test access rules, then check the Vercel preview before merging.**
6. **Follow-up: wire the public forms** — ✅ done (contact, entreprise and
   candidat forms now write to the `messages` table and appear in the admin
   dashboard; not part of the original 5 steps).

## Follow-up — Public forms wired to the `messages` table

The original site’s contact / entreprise / candidat forms were inert buttons
(no backend at all). They now submit for real, reusing the exact protection
stack from the application form:

- **Three forms, one action** (`components/forms/*-form.tsx` →
  `lib/actions/messages.ts`): a hidden `kind` field selects the Zod schema
  (`contactSchema` / `enterpriseSchema` / `candidateSchema` in
  `lib/schemas/message.ts`), validated **twice** — inline in the browser and
  authoritatively in the action. An unknown kind is rejected outright.
- **Protections**: honeypot (fake success, nothing stored), Zod validation,
  optional file check (candidate “CV + Photo”, PDF/Word/JPEG/PNG/WEBP, 4 MB),
  and **3 messages per email per hour** (local sliding window + new
  `message_rate_ok` RPC — see `0003_messages_followup.sql`, which also adds
  the `candidate` kind, `address` and `file_path` columns).
- **Storage** (`lib/messages.ts`): Supabase insert with RLS anonymous insert;
  the candidate CV goes to the private `cvs` bucket (signed URL in admin).
  Mock mode keeps messages in memory like every other dataset.
- **Admin** (`/admin`, `components/admin/messages-table.tsx`): a second
  dashboard section with type badges (Contact / Entreprise / Candidature),
  readable subject labels, attachment download, and **Marquer lu / Traiter /
  Annuler** via `setMessageStatusAction` — first line `requireAdmin()`, RLS
  as the third gate.
- **Passwords are never sent**: the candidate form still renders its
  account fields (public sign-up is disabled), but those inputs carry no
  `name` attribute, so the browser submits nothing sensitive.
- `next.config.ts` sets `experimental.serverActions.bodySizeLimit` to
  `4.4 mb` — the 1 MB default would have rejected legitimate 2 MB CVs before
  our own validation ran (4.4 MB keeps multipart requests under Vercel’s
  4.5 MB cap).
- **44-check E2E suite** (`test-messages.ps1`): form rendering + action
  extraction, inline validation errors, success paths for all three kinds,
  honeypot stores nothing, email-confirm mismatch rejected, anonymous
  status change → `303 /admin/login` with no state change, authed status
  change applied, 3-per-hour rate limit, and final row counts.

Full regression after the follow-up: **44 + 73 + 47 = 164 automated checks
passing** (plus the Step 2/3 login and apply suites).

## Step 5 — Access rules, Vercel preview, merge

### Access-rule suite (47 checks, `next start` + HTTP)

| Check | Result |
| --- | --- |
| All 9 public routes without a session | `200` |
| `/admin`, `/admin/offres`, `/admin/images` without a session | `307 → /admin/login` |
| Admin pages + login page carry `noindex` | ✅ |
| Draft / closed / unknown offer detail | `404` |
| Login session cookie | `HttpOnly` ✅ |
| **Every** admin action POSTed anonymously (`saveOffer`, `deleteOffer`, `setApplicationStatus`, `uploadImage`, `deleteImage`) | `303 → /admin/login` |
| …and the rejected calls changed nothing (offer survives, status unchanged, no image created/deleted) | ✅ |
| Same action replayed with a real session | works (`200`) |
| Honeypot submission | fake success, **nothing stored** (row count unchanged) |
| 3 valid applications, 4th same email | accepted ×3, then rate-limited |
| Logout → guard re-engages | `303`, then `307` |

Combined with Step 4’s 73 checks: **120 automated checks passing** (164
after the public-forms follow-up below).

### Vercel

- `vercel.json` pins the project to the **Next.js framework**, `npm ci` and
  `npm run build` — the Vercel project had been created for the old Vite
  site on `main`, so every Next.js commit failed its preview build until
  this file existed (an earlier version also set `engines`, which the
  `vercel.json` schema rejects with `additionalProperties: false`).
- Preview builds run in **mock mode** (no env vars needed): the site, admin
  login (`admin@okser-maroc.com` / `okser-admin-dev`) and the full dashboard
  work out of the box. In-memory demo data resets on each serverless
  instance/invocation — expected until Supabase keys are added.
- Once Supabase is configured (Step 2), RLS in `0001_init.sql` becomes the
  third access gate; it cannot be exercised without a real project.

## Step 4 — Admin dashboard and image manager

Everything below sits behind `requireAdmin()` **in the page layout and again
in every Server Action** (`lib/actions/admin.ts`), with RLS as a third,
independent gate once Supabase is configured.

- **Applications dashboard** (`/admin`, `components/admin/applications-table.tsx`):
  all submissions newest-first with status badges (Nouvelle / Acceptée /
  Refusée), the offer they answer to, and **Accepter / Refuser / Annuler**
  buttons wired to `setApplicationStatusAction`. CVs come from the *private*
  bucket through **short-lived signed URLs** (15 min) — in mock mode the row
  shows the file name instead, since nothing was stored.
- **Offers CRUD** (`/admin/offres`, `components/admin/offers-admin.tsx`):
  create/edit form (shared `offerSchema` validated in the browser *and* in
  the action), delete with confirmation, status badges and counts for all
  three statuses. Public visibility: only `open` offers appear on `/offres`;
  a draft or closed offer returns `404` on `/offres/[id]`. The public date
  badge is stamped on first publication and stays stable across edits.
- **Image manager** (`/admin/images`, `components/admin/image-manager.tsx`):
  uploads to the public `site-images` bucket (JPEG/PNG/WEBP/GIF/SVG, 4 MB —
  under Vercel’s 4.5 MB request-body cap). Sending a file with an existing
  name **replaces** it (storage upsert / mock overwrite). A file named
  `banner-contact.svg`, `banner-presentation.svg`, `banner-candidat.svg`,
  `banner-entreprise.svg` or `banner-gard.svg` **replaces the background of
  the matching public page banner** — the tile gets a blue badge naming the
  page it controls, and uploads/deletes revalidate the site so the change is
  visible immediately. Mock mode keeps images in memory as data URLs so the
  whole flow is exercisable in a preview without keys.
- **Demo data**: mock mode seeds 3 applications (new/accepted/declined) and
  3 offers (open/draft/closed) so every state is visible on first login.

### Step 4 test matrix (73 checks, `next start` + HTTP)

| Check | Result |
| --- | --- |
| Public pages + apply form regression | ✅ 200 |
| Draft / closed / unknown offer detail | `404` |
| Anonymous GET on the 3 admin pages | `307 → /admin/login` |
| Login → dashboard, nav, stats, seeded rows | ✅ |
| Offers: create → visible on `/offres` | ✅ |
| Offers: edit → draft → hidden from `/offres`, detail `404` | ✅ |
| Offers: delete → gone from admin list and `/offres` | ✅ |
| Applications: accept row 1, decline row 2, row 3 untouched | ✅ |
| Images: upload `banner-contact.svg` → badge + `/contact` background overridden | ✅ |
| Images: other page banners untouched | ✅ |
| Images: delete → grid empty, `/contact` reverts to CSS background | ✅ |
| Anonymous POST of an admin action | `303 → /admin/login`, nothing created |
| Logout → guard re-engages | `303`, then `307` |

## Step 3 — Job ads and application form

- **Offers** (`lib/offers.ts`): `getOffers()` / `getOffer()` read
  `job_offers` when Supabase is configured and fall back to the mock list
  otherwise. `/offres`, `/offres/[id]`, the home hero and the “Derniers
  Offres” card all render from the same source.
- **Apply form** (`components/apply-form.tsx` on `/offres/[id]`): the same
  Zod schema (`lib/schemas/application.ts`) runs **in the browser** for
  instant inline errors and **again in the server action** — the client is
  never trusted. Unknown offer ids return `404`.
- **Uploads** (`lib/files.ts`, `lib/applications.ts`): CV required
  (PDF/Word, 4 MB — under Vercel’s request-body cap), photo optional
  (JPEG/PNG/WEBP, 2 MB). With Supabase,
  files go to the **private `cvs` bucket** (never publicly readable) and the
  row is inserted with RLS allowing anonymous submissions.
- **Abuse protection** (`lib/rate-limit.ts`): honeypot field (bots get a
  fake success), plus **3 submissions per email per hour** — local sliding
  window always on, database-backed (`application_rate_ok`) when Supabase
  is configured.

### Application form test matrix

| Check | Result |
| --- | --- |
| `/offres` list + `/offres/[id]` detail (title, date, sidebars, form) | ✅ |
| Unknown offer id | `404` |
| Empty required field | inline error, no submission |
| Missing CV | inline error, no submission |
| Valid submission ×3 | success message |
| 4th submission, same email, same hour | rate-limited |
| Different email after the limit | allowed (limit is per email) |
| Honeypot field filled by a bot | fake success, nothing stored |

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
5. Also run `supabase/migrations/0002_rate_limit.sql` (application rate
   limit + anonymous CV uploads).
6. Copy **Project Settings → API** values into `.env.local`
   (see `.env.example`):

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...      # server only, never NEXT_PUBLIC_
   ```
7. `npm run build` (Next.js inlines `NEXT_PUBLIC_*` at build time).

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
