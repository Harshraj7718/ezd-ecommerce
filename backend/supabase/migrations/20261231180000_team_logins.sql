-- A super admin opens the accounts of admins and core developers, with an email address and a password.
-- The password is stored the way the sign-in service stores it. It is never written to the activity log.

-- The same rule as in config.jsonc
create function private.check_password(p text) returns void language plpgsql immutable set search_path = '' as $$
begin
  if p is null or char_length(p) < 10 or octet_length(p) > 72 or p !~ '[A-Za-z]' or p !~ '[0-9]' then raise exception 'Use 10 to 72 characters, with a letter and a number.'; end if;
end $$;

create function public.create_login(p_name text, p_email text, p_role public.app_role, p_password text, p_powers text[] default '{orders,reviews,support}') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(p_name);
  v_email text := lower(btrim(p_email));
  v_id uuid := gen_random_uuid();
begin
  perform private.need('super_admin');
  if v_name is null or char_length(v_name) not between 1 and 80 then raise exception 'Enter a name, up to 80 characters.'; end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then raise exception 'Enter a valid email address.'; end if;
  if p_role is null or p_role not in ('admin', 'developer') then raise exception 'Choose Admin or Core developer.'; end if;
  if p_role = 'admin' then perform private.check_powers(p_powers); end if;
  perform private.check_password(p_password);
  -- Never touch an account that is already there: its password belongs to the person who opened it.
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then raise exception 'This email already has an account. Use another email address, or send an invite link.'; end if;
  begin
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), now(), '', '', '', '',
      '{"provider": "email", "providers": ["email"]}', jsonb_build_object('full_name', v_name, 'email_verified', true), now(), now());
  exception when unique_violation then raise exception 'This email already has an account. Use another email address, or send an invite link.';
  end;
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id::text, v_id, jsonb_build_object('sub', v_id, 'email', v_email, 'email_verified', true, 'phone_verified', false), 'email', null, now(), now());
  insert into public.user_roles (user_id, role, powers, granted_by) values (v_id, p_role, case when p_role = 'admin' then p_powers else '{orders,reviews,support}' end, auth.uid());
  -- The account is open now, so an older link for the same address has no use left.
  update public.team_invites i set cancelled_at = now() where i.email = v_email and i.accepted_at is null and i.cancelled_at is null;
  perform private.log('owner', 'login_created', auth.uid(), v_id, jsonb_build_object('role', p_role));
  return v_id;
end $$;

-- For someone who forgot the password. Their phone code stays, so a new password alone does not open the dashboard.
create function public.set_team_password(p_user uuid, p_password text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  perform private.check_password(p_password);
  if not exists (select 1 from public.user_roles r where r.user_id = p_user and r.role in ('admin', 'developer')) or exists (select 1 from public.user_roles r where r.user_id = p_user and r.role in ('super_admin', 'builder')) then
    raise exception 'You can set a password only for admins and core developers.';
  end if;
  update auth.users u set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf', 10)), recovery_token = '', updated_at = now() where u.id = p_user;
  delete from auth.sessions s where s.user_id = p_user;
  perform private.log('owner', 'password_set', auth.uid(), p_user);
end $$;

revoke all on function private.check_password(text), public.create_login(text, text, public.app_role, text, text[]), public.set_team_password(uuid, text) from public, anon, authenticated;
grant execute on function public.create_login(text, text, public.app_role, text, text[]), public.set_team_password(uuid, text) to authenticated;
