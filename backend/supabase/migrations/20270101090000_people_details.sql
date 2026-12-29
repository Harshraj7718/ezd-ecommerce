-- Country, gender and age of everyone with an account. Super admins see how many people come from each country.
create table private.person_details (
  user_id uuid primary key references auth.users (id) on delete cascade,
  country text check (country ~ '^[A-Z]{2}$'),
  gender text check (gender in ('woman', 'man', 'other', 'unsaid')),
  age int check (age between 18 and 100),
  -- The day the age was given, so it can grow by itself
  age_on date,
  check ((age is null) = (age_on is null))
);
alter table private.person_details enable row level security;
revoke all on private.person_details from public, anon, authenticated;

create function private.age_now(p_age int, p_on date) returns int language sql stable set search_path = '' as $$
  select p_age + extract(year from age((now() at time zone 'Asia/Kolkata')::date, p_on))::int;
$$;

-- Sellers and core developers choose their country with their identity paper or bank details. That one counts.
create function private.fixed_country(p_user uuid) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select s.country from private.staff s where s.user_id = p_user), (select b.country from public.builders b where b.user_id = p_user));
$$;
create function private.copy_country() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into private.person_details (user_id, country) values (new.user_id, private.fixed_country(new.user_id))
    on conflict (user_id) do update set country = excluded.country;
  return null;
end $$;
create trigger copy_country after insert or update of country on public.builders for each row execute function private.copy_country();
create trigger copy_country after insert or update of country on private.staff for each row execute function private.copy_country();
insert into private.person_details (user_id, country)
  select u.id, private.fixed_country(u.id) from auth.users u where private.fixed_country(u.id) is not null;

-- The sign-up form sends the three answers with the new account. They move here, and are not kept with the sign-in details.
-- A wrong answer is left out, so it never stops someone from opening an account. The profile page asks again.
create function private.on_new_details() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := new.raw_user_meta_data -> 'about';
  v_country text := d ->> 'country';
  v_gender text := d ->> 'gender';
  v_age int := case when d ->> 'age' ~ '^[0-9]{1,3}$' then (d ->> 'age')::int end;
begin
  if jsonb_typeof(d) = 'object' then
    if v_age not between 18 and 100 then v_age := null; end if;
    insert into private.person_details (user_id, country, gender, age, age_on) values (new.id, case when v_country ~ '^[A-Z]{2}$' then v_country end,
      case when v_gender in ('woman', 'man', 'other', 'unsaid') then v_gender end, v_age, case when v_age is not null then (now() at time zone 'Asia/Kolkata')::date end)
      on conflict (user_id) do nothing;
  end if;
  if new.raw_user_meta_data ? 'about' then update auth.users u set raw_user_meta_data = u.raw_user_meta_data where u.id = new.id; end if;
  return null;
end $$;
create trigger on_new_details after insert on auth.users for each row execute function private.on_new_details();
-- The sign-in service writes its own copy again a moment later, so take the answers out there too.
create function private.drop_details() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'identities' then new.identity_data := new.identity_data - 'about'; else new.raw_user_meta_data := new.raw_user_meta_data - 'about'; end if;
  return new;
end $$;
create trigger drop_details before update of raw_user_meta_data on auth.users for each row when (new.raw_user_meta_data ? 'about') execute function private.drop_details();
create trigger drop_details before insert or update of identity_data on auth.identities for each row when (new.identity_data ? 'about') execute function private.drop_details();

create function private.details_json(p_user uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('country', d.country, 'gender', d.gender, 'age', private.age_now(d.age, d.age_on), 'fixed', private.fixed_country(p_user) is not null)
  from (select p_user as id) x left join private.person_details d on d.user_id = x.id;
$$;

create function public.my_details() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.session_open() then raise exception 'Please sign in first.' using errcode = '42501'; end if;
  return private.details_json(auth.uid());
end $$;

-- p_country may be left out when another form saves it.
create function public.save_details(p_gender text, p_age int, p_country text default null) returns void language plpgsql security definer set search_path = '' as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not private.session_open() then raise exception 'Please sign in first.' using errcode = '42501'; end if;
  if p_country is not null and p_country !~ '^[A-Z]{2}$' then raise exception 'Choose your country.'; end if;
  if p_gender is null or p_gender not in ('woman', 'man', 'other', 'unsaid') then raise exception 'Choose your gender, or "Prefer not to say".'; end if;
  if p_age is null or p_age not between 18 and 100 then raise exception 'Enter your age. You must be 18 or older.'; end if;
  insert into private.person_details as d (user_id, country, gender, age, age_on) values (auth.uid(), coalesce(private.fixed_country(auth.uid()), p_country), p_gender, p_age, v_today)
    on conflict (user_id) do update set country = coalesce(excluded.country, d.country), gender = excluded.gender,
      -- Saving the form again with the same age must not move the day it grows
      age = case when private.age_now(d.age, d.age_on) = excluded.age then d.age else excluded.age end,
      age_on = case when private.age_now(d.age, d.age_on) = excluded.age then d.age_on else excluded.age_on end;
end $$;

-- An agent buyer has a business profile. An agent seller and a core developer have that role. One person can be both. Blocked accounts are left out.
create function public.people_by_country() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  return coalesce((select jsonb_agg(to_jsonb(c) order by c.people desc, c.country nulls last) from (
    select d.country, count(*) as people, count(*) filter (where k.buyer) as buyers, count(*) filter (where k.seller) as sellers, count(*) filter (where k.developer) as developers
    from (select p.id,
        exists (select 1 from public.business_members m join public.businesses b on b.id = m.business_id where m.user_id = p.id and b.name <> '') as buyer,
        exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'builder') as seller,
        exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'developer') as developer
      from public.profiles p where not private.is_blocked(p.id)) k
    left join private.person_details d on d.user_id = k.id
    where k.buyer or k.seller or k.developer group by d.country) c), '[]');
end $$;

-- Super admins also see the answers when they look someone up.
create or replace function private.person_json(p_user uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', u.id, 'name', p.full_name, 'email', u.email, 'since', u.created_at, 'is_me', u.id = auth.uid(),
    'roles', coalesce((select jsonb_agg(r.role order by r.role) from public.user_roles r where r.user_id = u.id), '[]'),
    'business', (select nullif(b.name, '') from public.business_members m join public.businesses b on b.id = m.business_id where m.user_id = u.id limit 1),
    'details', private.details_json(u.id),
    'block', (select jsonb_build_object('reason', x.reason, 'by', y.full_name, 'at', x.blocked_at) from public.blocked_people x left join public.profiles y on y.id = x.blocked_by where x.user_id = u.id))
  from auth.users u join public.profiles p on p.id = u.id where u.id = p_user;
$$;

revoke all on function private.age_now(int, date), private.fixed_country(uuid), private.copy_country(), private.on_new_details(), private.drop_details(), private.details_json(uuid),
  public.my_details(), public.save_details(text, int, text), public.people_by_country() from public, anon, authenticated;
grant execute on function public.my_details(), public.save_details(text, int, text), public.people_by_country() to authenticated;
