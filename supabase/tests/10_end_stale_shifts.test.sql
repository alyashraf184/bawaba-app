-- =============================================================================
-- An open shift always means "can check passes here": switching off a gate or
-- disabling a guard ends their open shifts. Seed: guards 1-3 on shift at
-- gates 1-3.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

create function pg_temp.open_shift(p_guard uuid) returns boolean language sql as $$
  select exists (select 1 from public.guard_shifts where guard_id = p_guard and ended_at is null)
$$;

-- As the admin, with their own client (RLS applies), like the app does.
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}';

update public.gates set name = 'Gate 1 (north)' where id = 'b0000000-0000-4000-8000-000000000001';
select ok(pg_temp.open_shift('c0000000-0000-4000-8000-000000000021'), 'renaming a gate keeps its shifts open');

update public.gates set is_active = false where id = 'b0000000-0000-4000-8000-000000000001';
select ok(not pg_temp.open_shift('c0000000-0000-4000-8000-000000000021'),
  'switching off a gate ends the shift there');
select ok(pg_temp.open_shift('c0000000-0000-4000-8000-000000000022'), 'shifts at other gates stay open');

update public.profiles set status = 'disabled' where id = 'c0000000-0000-4000-8000-000000000022';
select ok(not pg_temp.open_shift('c0000000-0000-4000-8000-000000000022'),
  'disabling a guard ends their shift');

update public.profiles set full_name = 'Ahmed G.' where id = 'c0000000-0000-4000-8000-000000000023';
select ok(pg_temp.open_shift('c0000000-0000-4000-8000-000000000023'), 'other profile edits change nothing');

select * from finish();
rollback;
