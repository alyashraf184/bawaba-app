-- =============================================================================
-- First compound and first admin, for a NEW cloud database (see LAUNCH.md).
--
-- Before running:
--   1. Supabase dashboard > Authentication > Users > "Invite user": invite the
--      first admin's email. Do not open the email's link yet.
--   2. Edit the four values below.
-- Then paste this whole file into the dashboard's SQL Editor and press Run.
-- It changes nothing if anything is wrong, and refuses to run twice.
--
-- Everything else (more gates, units, residents, guards, admins) is done in
-- the app by that admin.
-- =============================================================================
do $$
declare
  -- ---- Edit these -----------------------------------------------------------
  v_compound_name text   := 'Demo';
  v_gate_names    text[] := array['Gate 1', 'Gate 2', 'Gate 3'];
  v_admin_email   text   := 'admin@example.com';
  v_admin_name    text   := 'Compound Admin';
  -- ---------------------------------------------------------------------------
  v_user_id     uuid;
  v_compound_id uuid;
begin
  if exists (select 1 from public.compounds where name = btrim(v_compound_name)) then
    raise exception 'A compound named "%" already exists. Nothing was changed.', btrim(v_compound_name);
  end if;

  select id into v_user_id from auth.users where email = lower(btrim(v_admin_email));
  if v_user_id is null then
    raise exception 'No login for %. Invite it first (Authentication > Users > Invite user). Nothing was changed.',
      v_admin_email;
  end if;
  if exists (select 1 from public.profiles where id = v_user_id) then
    raise exception '% already belongs to a compound. Nothing was changed.', v_admin_email;
  end if;

  insert into public.compounds (name) values (btrim(v_compound_name))
  returning id into v_compound_id;

  insert into public.gates (compound_id, name)
  select v_compound_id, btrim(g) from unnest(v_gate_names) as g;

  insert into public.profiles (id, compound_id, role, full_name)
  values (v_user_id, v_compound_id, 'admin', btrim(v_admin_name));

  raise notice 'Done: compound "%" with % gates, admin %.',
    btrim(v_compound_name), cardinality(v_gate_names), v_admin_email;
end $$;
