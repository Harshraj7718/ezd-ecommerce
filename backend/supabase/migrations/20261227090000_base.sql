-- Step 1, the base: people, roles, team invites and the activity log.
--
-- How access works:
--   * No table can be read or changed directly from outside. Every request goes through a function
--     in the public schema, and each function checks who is asking.
--   * Everyone who signs up is a client. Other roles are rows in user_roles.
--   * Team roles (admin, super_admin, developer) count only in a session that has passed the 6-digit
--     phone code and was used in the last 30 minutes. This is checked here, not only on the screen.

create schema private;
revoke all on schema private from public, anon, authenticated;

alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

create type public.app_role as enum ('builder', 'admin', 'super_admin', 'developer');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 80),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  -- What an admin may do. The other roles do not use it.
  powers text[] not null default '{orders,reviews,support}' check (powers <@ '{orders,reviews,support}' and cardinality(powers) > 0),
  primary key (user_id, role)
);

-- Only a fingerprint of the link is kept, so reading this table does not let anyone use an invite.
create table public.team_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email)),
  role public.app_role not null,
  powers text[] not null default '{orders,reviews,support}' check (powers <@ '{orders,reviews,support}' and cardinality(powers) > 0),
  token_hash bytea not null unique,
  invited_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  accepted_at timestamptz,
  cancelled_at timestamptz
);
create unique index one_open_invite on public.team_invites (email, role) where accepted_at is null and cancelled_at is null;

-- actor and subject are plain ids, so the log stays whole when an account is deleted.
create table public.activity_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  area text not null check (area in ('account', 'admin', 'owner', 'technical')),
  action text not null,
  actor_id uuid,
  subject_id uuid,
  details jsonb not null default '{}'
);
create index activity_log_actor on public.activity_log (actor_id, id desc);
create index activity_log_area on public.activity_log (area, id desc);

-- When each team session was last used, for the 30-minute limit.
create table private.team_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  last_seen timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.team_invites enable row level security;
alter table public.activity_log enable row level security;
alter table private.team_sessions enable row level security;
revoke all on all tables in schema public from anon, authenticated;

-- ---------- the activity log can only grow ----------
create function private.block_log_change() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'The activity log cannot be changed.';
end $$;
create trigger activity_log_locked before update or delete on public.activity_log for each row execute function private.block_log_change();
create trigger activity_log_no_truncate before truncate on public.activity_log for each statement execute function private.block_log_change();

create function private.log(p_area text, p_action text, p_actor uuid, p_subject uuid default null, p_details jsonb default '{}')
returns void language sql security definer set search_path = '' as $$
  insert into public.activity_log (area, action, actor_id, subject_id, details) values (p_area, p_action, p_actor, p_subject, p_details);
$$;

-- ---------- new accounts ----------
create function private.on_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'full_name'), 80), ''), nullif(left(split_part(new.email, '@', 1), 80), ''), 'Client'));
  perform private.log('account', 'account_created', new.id, new.id);
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function private.on_new_user();

-- ---------- who is asking ----------
create function private.session_id() returns uuid language sql stable set search_path = '' as $$
  select nullif(auth.jwt() ->> 'session_id', '')::uuid;
$$;

-- A signed-out session stops working at once, even while its token has time left. So does a blocked account.
create function private.session_open() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.sessions s join auth.users u on u.id = s.user_id where s.id = private.session_id() and s.user_id = auth.uid() and coalesce(u.banned_until, now()) <= now());
$$;

-- Team accounts that may skip the phone code. Meant only for test logins on your own computer, made by scripts/team-logins.mjs.
-- Nothing in the app can write here, and on the live project it must stay empty.
create table private.no_code_people (user_id uuid primary key references auth.users (id) on delete cascade);
alter table private.no_code_people enable row level security;

create function private.code_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal' = 'aal2', false) or exists (select 1 from private.no_code_people n where n.user_id = auth.uid());
$$;

create function private.has_role(p_role public.app_role) returns boolean language sql stable security definer set search_path = '' as $$
  select private.session_open()
    and exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = p_role)
    and (p_role = 'builder' or (
      private.code_ok()
      and exists (select 1 from private.team_sessions t where t.session_id = private.session_id()
        and t.user_id = auth.uid() and t.last_seen > now() - interval '30 minutes')));
$$;

create function private.need(p_role public.app_role) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role(p_role) then
    raise exception 'You do not have access to this.' using errcode = '42501';
  end if;
end $$;

-- ---------- what the dashboards may ask ----------
create function public.my_access() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when private.session_open() then (
    select jsonb_build_object(
      'name', p.full_name,
      'roles', coalesce((select jsonb_agg(r.role order by r.role) from public.user_roles r where r.user_id = p.id), '[]'),
      'powers', coalesce((select to_jsonb(r.powers) from public.user_roles r where r.user_id = p.id and r.role = 'admin'), '[]'),
      'code_passed', private.code_ok())
    from public.profiles p where p.id = auth.uid()) end;
$$;

-- Called on every team page. Answers: ok, needs_code, timed_out or no_access.
create function public.touch_team_session() returns text language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_session uuid := private.session_id();
  v_role public.app_role;
  v_seen timestamptz;
