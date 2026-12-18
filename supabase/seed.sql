-- =============================================================================
-- LOCAL DEVELOPMENT SAMPLE DATA. Runs only on `npx supabase db reset` against
-- the local database. NEVER run this against a real (cloud) database: every
-- account below shares one publicly known password.
--
-- Accounts (password for all: Bawaba-dev-2026)
--   admin@demo.test       admin
--   resident1@demo.test   resident, unit 1-101
--   resident2@demo.test   resident, unit 1-201
--   resident3@demo.test   resident, unit 2-101
--   guard1@demo.test      guard, on shift at Gate 1
--   guard2@demo.test      guard, on shift at Gate 2
--   guard3@demo.test      guard, on shift at Gate 3
--
-- Sample pass link tokens are rpad('<name>', 43, 'x'). Example: the active
-- single-use pass's token is 'seed-active-single' padded with 'x' to 43 chars.
--
-- Fixed ids (easy to recognise in Studio and in tests):
--   a...  compound   b...  gates   c...  users   d...  passes
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Compound, gates, units
-- ---------------------------------------------------------------------------
insert into public.compounds (id, name) values
  ('a0000000-0000-4000-8000-000000000001', 'Demo');

insert into public.gates (id, compound_id, name) values
  ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'Gate 1'),
  ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'Gate 2'),
  ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'Gate 3');

-- 480 units: buildings 1-120 with 4 floors, one unit per floor,
-- named building-floor (building 52, first floor = 52-101; see floorUnitLabels).
-- Ids are derived from the label so they are the same after every reset.
insert into public.units (id, compound_id, label)
select md5('unit:' || label)::uuid, 'a0000000-0000-4000-8000-000000000001', label
from (
  select b || '-' || f || '01' as label
  from generate_series(1, 120) b, generate_series(1, 4) f
) labels;

-- ---------------------------------------------------------------------------
-- Login accounts (auth.users + auth.identities are Supabase Auth's tables)
-- ---------------------------------------------------------------------------
with accounts (id, email) as (
  values
    ('c0000000-0000-4000-8000-000000000001'::uuid, 'admin@demo.test'),
    ('c0000000-0000-4000-8000-000000000011'::uuid, 'resident1@demo.test'),
    ('c0000000-0000-4000-8000-000000000012'::uuid, 'resident2@demo.test'),
    ('c0000000-0000-4000-8000-000000000013'::uuid, 'resident3@demo.test'),
    ('c0000000-0000-4000-8000-000000000021'::uuid, 'guard1@demo.test'),
    ('c0000000-0000-4000-8000-000000000022'::uuid, 'guard2@demo.test'),
    ('c0000000-0000-4000-8000-000000000023'::uuid, 'guard3@demo.test')
), new_users as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  )
  select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
         extensions.crypt('Bawaba-dev-2026', extensions.gen_salt('bf')), now(),
         '{"provider":"email","providers":["email"]}', '{}', now(), now(),
         '', '', '', '', '', '', '', ''
  from accounts
  returning id, email
)
insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select id::text, id, jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
       'email', now(), now(), now()
from new_users;

insert into public.profiles (id, compound_id, role, unit_id, full_name, phone) values
  ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'admin',    null,                      'Mona Admin',     null),
  ('c0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000001', 'resident', md5('unit:1-101')::uuid, 'Karim Resident', '+201000000011'),
  ('c0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000001', 'resident', md5('unit:1-201')::uuid, 'Laila Resident', '+201000000012'),
  ('c0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000001', 'resident', md5('unit:2-101')::uuid,   'Omar Resident',  '+201000000013'),
  ('c0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000001', 'guard',    null,                      'Hassan Guard',   null),
  ('c0000000-0000-4000-8000-000000000022', 'a0000000-0000-4000-8000-000000000001', 'guard',    null,                      'Youssef Guard',  null),
  ('c0000000-0000-4000-8000-000000000023', 'a0000000-0000-4000-8000-000000000001', 'guard',    null,                      'Ahmed Guard',    null);

-- Each guard is on shift at "their" gate.
insert into public.guard_shifts (compound_id, guard_id, gate_id) values
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000021', 'b0000000-0000-4000-8000-000000000001'),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000022', 'b0000000-0000-4000-8000-000000000002'),
  ('a0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000023', 'b0000000-0000-4000-8000-000000000003');

