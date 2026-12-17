-- =============================================================================
-- Pass functions: create, revoke, re-share, public lookup, guard shifts, and
-- the pass checker (validate_pass).
--
-- SECURITY: these are SECURITY DEFINER, meaning they run with the database
-- owner's rights and can write tables the caller cannot. So EACH function
-- checks the caller itself (role, status, compound, unit) before doing
-- anything. Errors are raised with short machine-readable messages
-- (e.g. 'not_authorized') that the app translates for the user.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Small building blocks
-- ---------------------------------------------------------------------------

-- 32 random bytes (256 bits) from a cryptographically secure generator,
-- written as URL-safe base64 without padding: always 43 characters.
create function private.new_pass_token() returns text
language sql volatile set search_path = ''
as $$
  select rtrim(translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/', '-_'), '=')
$$;

create function private.hash_token(p_token text) returns bytea
language sql immutable set search_path = ''
as $$
  select sha256(convert_to(p_token, 'UTF8'))
$$;

-- Random 6-digit code from the secure generator (the bias from % is ~0.02%).
create function private.new_short_code() returns text
language sql volatile set search_path = ''
as $$
  select lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0')
$$;

-- THE rule for whether a pass may be used right now. Pure (no table access),
-- so it is easy to test and the same rule can later run on an offline guard
-- phone. Returns null when entry is allowed, otherwise the reason.
create function private.pass_deny_reason(
  p_status      public.pass_status,
  p_pass_type   public.pass_type,
  p_valid_from  timestamptz,
  p_valid_until timestamptz,
  p_max_uses    integer,
  p_uses_count  integer,
  p_now         timestamptz
) returns public.deny_reason
language sql immutable set search_path = ''
as $$
  select case
    when p_status = 'revoked'                                then 'revoked'::public.deny_reason
    when p_status = 'used'                                   then 'used'
    when p_status = 'expired' or p_now >= p_valid_until      then 'expired'
    when p_now < p_valid_from                                then 'not_yet_valid'
    when p_pass_type = 'single' and p_uses_count >= 1        then 'used'
    when p_max_uses is not null and p_uses_count >= p_max_uses then 'used'
    else null
  end
$$;

-- Marks passes whose time is over as 'expired', which frees their 6-digit codes.
create function private.expire_stale_passes(p_compound_id uuid) returns void
language sql volatile set search_path = ''
as $$
  update public.visitor_passes
     set status = 'expired'
   where compound_id = p_compound_id and status = 'active' and valid_until <= now()
$$;

-- The caller's active profile, or an error.
create function private.require_active_profile() returns public.profiles
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  select * into v_profile from public.profiles where id = auth.uid() and status = 'active';
  if not found then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return v_profile;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_pass: residents only. Returns the raw token ONCE; only its hash is kept.
-- ---------------------------------------------------------------------------
create function public.create_pass(
  p_visitor_name  text,
  p_pass_type     public.pass_type,
  p_valid_until   timestamptz,
  p_valid_from    timestamptz default null,
  p_visitor_phone text default null,
  p_note          text default null,
  p_max_uses      integer default null
) returns table (pass_id uuid, token text, short_code text)
language plpgsql volatile security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_me        public.profiles := private.require_active_profile();
  v_compound  public.compounds;
  v_from      timestamptz := coalesce(p_valid_from, now());
  v_token     text;
  v_code      text;
  v_id        uuid;
  v_attempt   integer := 0;
begin
  if v_me.role <> 'resident' then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.units where id = v_me.unit_id and is_active) then
    raise exception 'unit_inactive' using errcode = '42501';
  end if;

  select * into v_compound from public.compounds where id = v_me.compound_id;

  if length(btrim(coalesce(p_visitor_name, ''))) not between 1 and 100 then
    raise exception 'invalid_visitor_name' using errcode = '22023';
  end if;
  if p_visitor_phone is not null and p_visitor_phone !~ '^\+?[0-9]{7,15}$' then
    raise exception 'invalid_visitor_phone' using errcode = '22023';
  end if;
  if length(p_note) > 200 then
    raise exception 'invalid_note' using errcode = '22023';
  end if;
  if p_valid_until is null or p_valid_until <= v_from or p_valid_until <= now() then
    raise exception 'invalid_validity_window' using errcode = '22023';
  end if;
  if v_from < now() - interval '5 minutes' or v_from > now() + interval '90 days' then
    raise exception 'invalid_validity_window' using errcode = '22023';
  end if;
  if p_valid_until - v_from > make_interval(days => v_compound.max_pass_duration_days) then
    raise exception 'pass_too_long' using errcode = '22023';
  end if;
  if p_pass_type is null
     or p_pass_type = 'single' and p_max_uses is not null
     or p_max_uses is not null and p_max_uses not between 1 and 100 then
    raise exception 'invalid_max_uses' using errcode = '22023';
  end if;

  perform private.expire_stale_passes(v_me.compound_id);

  -- Retry if the random code (or, astronomically unlikely, token) is taken.
  loop
    v_attempt := v_attempt + 1;
    v_token := private.new_pass_token();
    v_code := private.new_short_code();
    begin
      insert into public.visitor_passes (
        compound_id, unit_id, created_by, visitor_name, visitor_phone, note, pass_type,
        valid_from, valid_until, max_uses, token_hash, short_code
      ) values (
        v_me.compound_id, v_me.unit_id, v_me.id, btrim(p_visitor_name), p_visitor_phone,
        nullif(btrim(p_note), ''), p_pass_type, v_from, p_valid_until, p_max_uses,
        private.hash_token(v_token), v_code
      ) returning id into v_id;
      exit;
    exception when unique_violation then
      if v_attempt >= 20 then
        raise exception 'short_code_unavailable' using errcode = '55000';
      end if;
    end;
  end loop;

  return query select v_id, v_token, v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- revoke_pass: the pass's own unit's residents, or an admin of the compound.
