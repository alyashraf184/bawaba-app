-- =============================================================================
-- Admin: list the people of the admin's compound with their login email.
--
-- Emails live in Supabase Auth's own table (auth.users), which the API never
-- exposes. This SECURITY DEFINER function reads just what the admin screen
-- needs, and only after checking the caller is an active admin; it returns
-- only people of the caller's compound.
-- =============================================================================

create function public.admin_list_people()
returns table (
  id              uuid,
  full_name       text,
  role            public.user_role,
  unit_id         uuid,
  unit_label      text,
  phone           text,
  status          public.profile_status,
  email           text,
  invite_pending  boolean,
  last_sign_in_at timestamptz,
  created_at      timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  v_me public.profiles := private.require_active_profile();
begin
  if v_me.role <> 'admin' then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  return query
  select p.id, p.full_name, p.role, p.unit_id, u.label, p.phone, p.status,
         au.email::text,
         -- Invited but never accepted: the invite link confirms the email.
         au.email_confirmed_at is null,
         au.last_sign_in_at, p.created_at
    from public.profiles p
    join auth.users au on au.id = p.id
    left join public.units u on u.id = p.unit_id
   where p.compound_id = v_me.compound_id
   order by p.role, p.full_name;
end;
$$;

revoke execute on function public.admin_list_people() from public, anon, authenticated;
grant execute on function public.admin_list_people() to authenticated;

-- =============================================================================
-- Admin: get ready to send an invitation again (invite links expire after an
-- hour). Checks the caller is an active admin of the person's compound and
-- that the invitation is still pending, records the action in the audit log,
-- and returns the email for the app to send the new invite to.
-- =============================================================================
create function public.admin_prepare_invite_resend(p_person_id uuid) returns text
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_me     public.profiles := private.require_active_profile();
  v_email  text;
begin
  if v_me.role <> 'admin' then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select au.email into v_email
    from public.profiles p
    join auth.users au on au.id = p.id
   where p.id = p_person_id and p.compound_id = v_me.compound_id
     and au.email_confirmed_at is null;
  if v_email is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  insert into public.audit_log (compound_id, actor_id, action, target_type, target_id)
  values (v_me.compound_id, v_me.id, 'profiles.invite_resent', 'profiles', p_person_id);
  return v_email;
end;
$$;

revoke execute on function public.admin_prepare_invite_resend(uuid) from public, anon, authenticated;
grant execute on function public.admin_prepare_invite_resend(uuid) to authenticated;
