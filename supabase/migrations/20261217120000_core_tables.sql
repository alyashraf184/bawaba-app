-- =============================================================================
-- Core tables: compounds, gates, units, profiles.
--
-- Design notes
-- * Every table has compound_id so one database can serve many compounds later.
-- * "Composite" foreign keys like (unit_id, compound_id) -> units(id, compound_id)
--   make it IMPOSSIBLE to link a row to a unit/gate of a different compound,
--   even by mistake. The database itself refuses.
-- * Status/role values are Postgres enums: the DB rejects any other value, and
--   the generated TypeScript types get exact unions ('admin' | 'resident' | ...).
-- =============================================================================

-- SECURITY: By default Supabase lets the `anon` (logged-out) and `authenticated`
-- roles do anything on new tables and run any new function; only RLS stands in
-- the way. We switch that off so nothing is reachable unless granted explicitly.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Helpers that RLS policies use live in a schema the API does not expose.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('admin', 'resident', 'guard');
create type public.profile_status as enum ('active', 'disabled');
create type public.pass_type as enum ('single', 'multi');
create type public.pass_status as enum ('active', 'revoked', 'used', 'expired');
create type public.access_method as enum ('qr', 'code', 'manual', 'rfid');
create type public.access_result as enum ('granted', 'denied');
create type public.deny_reason as enum (
  'expired', 'revoked', 'used', 'not_yet_valid', 'unknown', 'rate_limited'
);

-- ---------------------------------------------------------------------------
-- Generic updated_at trigger
-- ---------------------------------------------------------------------------
create function private.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- compounds
-- Settings are typed columns (not a free-form jsonb) so the database can check
-- them and the pass functions can rely on them.
-- ---------------------------------------------------------------------------
create table public.compounds (
  id                      uuid primary key default gen_random_uuid(),
  name                    text not null check (length(btrim(name)) between 1 and 100),
  time_zone               text not null default 'Africa/Cairo',
  max_pass_duration_days  integer not null default 30 check (max_pass_duration_days between 1 and 365),
  retention_days          integer not null default 90 check (retention_days between 7 and 3650),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create trigger compounds_updated_at before update on public.compounds
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- gates
-- ---------------------------------------------------------------------------
create table public.gates (
  id           uuid primary key default gen_random_uuid(),
  compound_id  uuid not null references public.compounds (id) on delete cascade,
  name         text not null check (length(btrim(name)) between 1 and 50),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (compound_id, name),
  unique (id, compound_id) -- target for composite foreign keys
);

create trigger gates_updated_at before update on public.gates
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- units
-- ---------------------------------------------------------------------------
create table public.units (
  id           uuid primary key default gen_random_uuid(),
  compound_id  uuid not null references public.compounds (id) on delete cascade,
  label        text not null check (length(btrim(label)) between 1 and 50),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (compound_id, label),
  unique (id, compound_id)
);

create trigger units_updated_at before update on public.units
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- profiles: one row per login account (auth.users), with role and compound.
-- Guards have no fixed gate: they pick one per shift (see guard_shifts).
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  compound_id  uuid not null references public.compounds (id) on delete cascade,
  role         public.user_role not null,
  unit_id      uuid,
  full_name    text not null check (length(btrim(full_name)) between 1 and 100),
  phone        text check (phone ~ '^\+?[0-9]{7,15}$'),
  status       public.profile_status not null default 'active',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  foreign key (unit_id, compound_id) references public.units (id, compound_id),
  -- Residents must have a unit; admins and guards must not.
  constraint profiles_unit_matches_role check ((role = 'resident') = (unit_id is not null))
);

create index profiles_compound_idx on public.profiles (compound_id);
create index profiles_unit_idx on public.profiles (unit_id);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