begin
  if not private.session_open() then return 'timed_out'; end if;
  select r.role into v_role from public.user_roles r where r.user_id = v_user and r.role <> 'builder'
    order by array_position(array['super_admin', 'admin', 'developer']::public.app_role[], r.role) limit 1;
  if v_role is null then return 'no_access'; end if;
  if not private.code_ok() then return 'needs_code'; end if;

  insert into private.team_sessions (session_id, user_id) values (v_session, v_user) on conflict do nothing;
  if found then
    -- Close old idle sessions before forgetting them. A forgotten one that is still open would count as new here.
    delete from auth.sessions s using private.team_sessions t where t.session_id = s.id and t.last_seen < now() - interval '1 day';
    delete from private.team_sessions t where t.last_seen < now() - interval '1 day';
    perform private.log(case v_role when 'super_admin' then 'owner' when 'admin' then 'admin' else 'technical' end, 'team_signed_in', v_user, v_user);
    return 'ok';
  end if;

  select t.last_seen into v_seen from private.team_sessions t where t.session_id = v_session for update;
  if v_seen <= now() - interval '30 minutes' then
    delete from auth.sessions s where s.id = v_session;
    return 'timed_out';
  end if;
  update private.team_sessions t set last_seen = now() where t.session_id = v_session;
  return 'ok';
end $$;

-- Own account for everyone. Admin actions for admins, technical actions for developers, everything for super admins.
create function public.read_activity(p_limit int default 50, p_area text default null, p_before bigint default null)
returns table (id bigint, at timestamptz, area text, action text, actor text, subject text, details jsonb)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_admin boolean := private.has_role('admin');
  v_owner boolean := private.has_role('super_admin');
  v_dev boolean := private.has_role('developer');
begin
  if not private.session_open() then
    raise exception 'Please sign in again.' using errcode = '42501';
  end if;
  return query
    select l.id, l.at, l.area, l.action, a.full_name, s.full_name, l.details
    from public.activity_log l
    left join public.profiles a on a.id = l.actor_id
    left join public.profiles s on s.id = l.subject_id
    where (v_owner or (v_admin and l.area = 'admin') or (v_dev and l.area = 'technical')
      or (l.area = 'account' and auth.uid() in (l.actor_id, l.subject_id)))
      and (p_area is null or l.area = p_area) and (p_before is null or l.id < p_before)
    order by l.id desc limit least(greatest(p_limit, 1), 200);
end $$;

-- ---------- the team, for super admins ----------
create function public.list_team()
returns table (user_id uuid, name text, email text, role public.app_role, since timestamptz, has_code boolean, is_me boolean, powers text[], last_in timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  return query
    select r.user_id, p.full_name, u.email::text, r.role, r.granted_at,
      exists (select 1 from auth.mfa_factors f where f.user_id = r.user_id and f.status = 'verified'), r.user_id = auth.uid(), r.powers, u.last_sign_in_at
    from public.user_roles r join auth.users u on u.id = r.user_id join public.profiles p on p.id = r.user_id
    order by r.role, p.full_name;
end $$;

create function public.list_invites()
returns table (id uuid, email text, role public.app_role, expires_at timestamptz, expired boolean, powers text[])
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  return query select i.id, i.email, i.role, i.expires_at, i.expires_at <= now(), i.powers from public.team_invites i
    where i.accepted_at is null and i.cancelled_at is null order by i.created_at desc;
end $$;

create function private.check_powers(p text[]) returns void language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(cardinality(p), 0) = 0 or array_position(p, null) is not null or not p <@ '{orders,reviews,support}'::text[] then raise exception 'Choose at least one kind of work.'; end if;
end $$;

-- Gives back the secret part of the link, once. A newer invite for the same person and role replaces the old one.
create function public.create_invite(p_email text, p_role public.app_role, p_powers text[] default '{orders,reviews,support}') returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(p_email));
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform private.need('super_admin');
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then
    raise exception 'Enter a valid email address.';
  end if;
  if p_role is null then raise exception 'Choose a role.'; end if;
  if p_role = 'admin' then perform private.check_powers(p_powers); end if;
  if exists (select 1 from auth.users u where u.id = auth.uid() and lower(u.email) = v_email) then
    raise exception 'You cannot invite yourself. Ask another super admin.';
  end if;
  if exists (select 1 from auth.users u join public.user_roles r on r.user_id = u.id where lower(u.email) = v_email and r.role = p_role) then
    raise exception 'This person already has that role.';
  end if;
  update public.team_invites i set cancelled_at = now()
    where i.email = v_email and i.role = p_role and i.accepted_at is null and i.cancelled_at is null;
  insert into public.team_invites (email, role, powers, token_hash, invited_by) values (v_email, p_role, case when p_role = 'admin' then p_powers else '{orders,reviews,support}' end, sha256(convert_to(v_token, 'UTF8')), auth.uid());
  perform private.log('owner', 'invite_sent', auth.uid(), null, jsonb_build_object('email', v_email, 'role', p_role));
  return v_token;
