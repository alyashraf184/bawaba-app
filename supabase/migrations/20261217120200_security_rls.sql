-- =============================================================================
-- SECURITY: who may read/write what.
--
-- Two layers, both required:
--   1. GRANTs  : which kinds of operation a role may attempt on a table at all.
--   2. RLS     : which ROWS that operation may touch (Row Level Security).
--
-- Roles:  anon = not logged in (gets NOTHING on tables),
--         authenticated = any logged-in user; the policies below then check
--         that user's profile (role, compound, unit, status).
-- A disabled profile resolves to "no compound", so it matches no rows except
-- its own profile (so the app can say "your account is disabled").
-- Writes to passes, scans, shifts and the audit log happen ONLY through the
-- SECURITY DEFINER functions in later migrations, never directly.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helper functions. SECURITY DEFINER lets them read profiles without
-- triggering profiles' own RLS (which would otherwise call them again in a
-- loop). search_path = '' stops anyone from hijacking table names.
-- ---------------------------------------------------------------------------
create function private.my_compound_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select compound_id from public.profiles where id = auth.uid() and status = 'active'
$$;

create function private.my_role() returns public.user_role
language sql stable security definer set search_path = ''
as $$
  select role from public.profiles where id = auth.uid() and status = 'active'
$$;

create function private.my_unit_id() returns uuid
language sql stable security definer set search_path = ''
as $$
  select unit_id from public.profiles where id = auth.uid() and status = 'active'
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.my_compound_id(), private.my_role(), private.my_unit_id()
  to authenticated;

-- ---------------------------------------------------------------------------
-- Layer 1: GRANTs. Start from nothing, then open exactly what is needed.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on
  public.compounds, public.gates, public.units, public.profiles, public.guard_shifts,
  public.visitor_passes, public.access_events, public.vehicles, public.gate_devices,
  public.audit_log
to authenticated;

-- Admin-managed tables. Column lists stop anyone changing ids or compound_id.
grant update (name, time_zone, max_pass_duration_days, retention_days) on public.compounds to authenticated;
grant insert (compound_id, name, is_active), update (name, is_active), delete on public.gates to authenticated;
grant insert (compound_id, label, is_active), update (label, is_active), delete on public.units to authenticated;
grant insert (id, compound_id, role, unit_id, full_name, phone, status),
      update (role, unit_id, full_name, phone, status) on public.profiles to authenticated;
grant insert (compound_id, unit_id, plate_number, rfid_tag_id, is_active),
      update (unit_id, plate_number, rfid_tag_id, is_active), delete on public.vehicles to authenticated;
grant insert (compound_id, gate_id, name, api_key_hash, is_active),
      update (name, is_active), delete on public.gate_devices to authenticated;

-- ---------------------------------------------------------------------------
-- Layer 2: Row Level Security, on every table.
-- `(select fn())` instead of `fn()` lets Postgres compute it once per query.
-- ---------------------------------------------------------------------------
alter table public.compounds      enable row level security;
alter table public.gates          enable row level security;
alter table public.units          enable row level security;
alter table public.profiles       enable row level security;
alter table public.guard_shifts   enable row level security;
alter table public.visitor_passes enable row level security;
alter table public.access_events  enable row level security;
alter table public.vehicles       enable row level security;
alter table public.gate_devices   enable row level security;
alter table public.audit_log      enable row level security;

-- compounds: everyone active sees their own compound; admins edit it.
create policy compounds_select on public.compounds for select to authenticated
  using (id = (select private.my_compound_id()));
create policy compounds_update_admin on public.compounds for update to authenticated
  using (id = (select private.my_compound_id()) and (select private.my_role()) = 'admin')
  with check (id = (select private.my_compound_id()));

-- gates: admins and guards see their compound's gates (guards pick one per shift).
create policy gates_select on public.gates for select to authenticated
  using (compound_id = (select private.my_compound_id())
         and (select private.my_role()) in ('admin', 'guard'));
