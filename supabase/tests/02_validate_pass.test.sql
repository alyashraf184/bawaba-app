-- =============================================================================
-- The pass checker (validate_pass) and its rule (pass_deny_reason).
-- Seed passes: see supabase/seed.sql. Tokens are rpad('<name>', 43, 'x').
-- Two simultaneous scans can't be tested here (one connection); that test is
-- in tests/integration/concurrent-scan.test.ts.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(41);

-- ---------------------------------------------------------------------------
-- The rule itself, case by case (no database tables involved).
-- Arguments: status, type, valid_from, valid_until, max_uses, uses_count, now
-- ---------------------------------------------------------------------------
select is(private.pass_deny_reason('active', 'single', '2026-01-01', '2026-01-02', null, 0, '2026-01-01 12:00'),
  null, 'rule: active single pass inside its window is allowed');
select is(private.pass_deny_reason('active', 'single', '2026-01-01', '2026-01-02', null, 1, '2026-01-01 12:00'),
  'used', 'rule: single pass with one use is used');
select is(private.pass_deny_reason('active', 'multi', '2026-01-01', '2026-01-02', 3, 2, '2026-01-01 12:00'),
  null, 'rule: multi pass below its limit is allowed');
select is(private.pass_deny_reason('active', 'multi', '2026-01-01', '2026-01-02', 3, 3, '2026-01-01 12:00'),
  'used', 'rule: multi pass at its limit is used');
select is(private.pass_deny_reason('active', 'multi', '2026-01-01', '2026-01-02', null, 50, '2026-01-01 12:00'),
  null, 'rule: multi pass without a limit keeps working inside its window');
select is(private.pass_deny_reason('active', 'single', '2026-01-01', '2026-01-02', null, 0, '2025-12-31 23:59'),
  'not_yet_valid', 'rule: before valid_from is not yet valid');
select is(private.pass_deny_reason('active', 'single', '2026-01-01', '2026-01-02', null, 0, '2026-01-02'),
  'expired', 'rule: exactly at valid_until is expired');
select is(private.pass_deny_reason('revoked', 'single', '2026-01-01', '2026-01-02', null, 0, '2026-01-01 12:00'),
  'revoked', 'rule: revoked beats everything');
select is(private.pass_deny_reason('expired', 'single', '2026-01-01', '2026-01-02', null, 0, '2026-01-01 12:00'),
  'expired', 'rule: status expired is expired');
select is(private.pass_deny_reason('used', 'multi', '2026-01-01', '2026-01-02', null, 0, '2026-01-01 12:00'),
  'used', 'rule: status used is used');

-- ---------------------------------------------------------------------------
-- Scanning as guard 1 (on shift at Gate 1)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000021","role":"authenticated"}';

select is((select result::text || ' ' || visitor_name || ' ' || unit_label
             from public.validate_pass(p_token => rpad('seed-active-single', 43, 'x'))),
  'granted Sara Visitor Villa 1', 'QR: valid single pass is GRANTED with visitor and unit');
select is((select deny_reason::text from public.validate_pass(p_token => rpad('seed-active-single', 43, 'x'))),
  'used', 'QR: the same single pass a second time is DENIED (used)');

select is((select result::text || ' ' || uses_count from public.validate_pass(p_code => '100002')),
  'granted 2', 'code: multi pass entry 2 of 3 is granted');
select is((select result::text || ' ' || uses_count from public.validate_pass(p_code => '100002')),
  'granted 3', 'code: multi pass entry 3 of 3 is granted');
select is((select deny_reason::text from public.validate_pass(p_code => '100002')),
  'used', 'code: multi pass entry 4 of 3 is denied (used)');

select is((select deny_reason::text from public.validate_pass(p_code => '100003')),
  'not_yet_valid', 'pass that starts tomorrow is denied (not yet valid)');
select is((select deny_reason::text from public.validate_pass(p_token => rpad('seed-expired-active', 43, 'x'))),
  'expired', 'pass whose time ran out is denied (expired) even though its status still said active');
select is((select deny_reason::text from public.validate_pass(p_token => rpad('seed-revoked', 43, 'x'))),
  'revoked', 'revoked pass is denied (revoked)');
select is((select deny_reason::text from public.validate_pass(p_token => rpad('never-issued', 43, 'x'))),
  'unknown', 'well-formed but unknown token is denied (unknown)');
select is((select deny_reason::text from public.validate_pass(p_token => 'not a token')),
  'unknown', 'malformed token is denied (unknown)');
select is((select deny_reason::text || ' ' || coalesce(visitor_name, '-') from public.validate_pass(p_code => '12345')),
  'unknown -', 'malformed code is denied and reveals nothing');

select throws_ok($$select * from public.validate_pass(p_token => 'a', p_code => '123456')$$,
  '22023', 'invalid_input', 'token AND code at once is rejected');