end $$;

create function public.cancel_invite(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_invite public.team_invites;
begin
  perform private.need('super_admin');
  update public.team_invites i set cancelled_at = now() where i.id = p_id and i.accepted_at is null and i.cancelled_at is null returning i.* into v_invite;
  if v_invite.id is null then raise exception 'This invite is already used or cancelled.'; end if;
  perform private.log('owner', 'invite_cancelled', auth.uid(), null, jsonb_build_object('email', v_invite.email, 'role', v_invite.role));
end $$;

-- Open to visitors, because the invited person may not have an account yet. The link itself is the secret.
create function public.read_invite(p_token text) returns table (email text, role public.app_role)
language sql stable security definer set search_path = '' as $$
  select i.email, i.role from public.team_invites i
  where i.token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8')) and i.accepted_at is null and i.cancelled_at is null and i.expires_at > now();
$$;

create function public.accept_invite(p_token text) returns public.app_role language plpgsql security definer set search_path = '' as $$
declare
  v_invite public.team_invites;
begin
  if not private.session_open() then raise exception 'Please sign in first.' using errcode = '42501'; end if;
  select i.* into v_invite from public.team_invites i where i.token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8')) for update;
  if v_invite.id is null or v_invite.accepted_at is not null or v_invite.cancelled_at is not null or v_invite.expires_at <= now() then
    raise exception 'This invite link does not work any more. Ask for a new one.';
  end if;
  if not exists (select 1 from auth.users u where u.id = auth.uid() and lower(u.email) = v_invite.email and u.email_confirmed_at is not null) then
    raise exception 'This invite is for a different email address.';
  end if;
  update public.team_invites i set accepted_at = now() where i.id = v_invite.id;
  insert into public.user_roles (user_id, role, powers, granted_by) values (auth.uid(), v_invite.role, v_invite.powers, v_invite.invited_by) on conflict do nothing;
  perform private.log('owner', 'invite_accepted', auth.uid(), auth.uid(), jsonb_build_object('role', v_invite.role));
  return v_invite.role;
end $$;

-- Someone who loses their access must not leave a way back in for a friend.
create function private.cancel_invites_of(p_user uuid) returns void language sql security definer set search_path = '' as $$
  update public.team_invites i set cancelled_at = now() where i.invited_by = p_user and i.accepted_at is null and i.cancelled_at is null;
$$;

create function public.sign_out_person(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  delete from auth.sessions s where s.user_id = p_user;
  perform private.log('owner', 'signed_out_everywhere', auth.uid(), p_user);
end $$;

create function public.remove_role(p_user uuid, p_role public.app_role) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  if p_user = auth.uid() then raise exception 'You cannot remove your own role. Ask another super admin.'; end if;
  -- One at a time, so two super admins cannot remove each other at the same moment.
  perform pg_advisory_xact_lock(hashtext('ezd_user_roles'));
  perform private.need('super_admin');
  delete from public.user_roles r where r.user_id = p_user and r.role = p_role;
  if not found then raise exception 'This person does not have that role.'; end if;
  if p_role = 'super_admin' then perform private.cancel_invites_of(p_user); end if;
  delete from auth.sessions s where s.user_id = p_user;
  perform private.log('owner', 'role_removed', auth.uid(), p_user, jsonb_build_object('role', p_role));
end $$;

-- ---------- simple status page ----------
create function public.system_status() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.has_role('developer') or private.has_role('admin') or private.has_role('super_admin')) then
    raise exception 'You do not have access to this.' using errcode = '42501';
  end if;
  return jsonb_build_object('time', now(), 'size_mb', round(pg_database_size(current_database()) / 1048576.0), 'started', pg_postmaster_start_time(),
    'last_change', (select max(m.version) from supabase_migrations.schema_migrations m));
end $$;

-- ---------- the very first super admin ----------
-- Run once by the owner, inside the database: select private.make_first_super_admin('name@example.com');
create function private.make_first_super_admin(p_email text) returns text language plpgsql security definer set search_path = '' as $$
declare v_user uuid;
begin
  perform pg_advisory_xact_lock(hashtext('ezd_user_roles'));
  if exists (select 1 from public.user_roles r where r.role = 'super_admin') then
    raise exception 'A super admin already exists. Use an invite instead.';
  end if;
  select u.id into v_user from auth.users u where lower(u.email) = lower(btrim(p_email)) and u.email_confirmed_at is not null;
  if v_user is null then raise exception 'Sign up and confirm this email address first.'; end if;
  insert into public.user_roles (user_id, role) values (v_user, 'super_admin');
  perform private.log('owner', 'first_super_admin', v_user, v_user);
  return 'Done';
end $$;

-- ---------- open only what is needed ----------
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function public.my_access(), public.touch_team_session(), public.read_activity(int, text, bigint), public.list_team(), public.list_invites(),
  public.create_invite(text, public.app_role, text[]), public.cancel_invite(uuid), public.accept_invite(text), public.sign_out_person(uuid),
  public.remove_role(uuid, public.app_role), public.system_status() to authenticated;
grant execute on function public.read_invite(text) to anon, authenticated;
