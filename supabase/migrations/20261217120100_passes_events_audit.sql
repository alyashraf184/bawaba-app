-- =============================================================================
-- Guard shifts, visitor passes, access events, audit log, Phase 2 placeholders.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- guard_shifts: a guard picks a gate at the start of each shift.
-- The pass checker uses the guard's OPEN shift to know which gate a scan is
-- at, instead of trusting a gate id sent by the phone.
-- ---------------------------------------------------------------------------
create table public.guard_shifts (
  id           uuid primary key default gen_random_uuid(),
  compound_id  uuid not null references public.compounds (id) on delete cascade,
  guard_id     uuid not null references public.profiles (id) on delete cascade,
  gate_id      uuid not null,
  started_at   timestamptz not null default now(),
  ended_at     timestamptz,
  foreign key (gate_id, compound_id) references public.gates (id, compound_id),
  check (ended_at is null or ended_at >= started_at)
);

-- At most one open shift per guard.
create unique index guard_shifts_one_open_idx on public.guard_shifts (guard_id) where ended_at is null;
create index guard_shifts_compound_idx on public.guard_shifts (compound_id, started_at desc);

-- ---------------------------------------------------------------------------
-- visitor_passes
-- * token_hash: SHA-256 of the secret token in the QR link. The raw token is
--   never stored, so a database leak cannot be turned into working passes.
-- * short_code: 6-digit fallback code, unique among ACTIVE passes per compound.
-- * status 'expired' is set lazily (by the pass functions); the checker always
--   compares times itself, so a stale 'active' status can never let anyone in.
-- * max_uses: only for multi-use passes; null means unlimited inside the window.
-- ---------------------------------------------------------------------------
create table public.visitor_passes (
  id             uuid primary key default gen_random_uuid(),
  compound_id    uuid not null references public.compounds (id) on delete cascade,
  unit_id        uuid not null,
  created_by     uuid references public.profiles (id) on delete set null,
  visitor_name   text not null check (length(btrim(visitor_name)) between 1 and 100),
  visitor_phone  text check (visitor_phone ~ '^\+?[0-9]{7,15}$'),
  note           text check (length(note) <= 200),
  pass_type      public.pass_type not null,
  valid_from     timestamptz not null,
  valid_until    timestamptz not null,
  max_uses       integer check (max_uses between 1 and 100),
  uses_count     integer not null default 0 check (uses_count >= 0),
  status         public.pass_status not null default 'active',
  token_hash     bytea not null unique check (length(token_hash) = 32),
  short_code     text not null check (short_code ~ '^[0-9]{6}$'),
  created_at     timestamptz not null default now(),
  revoked_at     timestamptz,
  revoked_by     uuid references public.profiles (id) on delete set null,
  foreign key (unit_id, compound_id) references public.units (id, compound_id),
  unique (id, compound_id),
  check (valid_until > valid_from),
  check (pass_type = 'multi' or max_uses is null),
  check ((status = 'revoked') = (revoked_at is not null))
);

create unique index visitor_passes_active_code_idx
  on public.visitor_passes (compound_id, short_code) where status = 'active';
create index visitor_passes_unit_idx on public.visitor_passes (unit_id, created_at desc);
create index visitor_passes_compound_idx on public.visitor_passes (compound_id, created_at desc);
create index visitor_passes_active_until_idx
  on public.visitor_passes (compound_id, valid_until) where status = 'active';

-- ---------------------------------------------------------------------------
-- Phase 2 placeholders (tables only; no features use them yet).
-- ---------------------------------------------------------------------------

-- TODO(phase2): residents' cars with UHF RFID windshield tags.
create table public.vehicles (
  id            uuid primary key default gen_random_uuid(),
  compound_id   uuid not null references public.compounds (id) on delete cascade,
  unit_id       uuid not null,
  plate_number  text not null check (length(btrim(plate_number)) between 1 and 20),
  rfid_tag_id   text unique,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  foreign key (unit_id, compound_id) references public.units (id, compound_id),
  unique (id, compound_id)
);

-- TODO(phase2): RFID readers at gates. They authenticate with an API key whose
-- SHA-256 hash is stored here (never the key itself).
create table public.gate_devices (
  id            uuid primary key default gen_random_uuid(),
  compound_id   uuid not null references public.compounds (id) on delete cascade,
  gate_id       uuid not null,
  name          text not null check (length(btrim(name)) between 1 and 50),
  api_key_hash  bytea not null unique check (length(api_key_hash) = 32),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz,
  foreign key (gate_id, compound_id) references public.gates (id, compound_id)
);

-- ---------------------------------------------------------------------------
-- access_events: one row per scan attempt (granted or denied).
-- unit_id is copied from the pass so residents can see their visitors' entries
-- with a simple security rule. Rows are written only by the pass checker.
-- ---------------------------------------------------------------------------
create table public.access_events (
  id           uuid primary key default gen_random_uuid(),
  compound_id  uuid not null references public.compounds (id) on delete cascade,
  gate_id      uuid not null,
  guard_id     uuid references public.profiles (id) on delete set null,
  pass_id      uuid,
  unit_id      uuid,
  vehicle_id   uuid,
  method       public.access_method not null,
  result       public.access_result not null,
  deny_reason  public.deny_reason,
  scanned_at   timestamptz not null default now(),
  foreign key (gate_id, compound_id) references public.gates (id, compound_id),
  foreign key (pass_id, compound_id) references public.visitor_passes (id, compound_id) on delete set null (pass_id),
  foreign key (unit_id, compound_id) references public.units (id, compound_id) on delete set null (unit_id),
  foreign key (vehicle_id, compound_id) references public.vehicles (id, compound_id) on delete set null (vehicle_id),
  check ((result = 'denied') = (deny_reason is not null))
);

create index access_events_compound_idx on public.access_events (compound_id, scanned_at desc);
create index access_events_unit_idx on public.access_events (unit_id, scanned_at desc);
create index access_events_guard_idx on public.access_events (guard_id, scanned_at desc);
create index access_events_pass_idx on public.access_events (pass_id);

-- ---------------------------------------------------------------------------
-- audit_log: append-only record of admin actions and pass revokes.
-- Nobody gets UPDATE or DELETE on it (see the RLS migration).
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id           bigint generated always as identity primary key,
  compound_id  uuid not null references public.compounds (id) on delete cascade,
  actor_id     uuid references public.profiles (id) on delete set null,
  action       text not null,
  target_type  text not null,
  target_id    uuid,
  metadata     jsonb not null default '{}',
  created_at   timestamptz not null default now()
);

create index audit_log_compound_idx on public.audit_log (compound_id, created_at desc);
