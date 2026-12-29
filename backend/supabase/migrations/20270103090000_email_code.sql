-- The second check for team accounts is now a code sent to their email address, not a phone app.
-- It takes both: a session opened with the password, and a second one opened with the emailed code.
-- The password session asks for a ticket. The code session hands it back, and only then does the password session count as checked.
create table private.email_tickets (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  ticket_hash bytea not null unique,
  made_at timestamptz not null default now()
);
create table private.email_checked (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  checked_at timestamptz not null default now()
);
alter table private.email_tickets enable row level security;
alter table private.email_checked enable row level security;

-- How this session was opened. The sign-in service writes this into the signed token.
create function private.opened_with(p_method text) returns boolean language sql stable set search_path = '' as $$
  select coalesce(jsonb_path_exists(auth.jwt(), '$.amr[*] ? (@.method == $m)', jsonb_build_object('m', p_method)), false);
$$;

-- A phone app no longer counts. Otherwise someone with only the password could add their own app and skip the email.
create or replace function private.code_ok() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.email_checked c where c.session_id = private.session_id() and c.user_id = auth.uid())
    or exists (select 1 from private.no_code_people n where n.user_id = auth.uid());
$$;

create function public.start_email_check() returns text language plpgsql security definer set search_path = '' as $$
declare v_ticket text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if not private.session_open() then raise exception 'You do not have access to this.' using errcode = '42501'; end if;
  if not private.opened_with('password') then raise exception 'Sign out, then sign in with your password.'; end if;
  insert into private.email_tickets (session_id, user_id, ticket_hash) values (private.session_id(), auth.uid(), extensions.digest(v_ticket, 'sha256'))
    on conflict (session_id) do update set ticket_hash = excluded.ticket_hash, made_at = now();
  return v_ticket;
end $$;

create function public.finish_email_check(p_ticket text) returns void language plpgsql security definer set search_path = '' as $$
declare v_session uuid;
begin
  if not private.session_open() or not private.opened_with('otp') then raise exception 'You do not have access to this.' using errcode = '42501'; end if;
  -- The code must have been used after the ticket was made, by the same person, within the hour an emailed code lives.
  delete from private.email_tickets t using auth.sessions s
    where t.ticket_hash = extensions.digest(coalesce(p_ticket, ''), 'sha256') and t.user_id = auth.uid() and t.made_at > now() - interval '1 hour'
      and s.id = private.session_id() and s.created_at >= t.made_at
    returning t.session_id into v_session;
  if v_session is null then raise exception 'Ask for a new code.'; end if;
  insert into private.email_checked (session_id, user_id) values (v_session, auth.uid()) on conflict do nothing;
  delete from private.email_checked c where not exists (select 1 from auth.sessions s where s.id = c.session_id);
  delete from private.email_tickets t where t.made_at < now() - interval '1 hour';
end $$;

-- Phone apps are gone, so nothing is left to list or reset. A leftover one would stop its owner from changing the password.
delete from auth.mfa_factors;
drop function public.reset_code(uuid);
drop function public.list_team();
create function public.list_team()
returns table (user_id uuid, name text, email text, role public.app_role, since timestamptz, is_me boolean, powers text[], last_in timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  return query
    select r.user_id, p.full_name, u.email::text, r.role, r.granted_at, r.user_id = auth.uid(), r.powers, u.last_sign_in_at
    from public.user_roles r join auth.users u on u.id = r.user_id join public.profiles p on p.id = r.user_id
    order by r.role, p.full_name;
end $$;

revoke all on function private.opened_with(text) from public, anon, authenticated;
revoke all on function public.start_email_check(), public.finish_email_check(text), public.list_team() from public, anon, authenticated;
grant execute on function public.start_email_check(), public.finish_email_check(text), public.list_team() to authenticated;
