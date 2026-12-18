-- =============================================================================
-- Sign-in throttle: limits per email and per IP, reset on success, and only
-- the server (service_role) may use it.
-- =============================================================================
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

set local role service_role;

-- Six tries for one email are allowed, the seventh must wait.
select is(
  (select array_agg(public.sign_in_begin('Victim@Demo.test ', '10.0.0.' || n) order by n)
     from generate_series(1, 6) n),
  array[0, 0, 0, 0, 0, 0], 'six attempts per email are allowed (from any IP)');
select cmp_ok(public.sign_in_begin('victim@demo.test', '10.0.0.99'), '>', 0,
  'the seventh must wait, whatever its IP or letter case');
select cmp_ok(public.sign_in_begin('victim@demo.test', '10.0.0.99'), '<=', 900,
  'the wait is at most 15 minutes');
reset role;
select is((select count(*)::int from private.sign_in_failures), 6,
  'a refused attempt is not recorded');
set local role service_role;
select is(public.sign_in_begin('someone.else@demo.test', '10.0.0.1'), 0,
  'other emails are not affected');

-- Old failures leave the window.
reset role;
update private.sign_in_failures set failed_at = now() - interval '16 minutes';
set local role service_role;
select is(public.sign_in_begin('victim@demo.test', '10.0.0.1'), 0,
  'failures older than 15 minutes no longer count');

-- A correct password clears the email's record.
select public.sign_in_begin('victim@demo.test', '10.0.0.1') from generate_series(1, 5);
select public.sign_in_succeeded('VICTIM@demo.test');
reset role;
select is((select count(*)::int from private.sign_in_failures
            where email_hash = private.sign_in_hash('victim@demo.test')), 0,
  'success forgets the email''s failures');

-- Thirty tries from one IP across many emails, then that IP must wait.
reset role;
delete from private.sign_in_failures;
set local role service_role;
select is(
  (select count(*)::int from generate_series(1, 30) n
    where public.sign_in_begin('user' || n || '@demo.test', '203.0.113.7') = 0),
  30, 'thirty attempts per IP are allowed');
select cmp_ok(public.sign_in_begin('fresh@demo.test', '203.0.113.7'), '>', 0,
  'the 31st from that IP must wait, even for a new email');
select is(public.sign_in_begin('fresh@demo.test', ''), 0,
  'an unknown IP is limited only per email');
select throws_ok('select count(*) from private.sign_in_failures', '42501', null,
  'even the server cannot read the records directly');

-- Only hashes are stored.
reset role;
select is(
  (select array_agg(column_name::text order by column_name) from information_schema.columns
    where table_schema = 'private' and table_name = 'sign_in_failures'),
  array['email_hash', 'failed_at', 'id', 'ip_hash'], 'only hashes are stored, never an email or IP');

reset role;
set local role authenticated;
select throws_ok($$select public.sign_in_succeeded('victim@demo.test')$$, '42501', null,
  'signed-in users cannot clear a record');
set local role anon;
select throws_ok($$select public.sign_in_begin('victim@demo.test', '1.2.3.4')$$, '42501', null,
  'browsers cannot call the throttle');

select * from finish();
rollback;
