-- =============================================================================
-- Safer invitations (security review finding).
--
-- Supabase Auth's invite does not fail for an email that was invited before
-- and not yet accepted: it sends the invite again and returns THAT person's
-- login. The app used to treat any failed profile save as "we just made this
-- login" and delete it with the secret key, which could delete someone else's
-- pending login (and, through the cascade, their profile in any compound).
--
-- Two checks, both for active admins only:
-- * admin_email_has_login: before inviting. Any existing login (pending or
--   accepted, any compound) means "email taken", so no invite email goes out
--   and nothing can be deleted.
-- * admin_invite_discardable: before deleting a login after a failed profile
--   save. True only for a login nobody uses: no profile, never confirmed,
--   never signed in, made in the last 10 minutes.
-- =============================================================================

create function public.admin_email_has_login(p_email text) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me public.profiles := private.require_active_profile();
begin
  if v_me.role <> 'admin' then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  -- Supabase Auth stores emails in lower case.
  return exists (select 1 from auth.users where email = lower(btrim(p_email)));
end;
$$;

create function public.admin_invite_discardable(p_user_id uuid) returns boolean
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_me public.profiles := private.require_active_profile();
begin
  if v_me.role <> 'admin' then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return exists (
    select 1 from auth.users au
     where au.id = p_user_id
       and au.email_confirmed_at is null
       and au.last_sign_in_at is null
       and au.created_at > now() - interval '10 minutes'
       and not exists (select 1 from public.profiles p where p.id = au.id)
  );
end;
$$;

revoke execute on function public.admin_email_has_login(text) from public, anon, authenticated;
revoke execute on function public.admin_invite_discardable(uuid) from public, anon, authenticated;
grant execute on function public.admin_email_has_login(text) to authenticated;
grant execute on function public.admin_invite_discardable(uuid) to authenticated;