-- ---------------------------------------------------------------------------
-- Visitor passes, one per interesting state (all for unit 1-101 unless noted).
-- Inserted directly (not via create_pass) so tokens and codes are predictable.
-- ---------------------------------------------------------------------------
insert into public.visitor_passes (
  id, compound_id, unit_id, created_by, visitor_name, visitor_phone, note, pass_type,
  valid_from, valid_until, max_uses, uses_count, status, token_hash, short_code, revoked_at, revoked_by
)
select v.id::uuid, 'a0000000-0000-4000-8000-000000000001', md5('unit:' || v.unit)::uuid, v.created_by::uuid,
       v.visitor_name, v.visitor_phone, v.note, v.pass_type::public.pass_type,
       now() + v.from_offset, now() + v.until_offset, v.max_uses, v.uses_count,
       v.status::public.pass_status, private.hash_token(rpad(v.token_name, 43, 'x')), v.short_code,
       case when v.status = 'revoked' then now() - interval '2 hours' end,
       case when v.status = 'revoked' then v.created_by::uuid end
from (values
  -- Can be used right now, once.
  ('d0000000-0000-4000-8000-000000000001', '1-101', 'c0000000-0000-4000-8000-000000000011', 'Sara Visitor',   '+201111111111', 'family',   'single', interval '-1 hour',  interval '1 day',   null::int, 0, 'active',  'seed-active-single',  '100001'),
  -- Multi-use: up to 3 entries, 1 already used.
  ('d0000000-0000-4000-8000-000000000002', '1-101', 'c0000000-0000-4000-8000-000000000011', 'Ali Cleaner',    null,            'cleaning', 'multi',  interval '-1 day',   interval '7 days',  3,         1, 'active',  'seed-active-multi',   '100002'),
  -- Starts tomorrow.
  ('d0000000-0000-4000-8000-000000000003', '1-201', 'c0000000-0000-4000-8000-000000000012', 'Nour Friend',    null,            null,       'single', interval '1 day',    interval '2 days',  null,      0, 'active',  'seed-not-yet-valid',  '100003'),
  -- Time is over but nobody has marked it expired yet (tests lazy expiry).
  ('d0000000-0000-4000-8000-000000000004', '1-101', 'c0000000-0000-4000-8000-000000000011', 'Tarek Delivery', null,            'delivery', 'single', interval '-3 days',  interval '-1 day',  null,      0, 'active',  'seed-expired-active', '100004'),
  -- Already used once.
  ('d0000000-0000-4000-8000-000000000005', '1-101', 'c0000000-0000-4000-8000-000000000011', 'Hana Guest',     null,            null,       'single', interval '-1 day',   interval '1 day',   null,      1, 'used',    'seed-used',           '100005'),
  -- Revoked by the resident.
  ('d0000000-0000-4000-8000-000000000006', '2-101',   'c0000000-0000-4000-8000-000000000013', 'Mostafa Plumber',null,            'repair',   'single', interval '-1 hour',  interval '1 day',   null,      0, 'revoked', 'seed-revoked',        '100006'),
  -- Expired and already marked as such.
  ('d0000000-0000-4000-8000-000000000007', '1-201', 'c0000000-0000-4000-8000-000000000012', 'Rania Visitor',  null,            null,       'single', interval '-10 days', interval '-9 days', null,      0, 'expired', 'seed-expired',        '100007')
) as v (id, unit, created_by, visitor_name, visitor_phone, note, pass_type, from_offset, until_offset,
        max_uses, uses_count, status, token_name, short_code);

-- A pass from long ago, already cleaned by the nightly retention job: no name,
-- phone or note, and its token hash is random (no link finds it).
insert into public.visitor_passes (
  id, compound_id, unit_id, created_by, visitor_name, pass_type, valid_from, valid_until,
  uses_count, status, token_hash, short_code, created_at, anonymized_at
) values (
  'd0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000001', md5('unit:1-101')::uuid,
  'c0000000-0000-4000-8000-000000000011', null, 'single', now() - interval '100 days', now() - interval '99 days',
  1, 'used', extensions.gen_random_bytes(32), '100008', now() - interval '100 days', now() - interval '8 days'
);

-- Entry history matching the passes above.
insert into public.access_events (compound_id, gate_id, guard_id, pass_id, unit_id, method, result, deny_reason, scanned_at) values
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000021',
   'd0000000-0000-4000-8000-000000000005', md5('unit:1-101')::uuid, 'qr', 'granted', null, now() - interval '3 hours'),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000022',
   'd0000000-0000-4000-8000-000000000002', md5('unit:1-101')::uuid, 'code', 'granted', null, now() - interval '20 hours'),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000021',
   'd0000000-0000-4000-8000-000000000006', md5('unit:2-101')::uuid, 'qr', 'denied', 'revoked', now() - interval '1 hour'),
  ('a0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000023',
   'd0000000-0000-4000-8000-000000000008', md5('unit:1-101')::uuid, 'code', 'granted', null, now() - interval '100 days');
