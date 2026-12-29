-- Every account has a company card: name, email, company ID and the day it was opened. It also has a picture.

-- 1 to 12 is a picture the person chose. Empty means the one they got by themselves.
alter table public.profiles add column avatar smallint check (avatar between 1 and 12);

-- One ID for each person, for good. Core developers get theirs with their profile, everyone else when their first page opens.
create table private.company_ids (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique,
  given_at timestamptz not null default now()
);
alter table private.company_ids enable row level security;
revoke all on private.company_ids from anon, authenticated;

-- EZY, the first name and the next number for that name. A number is never used twice.
create function private.company_id(p_user uuid, p_name text) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
  v_first text := regexp_replace(upper(normalize(split_part(p_name, ' ', 1), NFKD)), '[^A-Z]', '', 'g');
  v_n int;
begin
  -- Two pages opened at the same moment must not make two IDs
  perform 1 from public.profiles p where p.id = p_user for update;
  select coalesce((select s.employee_id from private.staff s where s.user_id = p_user), (select c.code from private.company_ids c where c.user_id = p_user)) into v_code;
  if v_code is not null then return v_code; end if;
  if v_first = '' then v_first := coalesce(nullif(regexp_replace(upper(normalize(p_name, NFKD)), '[^A-Z]', '', 'g'), ''), 'TEAM'); end if;
  v_first := left(v_first, 20);
  insert into private.staff_numbers as n (name, last) values (v_first, 1) on conflict (name) do update set last = n.last + 1 returning n.last into v_n;
  v_code := 'EZY-' || v_first || '-' || case when v_n < 10 then '0' else '' end || v_n;
  insert into private.company_ids (user_id, code) values (p_user, v_code);
  return v_code;
end $$;

create function private.avatar(p public.profiles) returns int language sql immutable set search_path = '' as $$
  select coalesce(p.avatar::int, (1 + mod(abs(hashtext(p.id::text)::bigint), 6))::int);
$$;

-- Your own card only. A core developer without a finished profile has no ID yet.
create function public.my_card() returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v public.profiles;
  v_code text;
begin
  perform private.signed_in();
  select p.* into v from public.profiles p where p.id = auth.uid();
  select coalesce((select s.employee_id from private.staff s where s.user_id = v.id), (select c.code from private.company_ids c where c.user_id = v.id)) into v_code;
  if v_code is null and not exists (select 1 from public.user_roles r where r.user_id = v.id and r.role = 'developer') then v_code := private.company_id(v.id, v.full_name); end if;
  return (select jsonb_build_object('name', v.full_name, 'email', coalesce((select s.email from private.staff s where s.user_id = v.id), u.email), 'company_id', v_code, 'joined', u.created_at, 'avatar', private.avatar(v)) from auth.users u where u.id = v.id);
end $$;

create function public.set_avatar(p_avatar int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.signed_in();
  if p_avatar is null or p_avatar not between 1 and 12 then raise exception 'Choose one of the pictures.'; end if;
  update public.profiles p set avatar = p_avatar where p.id = auth.uid();
end $$;

-- The pictures of everyone on the team, by person
create function public.team_avatars() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_team();
  return coalesce((select jsonb_object_agg(p.id, private.avatar(p)) from public.profiles p where private.is_team(p.id)), '{}');
end $$;

revoke all on function private.company_id(uuid, text), private.avatar(public.profiles), public.my_card(), public.set_avatar(int), public.team_avatars() from public, anon, authenticated;
grant execute on function public.my_card(), public.set_avatar(int), public.team_avatars() to authenticated;
