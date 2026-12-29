-- Opens the account of the very first super admin, by email address. Run once by the owner of the database: npm run live -- admin
-- Nobody gets a password from here. The person opens "Forgot your password?" and chooses their own from the link in the email.
create function private.open_first_super_admin(p_email text, p_name text) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(p_email));
  v_name text := coalesce(nullif(left(btrim(p_name), 80), ''), 'Super admin');
  v_id uuid := gen_random_uuid();
begin
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then raise exception 'Enter a valid email address.'; end if;
  if exists (select 1 from public.user_roles r where r.role = 'super_admin') then raise exception 'A super admin already exists. Use an invite instead.'; end if;
  if not exists (select 1 from auth.users u where lower(u.email) = v_email) then
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, extensions.crypt(encode(extensions.gen_random_bytes(32), 'hex'), extensions.gen_salt('bf', 10)), now(), '', '', '', '',
      '{"provider": "email", "providers": ["email"]}', jsonb_build_object('full_name', v_name, 'email_verified', true), now(), now());
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (v_id::text, v_id, jsonb_build_object('sub', v_id, 'email', v_email, 'email_verified', true, 'phone_verified', false), 'email', null, now(), now());
  end if;
  return private.make_first_super_admin(v_email);
end $$;
revoke all on function private.open_first_super_admin(text, text) from public, anon, authenticated;
