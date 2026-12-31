-- ============================================================================
-- OKSER Maroc — Follow-up: public contact / enterprise / candidate forms
--
-- How to apply: SQL Editor → paste → Run (idempotent, safe to re-run).
--
-- The three public forms (contact, entreprise, candidat) now write to the
-- `messages` table created in 0001_init.sql. This migration adds:
--   1. a third message kind ('candidate') for the spontaneous-application form
--   2. `address` (enterprise + candidate forms have an address field)
--   3. `file_path` for the optional CV attached to the candidate form
--   4. `message_rate_ok` — the same authoritative rate limit as applications,
--      but counting messages (so the RPC cannot be used to probe applications)
-- ============================================================================

-- 1. New kind ----------------------------------------------------------------
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check
  check (kind in ('contact', 'enterprise', 'candidate'));

-- 2. Address + optional attached file ---------------------------------------
alter table public.messages add column if not exists address text not null default '';
alter table public.messages add column if not exists file_path text;

-- 3. Authoritative rate limit for public form submissions -------------------
-- SECURITY DEFINER so anonymous visitors can call it without read access to
-- the messages table (RLS would otherwise return 0 for everyone).
create or replace function public.message_rate_ok(
  p_email text,
  p_window_minutes integer default 60,
  p_max integer default 3
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if p_email is null or length(trim(p_email)) = 0 then
    return false;
  end if;

  select count(*) into v_count
    from public.messages
   where lower(email) = lower(trim(p_email))
     and created_at > now() - make_interval(mins => greatest(p_window_minutes, 1));

  return v_count < greatest(p_max, 1);
end;
$$;

revoke all on function public.message_rate_ok(text, integer, integer) from public;
grant execute on function public.message_rate_ok(text, integer, integer) to anon, authenticated;

-- 4. The candidate form attaches its CV to the PRIVATE `cvs` bucket (same
--    bucket and policy as job applications — see 0002_rate_limit.sql).
--    Nothing to create here; `file_path` points at an object in that bucket.