create policy gates_admin_insert on public.gates for insert to authenticated
  with check (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');
create policy gates_admin_update on public.gates for update to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin')
  with check (compound_id = (select private.my_compound_id()));
create policy gates_admin_delete on public.gates for delete to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');

-- units: admins see all units in their compound; residents see only their own.
create policy units_select on public.units for select to authenticated
  using (compound_id = (select private.my_compound_id())
         and ((select private.my_role()) = 'admin' or id = (select private.my_unit_id())));
create policy units_admin_insert on public.units for insert to authenticated
  with check (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');
create policy units_admin_update on public.units for update to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin')
  with check (compound_id = (select private.my_compound_id()));
create policy units_admin_delete on public.units for delete to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');

-- profiles: you see yourself; admins see everyone in their compound.
-- Admins cannot edit their OWN profile (no accidental self-lockout or
-- self-promotion); another admin must do it.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid())
         or (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin'));
create policy profiles_admin_insert on public.profiles for insert to authenticated
  with check (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');
create policy profiles_admin_update on public.profiles for update to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin'
         and id <> (select auth.uid()))
  with check (compound_id = (select private.my_compound_id()));

-- guard_shifts: guards see their own shifts; admins see all in the compound.
create policy guard_shifts_select on public.guard_shifts for select to authenticated
  using (compound_id = (select private.my_compound_id())
         and (guard_id = (select auth.uid()) or (select private.my_role()) = 'admin'));

-- visitor_passes: residents see their unit's passes; admins see all in compound.
-- Guards see NONE: they only learn about a pass through the pass checker.
create policy visitor_passes_select on public.visitor_passes for select to authenticated
  using (compound_id = (select private.my_compound_id())
         and ((select private.my_role()) = 'admin'
              or ((select private.my_role()) = 'resident' and unit_id = (select private.my_unit_id()))));

-- access_events: residents see entries for their unit; guards see their own
-- scans from the last 24 hours; admins see everything in the compound.
create policy access_events_select on public.access_events for select to authenticated
  using (compound_id = (select private.my_compound_id())
         and ((select private.my_role()) = 'admin'
              or ((select private.my_role()) = 'resident' and unit_id = (select private.my_unit_id()))
              or ((select private.my_role()) = 'guard' and guard_id = (select auth.uid())
                  and scanned_at > now() - interval '24 hours')));

-- vehicles (phase 2): residents see their unit's cars; admins manage all.
create policy vehicles_select on public.vehicles for select to authenticated
  using (compound_id = (select private.my_compound_id())
         and ((select private.my_role()) = 'admin'
              or ((select private.my_role()) = 'resident' and unit_id = (select private.my_unit_id()))));
create policy vehicles_admin_insert on public.vehicles for insert to authenticated
  with check (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');
create policy vehicles_admin_update on public.vehicles for update to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin')
  with check (compound_id = (select private.my_compound_id()));
create policy vehicles_admin_delete on public.vehicles for delete to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');

-- gate_devices (phase 2): admins only.
create policy gate_devices_admin_select on public.gate_devices for select to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');
create policy gate_devices_admin_insert on public.gate_devices for insert to authenticated
  with check (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');
create policy gate_devices_admin_update on public.gate_devices for update to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin')
  with check (compound_id = (select private.my_compound_id()));
create policy gate_devices_admin_delete on public.gate_devices for delete to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');

-- audit_log: admins read their compound's log. Nobody can write, edit or
-- delete through the API; rows come only from triggers and pass functions.
create policy audit_log_admin_select on public.audit_log for select to authenticated
  using (compound_id = (select private.my_compound_id()) and (select private.my_role()) = 'admin');

-- ---------------------------------------------------------------------------
-- Audit trigger: records every insert/update/delete on admin-managed tables,
-- with who did it. Phone numbers are left out of the log (data minimization).
-- ---------------------------------------------------------------------------
create function private.audit_row_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_row       jsonb := to_jsonb(coalesce(new, old));
  v_old       jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new       jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_hidden    text[] := array['phone', 'api_key_hash', 'created_at', 'updated_at'];
  v_changes   jsonb := '{}';
  v_key       text;
  v_compound  uuid := case when tg_table_name = 'compounds' then (v_row ->> 'id')::uuid
                           else (v_row ->> 'compound_id')::uuid end;
begin
  -- When a whole compound is being deleted there is nowhere left to log to.
  if not exists (select 1 from public.compounds where id = v_compound) then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    for v_key in select jsonb_object_keys(v_new) loop
      if not v_key = any (v_hidden) and v_new -> v_key is distinct from v_old -> v_key then
        v_changes := v_changes || jsonb_build_object(v_key, v_new -> v_key);
      end if;
    end loop;
    if v_changes = '{}' then
      return null; -- nothing meaningful changed
    end if;
  elsif tg_op = 'INSERT' then
    v_changes := v_new - v_hidden;
  end if;

  insert into public.audit_log (compound_id, actor_id, action, target_type, target_id, metadata)
  values (
    v_compound,
    auth.uid(),
    tg_table_name || '.' || lower(tg_op),
    tg_table_name,
    (v_row ->> 'id')::uuid,
    v_changes
  );
  return null;
end;
$$;

create trigger audit_compounds after insert or update or delete on public.compounds
  for each row execute function private.audit_row_change();
create trigger audit_gates after insert or update or delete on public.gates
  for each row execute function private.audit_row_change();
create trigger audit_units after insert or update or delete on public.units
  for each row execute function private.audit_row_change();
create trigger audit_profiles after insert or update or delete on public.profiles
  for each row execute function private.audit_row_change();
create trigger audit_vehicles after insert or update or delete on public.vehicles
  for each row execute function private.audit_row_change();
create trigger audit_gate_devices after insert or update or delete on public.gate_devices
  for each row execute function private.audit_row_change();
