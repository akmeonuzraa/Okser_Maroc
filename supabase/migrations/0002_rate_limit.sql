-- ============================================================================
-- OKSER Maroc — Step 3: application rate limiting + anonymous CV uploads
--
-- How to apply: SQL Editor → paste → Run (idempotent, safe to re-run).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Authoritative rate limit for job applications: at most `p_max` submissions
-- per `p_window_minutes` for the same email. SECURITY DEFINER so anonymous
-- candidates can call it without being able to read the applications table
-- (RLS would otherwise return 0 for everyone).
-- ----------------------------------------------------------------------------
create or replace function public.application_rate_ok(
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
    from public.applications
   where lower(email) = lower(trim(p_email))
     and created_at > now() - make_interval(mins => greatest(p_window_minutes, 1));

  return v_count < greatest(p_max, 1);
end;
$$;

revoke all on function public.application_rate_ok(text, integer, integer) from public;
grant execute on function public.application_rate_ok(text, integer, integer) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Candidates have no account yet, so CV uploads happen from the server
-- action as an anonymous user. Keep the bucket private (no public read) but
-- allow inserts; only admins can read/delete objects.
-- ----------------------------------------------------------------------------
drop policy if exists "cvs_insert" on storage.objects;
create policy "cvs_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'cvs');
