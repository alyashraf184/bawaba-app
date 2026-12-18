-- =============================================================================
-- SECURITY: sign-in throttle.
--
-- Supabase Auth limits sign-ins per IP address, but every sign-in reaches it
-- from OUR server, so it sees one IP for everybody. These functions add the
-- limits Auth cannot apply: per account (email) and per visitor IP.
--
--   * at most 6 failed attempts per email in 15 minutes (password guessing
--     against one account, from anywhere);
--   * at most 30 failed attempts per visitor IP in 15 minutes (one machine
--     trying many accounts).
--
-- Each attempt is recorded as a failure BEFORE the password is checked, under
-- a lock, so a burst of parallel requests cannot all slip past the check. A
-- correct password then deletes that email's records.
--
-- Only hashes are stored (minimal personal data) and rows older than a day are
-- deleted. Only the server (service_role, the secret key) may call these: if
-- browsers could, anyone could clear their own record.
-- =============================================================================

create table private.sign_in_failures (
  id          bigint generated always as identity primary key,
  email_hash  bytea not null check (length(email_hash) = 32),
  ip_hash     bytea check (length(ip_hash) = 32),
  failed_at   timestamptz not null default now()
);
create index sign_in_failures_email_idx on private.sign_in_failures (email_hash, failed_at);
create index sign_in_failures_ip_idx on private.sign_in_failures (ip_hash, failed_at)
  where ip_hash is not null;
create index sign_in_failures_age_idx on private.sign_in_failures (failed_at);

create function private.sign_in_hash(p_text text) returns bytea
language sql immutable set search_path = ''
as $$
  select sha256(convert_to(lower(btrim(p_text)), 'UTF8'))
$$;

-- Seconds until the oldest of the last p_limit failures leaves the window
-- (0 when fewer than p_limit failures are in it).
create function private.sign_in_wait_for(p_failed_at timestamptz[], p_limit int, p_window interval)
returns int
language sql immutable set search_path = ''
as $$
  select case
    when coalesce(cardinality(p_failed_at), 0) < p_limit then 0
    else greatest(1, ceil(extract(epoch from (p_failed_at[p_limit] + p_window - now())))::int)
  end
$$;

-- Asks to try a sign-in. Returns 0 (go ahead: the attempt is now recorded as a
-- failure until sign_in_succeeded clears it) or the seconds to wait.
create function public.sign_in_begin(p_email text, p_ip text) returns int
language plpgsql volatile security definer set search_path = ''
as $$
declare
  c_window      constant interval := interval '15 minutes';
  c_email_limit constant int := 6;
  c_ip_limit    constant int := 30;
  v_email  bytea := private.sign_in_hash(p_email);
  v_ip     bytea := case when nullif(btrim(p_ip), '') is null then null
                         else private.sign_in_hash(p_ip) end;
  v_wait   int;
begin
  if nullif(btrim(p_email), '') is null then
    raise exception 'email required' using errcode = '22023';
  end if;

  -- One attempt at a time per email, then per IP (always in this order, so
  -- two requests can never wait for each other in a circle).
  perform pg_advisory_xact_lock(hashtextextended(encode(v_email, 'hex'), 1));
  if v_ip is not null then
    perform pg_advisory_xact_lock(hashtextextended(encode(v_ip, 'hex'), 2));
  end if;

  select greatest(
    private.sign_in_wait_for(
      array(select failed_at from private.sign_in_failures
             where email_hash = v_email and failed_at > now() - c_window
             order by failed_at desc limit c_email_limit),
      c_email_limit, c_window),
    case when v_ip is null then 0 else private.sign_in_wait_for(
      array(select failed_at from private.sign_in_failures
             where ip_hash = v_ip and failed_at > now() - c_window
             order by failed_at desc limit c_ip_limit),
      c_ip_limit, c_window) end
  ) into v_wait;
  if v_wait > 0 then
    return v_wait;
  end if;

  insert into private.sign_in_failures (email_hash, ip_hash) values (v_email, v_ip);
  -- Housekeeping: nothing older than a day is needed.
  delete from private.sign_in_failures where failed_at < now() - interval '1 day';
  return 0;
end;
$$;

-- The password was right: forget this email's failed attempts.
create function public.sign_in_succeeded(p_email text) returns void
language sql volatile security definer set search_path = ''
as $$
  delete from private.sign_in_failures where email_hash = private.sign_in_hash(p_email)
$$;

revoke execute on function public.sign_in_begin(text, text), public.sign_in_succeeded(text)
  from public, anon, authenticated;
grant execute on function public.sign_in_begin(text, text), public.sign_in_succeeded(text)
  to service_role;
revoke execute on function private.sign_in_hash(text), private.sign_in_wait_for(timestamptz[], int, interval)
  from public, anon, authenticated;
revoke all on table private.sign_in_failures from public, anon, authenticated;
