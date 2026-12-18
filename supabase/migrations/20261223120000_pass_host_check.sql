-- =============================================================================
-- A pass works only while its host is still there (security review finding).
--
-- Before: disabling a resident, moving them to another unit or switching off
-- their unit left the passes they had already shared working until they ran
-- out (up to the compound's longest pass). Now the gate denies them with the
-- new reason 'host_inactive', the visitor's page hides the code, and no new
-- link can be made for them.
--
-- Nothing is changed on the passes themselves: re-enabling the resident or
-- the unit makes their passes work again (an admin disabling someone by
-- mistake should not cost the resident every pass).
-- =============================================================================

alter type public.deny_reason add value if not exists 'host_inactive';

-- True while the pass's unit is in use and the resident who made it is still
-- active and still lives in that unit.
create function private.pass_host_active(p_unit_id uuid, p_created_by uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (select 1 from public.units u where u.id = p_unit_id and u.is_active)
     and exists (select 1 from public.profiles p
                  where p.id = p_created_by and p.status = 'active' and p.unit_id = p_unit_id)
$$;

revoke execute on function private.pass_host_active(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- validate_pass: unchanged, except the host check after the pass rule.
-- ---------------------------------------------------------------------------
create or replace function public.validate_pass(p_token text default null, p_code text default null)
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
  -- The resident who made it left (disabled, moved) or the unit is switched off.
  if v_reason is null and not private.pass_host_active(v_pass.unit_id, v_pass.created_by) then
    v_reason := 'host_inactive';
  end if;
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
-- get_public_pass: a pass whose host left shows as cancelled, without a code.
-- ---------------------------------------------------------------------------
create or replace function public.get_public_pass(p_token text)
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
  with pass as (
    select p.*,
           case when p.status <> 'active' then p.status
                when not private.pass_host_active(p.unit_id, p.created_by) then 'revoked'::public.pass_status
                when now() >= p.valid_until then 'expired'::public.pass_status
                else p.status end as shown_status
      from public.visitor_passes p
     where p.token_hash = private.hash_token(p_token)
  )
  select pass.visitor_name, pass.pass_type, pass.valid_from, pass.valid_until, pass.shown_status,
         case when pass.shown_status = 'active' then pass.short_code end,
         c.name
    from pass
    join public.compounds c on c.id = pass.compound_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- reshare_pass: no new link for a pass whose host left (it would not work).
-- ---------------------------------------------------------------------------
create or replace function public.reshare_pass(p_pass_id uuid) returns table (token text, short_code text)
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
  if v_pass.status <> 'active' or v_pass.valid_until <= now()
     or not private.pass_host_active(v_pass.unit_id, v_pass.created_by) then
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
