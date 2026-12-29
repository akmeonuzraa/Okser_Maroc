-- ============================================================================
-- OKSER Maroc — initial schema (Step 2: database + admin login)
--
-- How to apply:
--   1. Create a project at https://supabase.com
--   2. SQL Editor → New query → paste this whole file → Run
--   3. Authentication → Users → "Add user" → create the admin
--      (email + password, "Auto Confirm User" ON — public sign-up is OFF)
--   4. Still in the SQL Editor:   select public.make_admin('admin@okser-maroc.com');
--   5. Copy Project Settings → API values into .env.local (see .env.example)
--
-- Idempotent: safe to re-run (all statements use IF NOT EXISTS / OR REPLACE).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PROFILES — one row per auth.users account, carries the role
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  role       text not null default 'candidate'
             check (role in ('admin', 'candidate')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- SECURITY DEFINER so the table owner bypasses RLS inside the function
-- (avoids policy → function → policy recursion on public.profiles).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "profiles_select_admins" on public.profiles;
create policy "profiles_select_admins"
  on public.profiles for select
  to authenticated
  using (public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Creates the profile automatically when a user row appears in auth.users.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, coalesce(new.email, ''), 'candidate')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Promote the manually-created admin account to role = 'admin'.
--   select public.make_admin('admin@okser-maroc.com');
create or replace function public.make_admin(target_email text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles
     set role = 'admin'
   where lower(email) = lower(target_email);
$$;

-- ----------------------------------------------------------------------------
-- JOB_OFFERS — the /offres list, managed from /admin/offres
-- ----------------------------------------------------------------------------
create table if not exists public.job_offers (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  location    text not null default 'Agadir et région',
  description text not null default '',
  status      text not null default 'draft'
              check (status in ('draft', 'open', 'closed')),
  published_at timestamptz,
  expires_at   timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists job_offers_status_idx
  on public.job_offers (status, published_at desc);

alter table public.job_offers enable row level security;

-- Public sees published ads; admins see everything.
drop policy if exists "job_offers_public_read" on public.job_offers;
create policy "job_offers_public_read"
  on public.job_offers for select
  to anon, authenticated
  using (status = 'open' or public.is_admin());

drop policy if exists "job_offers_admin_write" on public.job_offers;
create policy "job_offers_admin_write"
  on public.job_offers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- APPLICATIONS — candidate applications (per offer or spontaneous)
-- ----------------------------------------------------------------------------
create table if not exists public.applications (
  id         uuid primary key default gen_random_uuid(),
  offer_id   uuid references public.job_offers (id) on delete set null,
  full_name  text not null,
  email      text not null,
  phone      text not null default '',
  city       text not null default '',
  message    text not null default '',
  -- Storage paths (not public URLs) inside the private `cvs` bucket
  cv_path      text,
  photo_path   text,
  status     text not null default 'new'
             check (status in ('new', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

create index if not exists applications_offer_idx on public.applications (offer_id);
create index if not exists applications_status_idx on public.applications (status, created_at desc);

alter table public.applications enable row level security;

-- Anyone may submit an application (spam is handled by rate limiting at the
-- application layer, not by RLS).
drop policy if exists "applications_insert" on public.applications;
create policy "applications_insert"
  on public.applications for insert
  to anon, authenticated
  with check (true);

drop policy if exists "applications_select_admin" on public.applications;
create policy "applications_select_admin"
  on public.applications for select
  to authenticated
  using (public.is_admin());

drop policy if exists "applications_update_admin" on public.applications;
create policy "applications_update_admin"
  on public.applications for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "applications_delete_admin" on public.applications;
create policy "applications_delete_admin"
  on public.applications for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- MESSAGES — enquiries from the contact and enterprise forms
-- ----------------------------------------------------------------------------
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null default 'contact'
             check (kind in ('contact', 'enterprise')),
  name       text not null,
  company    text not null default '',
  email      text not null,
  phone      text not null default '',
  city       text not null default '',
  subject    text not null default '',
  body       text not null default '',
  status     text not null default 'new'
             check (status in ('new', 'read', 'handled')),
  created_at timestamptz not null default now()
);

create index if not exists messages_status_idx on public.messages (status, created_at desc);

alter table public.messages enable row level security;

drop policy if exists "messages_insert" on public.messages;
create policy "messages_insert"
  on public.messages for insert
  to anon, authenticated
  with check (true);

drop policy if exists "messages_select_admin" on public.messages;
create policy "messages_select_admin"
  on public.messages for select
  to authenticated
  using (public.is_admin());

drop policy if exists "messages_update_admin" on public.messages;
create policy "messages_update_admin"
  on public.messages for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- STORAGE — public bucket for site images, private bucket for CVs
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('site-images', 'site-images', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('cvs', 'cvs', false)
on conflict (id) do nothing;

-- site-images: world-readable, admin-writable
drop policy if exists "site_images_public_read" on storage.objects;
create policy "site_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'site-images');

drop policy if exists "site_images_admin_write" on storage.objects;
create policy "site_images_admin_write"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'site-images' and public.is_admin())
  with check (bucket_id = 'site-images' and public.is_admin());

-- cvs: private — no public read, candidates may upload, only admins read
drop policy if exists "cvs_insert" on storage.objects;
create policy "cvs_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'cvs');

drop policy if exists "cvs_admin_read" on storage.objects;
create policy "cvs_admin_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'cvs' and public.is_admin());

drop policy if exists "cvs_admin_delete" on storage.objects;
create policy "cvs_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'cvs' and public.is_admin());

-- ----------------------------------------------------------------------------
-- done
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