-- ---------------------------------------------------------------------------
create function public.revoke_pass(p_pass_id uuid) returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_me    public.profiles := private.require_active_profile();
  v_pass  public.visitor_passes;
begin
  select * into v_pass from public.visitor_passes
   where id = p_pass_id and compound_id = v_me.compound_id
   for update;

  if not found
     or not (v_me.role = 'admin' or (v_me.role = 'resident' and v_pass.unit_id = v_me.unit_id)) then
    raise exception 'pass_not_found' using errcode = 'P0002';
  end if;
  if v_pass.status <> 'active' then
    raise exception 'pass_not_active' using errcode = '55000';
  end if;

  update public.visitor_passes
     set status = 'revoked', revoked_at = now(), revoked_by = v_me.id
   where id = v_pass.id;

  insert into public.audit_log (compound_id, actor_id, action, target_type, target_id, metadata)
  values (v_me.compound_id, v_me.id, 'visitor_passes.revoke', 'visitor_passes', v_pass.id,
          jsonb_build_object('by_role', v_me.role));
end;
$$;

-- ---------------------------------------------------------------------------
-- reshare_pass: gives an active pass a NEW token and code. The old link and
-- old code stop working immediately (the public page shows the code, so a
-- leaked link means a leaked code too).
-- ---------------------------------------------------------------------------
create function public.reshare_pass(p_pass_id uuid) returns table (token text, short_code text)
language plpgsql volatile security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_me       public.profiles := private.require_active_profile();
  v_pass     public.visitor_passes;
  v_token    text;
  v_code     text;
  v_attempt  integer := 0;
begin
  select * into v_pass from public.visitor_passes
   where id = p_pass_id and compound_id = v_me.compound_id
   for update;

  if not found or v_me.role <> 'resident' or v_pass.unit_id <> v_me.unit_id then
    raise exception 'pass_not_found' using errcode = 'P0002';
  end if;
  if v_pass.status <> 'active' or v_pass.valid_until <= now() then
    raise exception 'pass_not_active' using errcode = '55000';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_token := private.new_pass_token();
    v_code := private.new_short_code();
    begin
      update public.visitor_passes
         set token_hash = private.hash_token(v_token), short_code = v_code
       where id = v_pass.id;
      exit;
    exception when unique_violation then
      if v_attempt >= 20 then
        raise exception 'short_code_unavailable' using errcode = '55000';
      end if;
    end;
  end loop;

  insert into public.audit_log (compound_id, actor_id, action, target_type, target_id)
  values (v_me.compound_id, v_me.id, 'visitor_passes.reshare', 'visitor_passes', v_pass.id);

  return query select v_token, v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- get_public_pass: what the public pass page (the WhatsApp link) may show.
