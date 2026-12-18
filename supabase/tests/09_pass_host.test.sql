-- =============================================================================
-- A pass works only while the resident who made it is active and still in its
-- unit, and the unit is in use. Seed: pass 'seed-active-multi' (unit 1-101,
-- made by Karim), guard 1 on shift at Gate 1.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

create function pg_temp.scan() returns text language sql as $$
  select coalesce(deny_reason::text, result::text)
    from public.validate_pass(p_token => rpad('seed-active-multi', 43, 'x'))
$$;
create function pg_temp.page() returns text language sql as $$
  select status::text || ' ' || coalesce(short_code, '-')
    from public.get_public_pass(rpad('seed-active-multi', 43, 'x'))
$$;
grant execute on function pg_temp.scan(), pg_temp.page() to authenticated, anon;

create function pg_temp.as_guard() returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-000000000021","role":"authenticated"}', true)
$$;
create function pg_temp.as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true)
$$;

select ok(not has_function_privilege('authenticated', 'private.pass_host_active(uuid, uuid)', 'execute'),
  'signed-in users cannot call the host check directly');

select pg_temp.as_guard();
select is(pg_temp.scan(), 'granted', 'a pass of an active resident in an active unit works');
select is(pg_temp.page(), 'active 100002', 'its page shows the code');

-- The resident is disabled.
select pg_temp.as_owner();
update public.profiles set status = 'disabled' where id = 'c0000000-0000-4000-8000-000000000011';
select pg_temp.as_guard();
select is(pg_temp.scan(), 'host_inactive', 'a disabled resident''s pass is denied');
select is(pg_temp.page(), 'revoked -', 'its page shows it as cancelled, without the code');
select is((select uses_count from public.validate_pass(p_token => rpad('seed-active-multi', 43, 'x'))), 2,
  'a denied scan does not count an entry (still the 2 from before)');

-- Enabled again, but moved to another unit.
select pg_temp.as_owner();
update public.profiles set status = 'active', unit_id = md5('unit:2-201')::uuid
 where id = 'c0000000-0000-4000-8000-000000000011';
select pg_temp.as_guard();
select is(pg_temp.scan(), 'host_inactive', 'a pass for the unit a resident moved out of is denied');

-- Back in the unit, but the unit is switched off.
select pg_temp.as_owner();
update public.profiles set unit_id = md5('unit:1-101')::uuid where id = 'c0000000-0000-4000-8000-000000000011';
update public.units set is_active = false where id = md5('unit:1-101')::uuid;
select pg_temp.as_guard();
select is(pg_temp.scan(), 'host_inactive', 'a pass for a switched-off unit is denied');

-- The resident cannot make a new link for it either.
select pg_temp.as_owner();
select set_config('role', 'authenticated', true),
       set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}', true);
select throws_ok($$ select * from public.reshare_pass('d0000000-0000-4000-8000-000000000002') $$,
  '55000', 'pass_not_active', 'no new link for a pass whose unit is switched off');

-- Everything back on: the pass works again.
select pg_temp.as_owner();
update public.units set is_active = true where id = md5('unit:1-101')::uuid;
select pg_temp.as_guard();
select is(pg_temp.scan(), 'granted', 'turning the resident and unit back on restores the pass');
select is((select count(*)::int from public.access_events where deny_reason = 'host_inactive'), 4,
  'every denied scan is logged with its reason');

select * from finish();
rollback;
