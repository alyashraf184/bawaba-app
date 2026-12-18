-- =============================================================================
-- An open shift always means "this guard can check passes at this gate".
--
-- Switching off a gate, or disabling a guard, now ends their open shifts in
-- the same transaction. Before, such shifts stayed open, so every screen had
-- to filter them out itself (and the admin overview still listed them).
-- =============================================================================

create function private.end_shifts_at_inactive_gate() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.guard_shifts set ended_at = now()
   where gate_id = new.id and ended_at is null;
  return null;
end;
$$;

create trigger gates_end_shifts
  after update of is_active on public.gates
  for each row when (old.is_active and not new.is_active)
  execute function private.end_shifts_at_inactive_gate();

create function private.end_shifts_of_disabled_guard() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.guard_shifts set ended_at = now()
   where guard_id = new.id and ended_at is null;
  return null;
end;
$$;

create trigger profiles_end_shifts
  after update of status on public.profiles
  for each row when (old.status = 'active' and new.status <> 'active')
  execute function private.end_shifts_of_disabled_guard();

revoke execute on function private.end_shifts_at_inactive_gate(), private.end_shifts_of_disabled_guard()
  from public, anon, authenticated;

-- Shifts left open by gates or guards switched off before this migration.
update public.guard_shifts s set ended_at = now()
 where s.ended_at is null
   and (exists (select 1 from public.gates g where g.id = s.gate_id and not g.is_active)
        or exists (select 1 from public.profiles p where p.id = s.guard_id and p.status <> 'active'));