-- Callable without logging in: knowing the 256-bit token IS the permission.
-- Shows only what the visitor needs, never resident data. The code is hidden
-- once the pass can no longer be used.
-- ---------------------------------------------------------------------------
create function public.get_public_pass(p_token text)
returns table (
  visitor_name   text,
  pass_type      public.pass_type,
  valid_from     timestamptz,
  valid_until    timestamptz,
  status         public.pass_status,
  short_code     text,
  compound_name  text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{43}$' then
    return;
  end if;

  return query
  select p.visitor_name, p.pass_type, p.valid_from, p.valid_until,
         case when p.status = 'active' and now() >= p.valid_until then 'expired'::public.pass_status
              else p.status end,
         case when p.status = 'active' and now() < p.valid_until then p.short_code end,
         c.name
    from public.visitor_passes p
    join public.compounds c on c.id = p.compound_id
   where p.token_hash = private.hash_token(p_token);
end;
$$;

-- ---------------------------------------------------------------------------
-- Guard shifts: pick a gate at the start of a shift, end it when done.
-- Starting a new shift closes any shift still open.
-- ---------------------------------------------------------------------------
create function public.start_shift(p_gate_id uuid) returns uuid
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_me  public.profiles := private.require_active_profile();
  v_id  uuid;
begin
  if v_me.role <> 'guard' then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if not exists (select 1 from public.gates
                  where id = p_gate_id and compound_id = v_me.compound_id and is_active) then
    raise exception 'gate_not_found' using errcode = 'P0002';
  end if;

  update public.guard_shifts set ended_at = now() where guard_id = v_me.id and ended_at is null;

  insert into public.guard_shifts (compound_id, guard_id, gate_id)
  values (v_me.compound_id, v_me.id, p_gate_id)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.end_shift() returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_me public.profiles := private.require_active_profile();
begin
  update public.guard_shifts set ended_at = now() where guard_id = v_me.id and ended_at is null;
end;
$$;

-- ---------------------------------------------------------------------------
-- validate_pass: THE pass checker. Called when a guard scans a QR code
-- (p_token) or types a 6-digit code (p_code).
--
-- Everything below runs in ONE transaction:
--   1. check the caller is an active guard with an open shift (= the gate)
--   2. for codes: stop guessing (max 5 wrong codes per 10 minutes per guard)
--   3. find the pass and LOCK its row (FOR UPDATE)
--   4. decide granted/denied with pass_deny_reason
--   5. count the use / mark single-use passes as used
--   6. write the access_events row
-- The row lock is what makes two simultaneous scans of a single-use pass safe:
-- the second scan waits for the first to finish, then sees status 'used'.
-- ---------------------------------------------------------------------------
create function public.validate_pass(p_token text default null, p_code text default null)
returns table (
  result        public.access_result,
  deny_reason   public.deny_reason,
  visitor_name  text,
  unit_label    text,
  pass_type     public.pass_type,
  valid_until   timestamptz,
  uses_count    integer,
  max_uses      integer
)
language plpgsql volatile security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  c_max_wrong_codes  constant integer := 5;
  c_wrong_code_window constant interval := interval '10 minutes';
  v_me      public.profiles := private.require_active_profile();
  v_gate_id uuid;
  v_method  public.access_method;
  v_pass    public.visitor_passes;
  v_reason  public.deny_reason;
  v_uses    integer;
  v_unit    text;
begin
  if v_me.role <> 'guard' then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select s.gate_id into v_gate_id
    from public.guard_shifts s
    join public.gates g on g.id = s.gate_id and g.is_active
   where s.guard_id = v_me.id and s.ended_at is null;
  if v_gate_id is null then
    raise exception 'no_active_shift' using errcode = '55000';
  end if;

  if (p_token is null) = (p_code is null) then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  v_method := case when p_token is not null then 'qr' else 'code' end;

  if v_method = 'code' then
    if (select count(*) from public.access_events e
         where e.guard_id = v_me.id and e.method = 'code' and e.deny_reason = 'unknown'
           and e.scanned_at > now() - c_wrong_code_window) >= c_max_wrong_codes then
      insert into public.access_events (compound_id, gate_id, guard_id, method, result, deny_reason)
      values (v_me.compound_id, v_gate_id, v_me.id, v_method, 'denied', 'rate_limited');
      return query select 'denied'::public.access_result, 'rate_limited'::public.deny_reason,
                          null::text, null::text, null::public.pass_type, null::timestamptz,
                          null::integer, null::integer;
      return;
    end if;

    if p_code ~ '^[0-9]{6}$' then
      -- Prefer the active pass with this code; otherwise the newest one, so a
      -- guard gets a useful reason ("expired") instead of "unknown".
      select * into v_pass from public.visitor_passes p
       where p.compound_id = v_me.compound_id and p.short_code = p_code
       order by (p.status = 'active') desc, p.created_at desc
       limit 1
       for update;
    end if;
  elsif p_token ~ '^[A-Za-z0-9_-]{43}$' then
    select * into v_pass from public.visitor_passes p
     where p.compound_id = v_me.compound_id and p.token_hash = private.hash_token(p_token)
     for update;
  end if;

  if v_pass.id is null then
    insert into public.access_events (compound_id, gate_id, guard_id, method, result, deny_reason)
    values (v_me.compound_id, v_gate_id, v_me.id, v_method, 'denied', 'unknown');
    return query select 'denied'::public.access_result, 'unknown'::public.deny_reason,
                        null::text, null::text, null::public.pass_type, null::timestamptz,
                        null::integer, null::integer;
    return;
  end if;

  v_reason := private.pass_deny_reason(v_pass.status, v_pass.pass_type, v_pass.valid_from,
                                       v_pass.valid_until, v_pass.max_uses, v_pass.uses_count, now());
  v_uses := v_pass.uses_count;

  if v_reason is null then
    v_uses := v_uses + 1;
    update public.visitor_passes
       set uses_count = v_uses,
           status = case when v_pass.pass_type = 'single'
                           or (v_pass.max_uses is not null and v_uses >= v_pass.max_uses)
                         then 'used'::public.pass_status else 'active'::public.pass_status end
     where id = v_pass.id;
  elsif v_reason = 'expired' and v_pass.status = 'active' then
    update public.visitor_passes set status = 'expired' where id = v_pass.id;
  end if;

  insert into public.access_events (compound_id, gate_id, guard_id, pass_id, unit_id, method, result, deny_reason)
  values (v_me.compound_id, v_gate_id, v_me.id, v_pass.id, v_pass.unit_id, v_method,
          case when v_reason is null then 'granted'::public.access_result else 'denied' end, v_reason);

  select u.label into v_unit from public.units u where u.id = v_pass.unit_id;

  return query select case when v_reason is null then 'granted'::public.access_result else 'denied' end,
                      v_reason, v_pass.visitor_name, v_unit, v_pass.pass_type, v_pass.valid_until,
                      v_uses, v_pass.max_uses;
end;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what. Postgres lets EVERYONE run new functions unless told
-- otherwise, so we revoke first, then grant exactly.
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.my_compound_id(), private.my_role(), private.my_unit_id()
  to authenticated;

revoke execute on function
  public.create_pass(text, public.pass_type, timestamptz, timestamptz, text, text, integer),
  public.revoke_pass(uuid),
  public.reshare_pass(uuid),
  public.get_public_pass(text),
  public.start_shift(uuid),
  public.end_shift(),
  public.validate_pass(text, text)
from public, anon, authenticated;

grant execute on function
  public.create_pass(text, public.pass_type, timestamptz, timestamptz, text, text, integer),
  public.revoke_pass(uuid),
  public.reshare_pass(uuid),
  public.start_shift(uuid),
  public.end_shift(),
  public.validate_pass(text, text)
to authenticated;

grant execute on function public.get_public_pass(text) to anon, authenticated;
