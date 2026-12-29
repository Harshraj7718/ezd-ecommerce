-- The errors the app records by itself. The team sees them inside the platform's own project: see the workspace file.
-- What could be about a person is taken out before an error is saved.

-- ---------- a key for the app ----------
-- The app reports its own errors. Visitors must not be able to, so it sends a key.
-- Only a fingerprint is kept. Set it once on the live database: select private.set_report_key('a long random text');
create table private.report_key (only_one boolean primary key default true check (only_one), hash bytea not null);
create table private.errors (
  id bigint generated always as identity primary key,
  source text not null check (source in ('page', 'action', 'browser')),
  page text not null,
  message text not null,
  digest text not null default '',
  count int not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  first_release text not null default '',
  last_release text not null default '',
  came_back boolean not null default false,
  fixed_at timestamptz,
  fixed_by uuid,
  unique (source, page, message)
);
create table private.error_days (error_id bigint not null references private.errors (id) on delete cascade, day date not null, count int not null default 1, primary key (error_id, day));
alter table private.report_key enable row level security;
alter table private.errors enable row level security;
alter table private.error_days enable row level security;

create function private.set_report_key(p_key text) returns text language plpgsql security definer set search_path = '' as $$
begin
  if char_length(coalesce(p_key, '')) < 10 then raise exception 'Use a longer key.'; end if;
  insert into private.report_key (hash) values (sha256(convert_to(p_key, 'UTF8'))) on conflict (only_one) do update set hash = excluded.hash;
  return 'Done';
end $$;

create function private.key_fits(p_key text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.report_key k where k.hash = sha256(convert_to(coalesce(p_key, ''), 'UTF8')));
$$;

-- Takes out what could be about a person: emails, ids, long codes, phone and account numbers, and quoted text.
create function private.scrub(p text) returns text language plpgsql immutable set search_path = '' as $$
declare v text := coalesce(p, '');
begin
  v := regexp_replace(v, '[^\s@"''<>()=]+@[^\s@"''<>()]+', '[email]', 'g');
  v := regexp_replace(v, '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', '[id]', 'gi');
  v := regexp_replace(v, '\?\S*', '', 'g');
  v := regexp_replace(v, '"[^"]*"', '"[text]"', 'g');
  v := regexp_replace(v, '''[^'']*\s[^'']*''', '''[text]''', 'g');
  v := regexp_replace(v, '\m[A-Za-z]{5}[0-9]{4}[A-Za-z]\M', '[number]', 'g');
  v := regexp_replace(v, '\m(?=[A-Za-z_-]*[0-9])[A-Za-z0-9_-]{20,}', '[code]', 'g');
  v := regexp_replace(v, '\+?[0-9][0-9 -]{4,}[0-9]', '[number]', 'g');
  return btrim(regexp_replace(v, '\s+', ' ', 'g'));
end $$;

-- The same error on the same page is one row with a count. An error marked fixed opens again if it happens again.
create function public.report_error(p_key text, p_source text, p_page text, p_message text, p_digest text default '', p_release text default '') returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_page text := left(regexp_replace(private.scrub(left(p_page, 1000)), '/[0-9]+(?=/|$)', '/[id]', 'g'), 200);
  v_message text := left(private.scrub(left(p_message, 4000)), 300);
  v_release text := left(coalesce(p_release, ''), 80);
  v_id bigint;
begin
  if not private.key_fits(p_key) or p_source is null or p_source not in ('page', 'action', 'browser') then return false; end if;
  if v_page = '' then v_page := 'Unknown page'; end if;
  if v_message = '' then v_message := 'No message'; end if;
  delete from private.errors e where e.last_at < now() - interval '90 days';
  -- A flood of different errors must not fill the database.
  if (select count(*) from private.errors) >= 1000 and not exists (select 1 from private.errors e where (e.source, e.page, e.message) = (p_source, v_page, v_message)) then return false; end if;
  insert into private.errors as e (source, page, message, digest, first_release, last_release) values (p_source, v_page, v_message, left(coalesce(p_digest, ''), 60), v_release, v_release)
    on conflict (source, page, message) do update set count = e.count + 1, last_at = now(), digest = excluded.digest, last_release = excluded.last_release,
      came_back = e.came_back or e.fixed_at is not null, fixed_at = null, fixed_by = null
    returning e.id into v_id;
  insert into private.error_days as d (error_id, day) values (v_id, (now() at time zone 'Asia/Kolkata')::date) on conflict (error_id, day) do update set count = d.count + 1;
  return true;
end $$;

revoke all on function private.set_report_key(text), private.key_fits(text), private.scrub(text), public.report_error(text, text, text, text, text, text) from public, anon, authenticated;
-- Open to visitors, because an error can happen before anyone has signed in. It does nothing without the key.
grant execute on function public.report_error(text, text, text, text, text, text) to anon, authenticated;