select throws_ok($$select * from public.validate_pass()$$,
  '22023', 'invalid_input', 'neither token nor code is rejected');
reset role;

-- Effects, checked as the database owner.
select is((select status::text from public.visitor_passes where id = 'd0000000-0000-4000-8000-000000000001'),
  'used', 'the single pass is now marked used');
select is((select status::text from public.visitor_passes where id = 'd0000000-0000-4000-8000-000000000004'),
  'expired', 'the timed-out pass is now marked expired');
select is((select count(*)::int from public.access_events
            where guard_id = 'c0000000-0000-4000-8000-000000000021'
              and gate_id = 'b0000000-0000-4000-8000-000000000001'
              and scanned_at = now()), 11,
  'every scan above (granted or denied) was logged at Gate 1');

-- ---------------------------------------------------------------------------
-- Shifts decide the gate
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000021","role":"authenticated"}';
select lives_ok($$select public.end_shift()$$, 'a guard can end their shift');
select throws_ok($$select * from public.validate_pass(p_code => '100001')$$,
  '55000', 'no_active_shift', 'a guard with no open shift cannot scan');
select lives_ok($$select public.start_shift('b0000000-0000-4000-8000-000000000002')$$, 'a guard can pick Gate 2 for a new shift');
select lives_ok($$select * from public.validate_pass(p_code => '100003')$$, 'scanning at Gate 2 works');
reset role;
select is((select count(*)::int from public.access_events
            where guard_id = 'c0000000-0000-4000-8000-000000000021'
              and gate_id = 'b0000000-0000-4000-8000-000000000002'), 1,
  'after picking Gate 2, the scan is logged at Gate 2');

-- ---------------------------------------------------------------------------
-- Guessing 6-digit codes is rate limited (guard 2, at Gate 2)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000022","role":"authenticated"}';
select lives_ok($$select public.validate_pass(p_code => code) from (values ('900001'), ('900002'), ('900003'), ('900004')) v(code)$$,
  'four wrong codes in a row');
select is((select deny_reason::text from public.validate_pass(p_code => '900005')),
  'unknown', 'the 5th wrong code is still just unknown');
select is((select deny_reason::text from public.validate_pass(p_code => '100001')),
  'rate_limited', 'after 5 wrong codes, even a real code is refused for a while');
select is((select deny_reason::text from public.validate_pass(p_token => rpad('seed-revoked', 43, 'x'))),
  'revoked', 'QR scanning still works while codes are locked');
reset role;

-- ---------------------------------------------------------------------------
-- Only active guards may scan
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000011","role":"authenticated"}';
select throws_ok($$select * from public.validate_pass(p_code => '100001')$$,
  '42501', 'not_authorized', 'a resident cannot use the pass checker');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000001","role":"authenticated"}';
select throws_ok($$select * from public.validate_pass(p_code => '100001')$$,
  '42501', 'not_authorized', 'an admin cannot use the pass checker');
reset role;

update public.profiles set status = 'disabled' where id = 'c0000000-0000-4000-8000-000000000023';
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-4000-8000-000000000023","role":"authenticated"}';
select throws_ok($$select * from public.validate_pass(p_code => '100001')$$,
  '42501', 'not_authorized', 'a disabled guard cannot scan');
reset role;

set local role anon;
select throws_ok($$select * from public.validate_pass(p_code => '100001')$$,
  '42501', 'permission denied for function validate_pass', 'a logged-out user cannot scan');
reset role;

-- ---------------------------------------------------------------------------
-- A guard from another compound cannot let in Demo's visitors
-- ---------------------------------------------------------------------------
insert into public.compounds (id, name) values ('e0000000-0000-4000-8000-000000000001', 'Other');
insert into public.gates (id, compound_id, name)
  values ('e0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000001', 'Other Gate');
insert into auth.users (id, email) values ('e0000000-0000-4000-8000-000000000003', 'guard@other.test');
insert into public.profiles (id, compound_id, role, full_name)
  values ('e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000001', 'guard', 'Other Guard');
insert into public.guard_shifts (compound_id, guard_id, gate_id)
  values ('e0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000002');

set local role authenticated;
set local request.jwt.claims = '{"sub":"e0000000-0000-4000-8000-000000000003","role":"authenticated"}';
select is((select deny_reason::text from public.validate_pass(p_token => rpad('seed-not-yet-valid', 43, 'x'))),
  'unknown', 'another compound''s guard sees an Demo pass as unknown');
select throws_ok($$select public.start_shift('b0000000-0000-4000-8000-000000000001')$$,
  'P0002', 'gate_not_found', 'a guard cannot start a shift at another compound''s gate');
reset role;

select * from finish();
rollback;
