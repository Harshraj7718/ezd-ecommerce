-- The team's shared workspace: projects, work tickets, chat and notifications.
-- Admins, super admins and core developers all use it. It holds no buyer names, contact details or money.
-- "work" is a ticket inside the team. Questions from buyers are in public.tickets.

create function private.is_team(p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles r join auth.users u on u.id = r.user_id where r.user_id = p_user and r.role <> 'builder' and coalesce(u.banned_until, now()) <= now());
$$;
-- ---------- profiles of core developers ----------
-- A core developer fills this in before anything else opens. The employee ID is EZY, their first name and a number, and never changes.
create table private.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  employee_id text not null unique,
  email text not null,
  country text not null,
  bank_name text not null,
  bank_account text not null check (bank_account ~ '^[A-Z0-9]{5,34}$'),
  bank_code text not null check (bank_code ~ '^[A-Z0-9]{8,11}$'),
  created_at timestamptz not null default now()
);
-- The last number given for each first name, so a number is never used twice.
create table private.staff_numbers (name text primary key, last int not null);

-- Admins and super admins do not need this profile.
create function private.staff_ready(p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles r where r.user_id = p_user and r.role in ('admin', 'super_admin')) or exists (select 1 from private.staff s where s.user_id = p_user);
$$;
create function private.on_team() returns boolean language sql stable security definer set search_path = '' as $$
  select (private.has_role('developer') and private.staff_ready(auth.uid())) or private.has_role('admin') or private.has_role('super_admin');
$$;
create function private.need_team() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.on_team() then
    if private.has_role('developer') then raise exception 'Complete your profile first.'; end if;
    raise exception 'You do not have access to this.' using errcode = '42501';
  end if;
  return auth.uid();
end $$;
create function private.need_lead() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.has_role('admin') or private.has_role('super_admin')) then raise exception 'Only an admin or a super admin can do this.' using errcode = '42501'; end if;
  return auth.uid();
end $$;
create function private.who(p_user uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.full_name) from public.profiles p where p.id = p_user;
$$;
create function private.github_link(p_text text) returns text language plpgsql immutable set search_path = '' as $$
declare v text := regexp_replace(private.clean_link(p_text), '^https://www\.', 'https://', 'i');
begin
  if v <> '' and (v !~* '^https://github\.com/[a-z0-9-]+/[a-z0-9._-]+(/[a-z0-9._/#-]*)?$' or char_length(v) > 300) then raise exception 'Check the GitHub link. It looks like https://github.com/name/repo'; end if;
  return v;
end $$;

-- ---------- tables ----------
create table private.projects (
  id bigint generated always as identity primary key,
  name text not null,
  about text not null default '',
  status text not null default 'building' check (status in ('building', 'testing', 'live', 'completed', 'stopped')),
  order_id bigint unique references public.orders (id) on delete cascade,
  is_platform boolean not null default false,
  lead_id uuid references auth.users (id) on delete set null,
  repo text not null default '',
  live_url text not null default '',
  live_at timestamptz,
  completed_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index one_platform on private.projects (is_platform) where is_platform;

create table private.work (
  id bigint generated always as identity primary key,
  project_id bigint references private.projects (id) on delete cascade,
  type text not null check (type in ('build', 'error', 'custom')),
  -- What kind of error it is, or the type someone typed for a custom ticket
  kind text not null default '',
  title text not null,
  details text not null default '',
  urgent boolean not null default false,
  due_on date,
  state text not null default 'todo' check (state in ('todo', 'doing', 'check', 'done')),
  assignee_id uuid references auth.users (id) on delete set null,
  raised_by uuid references auth.users (id) on delete set null,
  raised_at timestamptz not null default now(),
  closed_by uuid references auth.users (id) on delete set null,
  closed_at timestamptz,
  error_id bigint references private.errors (id) on delete set null,
  check ((state = 'done') = (closed_at is not null)),
  check (type = 'custom' or project_id is not null)
);
create index work_project on private.work (project_id);
create index work_open on private.work (assignee_id) where closed_at is null;
-- One open ticket for each recorded error
create unique index work_error on private.work (error_id) where closed_at is null;

-- What people wrote on a ticket. Closing and opening again are written here too, so the history stays.
create table private.work_notes (
  id bigint generated always as identity primary key,
  work_id bigint not null references private.work (id) on delete cascade,
  by_id uuid references auth.users (id) on delete set null,
  kind text not null default 'said' check (kind in ('said', 'closed', 'opened')),
  body text not null,
  link text not null default '',
  at timestamptz not null default now()
);
create index work_notes_work on private.work_notes (work_id, id);
create table private.proofs (
  id uuid primary key default gen_random_uuid(),
  work_id bigint not null references private.work (id) on delete cascade,
  note_id bigint references private.work_notes (id) on delete cascade,
  by_id uuid references auth.users (id) on delete set null,
  name text not null,
  at timestamptz not null default now()
);
create index proofs_work on private.proofs (work_id);

-- A message goes to everyone, to the chat of a project, or to one person.
create table private.chat (
  id bigint generated always as identity primary key,
  project_id bigint references private.projects (id) on delete cascade,
  to_id uuid references auth.users (id) on delete cascade,
  from_id uuid references auth.users (id) on delete set null,
  body text not null,
  at timestamptz not null default now(),
  check (project_id is null or to_id is null)
);
create index chat_project on private.chat (project_id, id);
create index chat_to on private.chat (to_id, from_id, id);
create index chat_from on private.chat (from_id, to_id, id);
create table private.chat_read (user_id uuid not null references auth.users (id) on delete cascade, room text not null, upto bigint not null, primary key (user_id, room));

create table private.team_news (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  by_id uuid references auth.users (id) on delete set null,
  body text not null,
  href text not null check (href ~ '^/(board|projects|chat|developers)/'),
  at timestamptz not null default now(),
  read_at timestamptz
);
create index team_news_user on private.team_news (user_id, id desc);

-- ---------- telling people ----------
-- An account that is being deleted at this moment is skipped, so telling people can never stop a paid order.
-- Nobody is told about what they did themselves. Without p_to the whole team hears it.
create function private.tell_team(p_body text, p_href text, p_to uuid[] default null) returns void language sql security definer set search_path = '' as $$
  insert into private.team_news (user_id, by_id, body, href)
  select u.id, auth.uid(), p_body, p_href from auth.users u
  where u.id in (select r.user_id from public.user_roles r where r.role <> 'builder') and u.id is distinct from auth.uid() and (p_to is null or u.id = any (p_to))
  for key share of u skip locked;
$$;
create function private.work_people(p private.work) returns uuid[] language sql stable security definer set search_path = '' as $$
  select array_remove(array[p.assignee_id, p.raised_by, (select x.lead_id from private.projects x where x.id = p.project_id)], null);
$$;
create function private.log_work(p_action text, p private.work, p_more jsonb default '{}') returns void language sql security definer set search_path = '' as $$
  select private.log('technical', p_action, auth.uid(), null, jsonb_strip_nulls(jsonb_build_object('work', p.id::text, 'title', p.title, 'project', p.project_id::text) || p_more));
$$;

-- ---------- a developer's own profile ----------
-- The full bank number is never sent back, only its last four digits.
create function public.my_staff() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('developer');
  return (select jsonb_build_object('ready', private.staff_ready(p.id), 'name', p.full_name, 'email', coalesce(s.email, u.email), 'employee_id', s.employee_id, 'country', s.country, 'bank_name', s.bank_name, 'bank_last', right(s.bank_account, 4), 'bank_code', s.bank_code)
    from public.profiles p join auth.users u on u.id = p.id left join private.staff s on s.user_id = p.id where p.id = auth.uid());
end $$;
-- An empty account number keeps the saved one. Answers the employee ID.
create function public.save_staff(p_name text, p_email text, p_country text, p_bank_name text, p_account text, p_bank_code text) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v private.staff;
  k record;
  v_name text := private.clean(p_name, 80, 'Enter your full name.');
  v_email text := lower(private.clean(p_email, 200, 'Enter your email address.'));
  v_bank text := private.clean(p_bank_name, 80, 'Enter the name on the bank account.');
  v_leads uuid[];
begin
  perform private.need('developer');
  -- Two clicks at the same moment must not make two IDs
  perform 1 from public.profiles p where p.id = v_me for update;
  select s.* into v from private.staff s where s.user_id = v_me;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Check the email address.'; end if;
  if p_country is null or p_country !~ '^[A-Z]{2}$' then raise exception 'Choose the country you live in.'; end if;
  select * into k from private.clean_bank(p_country, coalesce(nullif(btrim(p_account), ''), v.bank_account), p_bank_code);
  update public.profiles p set full_name = v_name where p.id = v_me and p.full_name is distinct from v_name;
  if v.user_id is null then
    insert into private.staff (user_id, employee_id, email, country, bank_name, bank_account, bank_code)
      values (v_me, private.company_id(v_me, v_name), v_email, p_country, v_bank, k.p_account, k.p_bank_code) returning * into v;
    select array_agg(r.user_id) into v_leads from public.user_roles r where r.role in ('admin', 'super_admin');
    perform private.log('account', 'profile_completed', v_me, v_me, jsonb_build_object('employee', v.employee_id));
    perform private.tell_team(v_name || ' completed their profile and can start work. Employee ID ' || v.employee_id, '/developers/' || v_me, coalesce(v_leads, '{}'));
  else
    if (v.country, v.bank_name, v.bank_account, v.bank_code) is distinct from (p_country, v_bank, k.p_account, k.p_bank_code) then
      select array_agg(r.user_id) into v_leads from public.user_roles r where r.role = 'super_admin';
      perform private.log('account', 'own_bank_changed', v_me, v_me, jsonb_build_object('employee', v.employee_id));
      perform private.tell_team(v_name || ' changed their bank details. Check with them before you pay', '/developers/' || v_me, coalesce(v_leads, '{}'));
    end if;
    update private.staff s set email = v_email, country = p_country, bank_name = v_bank, bank_account = k.p_account, bank_code = k.p_bank_code where s.user_id = v_me;
  end if;
  return v.employee_id;
end $$;
-- For admins and super admins. Only a super admin gets the full bank number, because they send the money.
create function public.team_staff(p_user uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_lead();
  return (select jsonb_build_object('employee_id', s.employee_id, 'email', s.email, 'country', s.country, 'joined', s.created_at, 'bank_name', s.bank_name, 'bank_code', s.bank_code,
    'bank_account', case when private.has_role('super_admin') then s.bank_account else 'ending ' || right(s.bank_account, 4) end) from private.staff s where s.user_id = p_user);
end $$;

-- ---------- projects ----------
-- Every paid order for one of our own agents becomes a project, and follows the steps of that order.
create function private.order_project() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v private.projects;
  v_name text;
  v_status text := case when new.stage = 7 then 'live' when new.stage = 6 then 'testing' else 'building' end;
begin
  if new.builder_id is not null then return new; end if;
  select x.* into v from private.projects x where x.order_id = new.id;
  if v.id is null then
    if new.stage < 2 or new.closed_at is not null then return new; end if;
    select left(string_agg(b.name, ', ' order by b.name), 120) into v_name from public.order_bots b where b.order_id = new.id;
    insert into private.projects (name, order_id, status, live_at) values (coalesce(v_name, 'Order EZ-' || new.id), new.id, v_status, new.live_at) returning * into v;
    perform private.log('technical', 'project_added', auth.uid(), null, jsonb_build_object('project', v.id::text, 'name', v.name));
    perform private.tell_team('New project: ' || v.name, '/projects/' || v.id);
    return new;
  end if;
  if v.status in ('completed', 'stopped') then return new; end if;
  if new.closed_at is not null then v_status := 'stopped'; end if;
  if v_status <> v.status then
    update private.projects x set status = v_status, live_at = case when v_status = 'live' then now() else x.live_at end where x.id = v.id;
    perform private.log('technical', 'project_moved', auth.uid(), null, jsonb_build_object('project', v.id::text, 'name', v.name, 'to', v_status));
    perform private.tell_team(v.name || case v_status when 'live' then ' is live. Add its GitHub link' when 'stopped' then ' was stopped' when 'testing' then ' is now being tested' else ' is being built again' end, '/projects/' || v.id);
  end if;
  return new;
end $$;
create trigger order_project after update of stage, closed_at on public.orders for each row execute function private.order_project();

insert into private.projects (name, about, status, is_platform, repo, live_at) values ('EzyDhandha website and dashboards', 'The shop, the accounts and the team dashboards. Its errors are recorded by themselves.', 'live', true, 'https://github.com/Harshraj7718/ezd-ecommerce', now());
insert into private.projects (name, order_id, status, live_at)
  select coalesce((select left(string_agg(b.name, ', ' order by b.name), 120) from public.order_bots b where b.order_id = o.id), 'Order EZ-' || o.id), o.id, case when o.stage = 7 then 'live' when o.stage = 6 then 'testing' else 'building' end, o.live_at
  from public.orders o where o.stage >= 2 and o.closed_at is null and o.builder_id is null order by o.id;

create function private.need_member(p_user uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_user is not null and not private.is_team(p_user) then raise exception 'Choose someone from the team.'; end if;
  if p_user is not null and not private.staff_ready(p_user) then raise exception '% has not completed their profile yet.', private.who(p_user) ->> 'name'; end if;
end $$;
create function private.need_project(p_project bigint) returns private.projects language plpgsql security definer set search_path = '' as $$
declare v private.projects;
begin
  select x.* into v from private.projects x where x.id = p_project for update;
  if v.id is null then raise exception 'This project was not found.'; end if;
  return v;
end $$;

-- Without p_project it adds a new one.
create function public.save_project(p_name text, p_about text, p_lead uuid, p_project bigint default null) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_lead();
  v_name text := private.clean(p_name, 120, 'Write the name of the project.');
  v_about text := btrim(coalesce(p_about, ''));
  v private.projects;
begin
  if char_length(v_about) > 1000 then raise exception 'Please keep it under 1000 letters.'; end if;
  perform private.need_member(p_lead);
  if p_project is null then
    insert into private.projects (name, about, lead_id, created_by) values (v_name, v_about, p_lead, v_me) returning * into v;
    perform private.log('technical', 'project_added', v_me, null, jsonb_build_object('project', v.id::text, 'name', v.name));
    perform private.tell_team('New project: ' || v.name, '/projects/' || v.id);
  else
    v := private.need_project(p_project);
    update private.projects x set name = v_name, about = v_about, lead_id = p_lead where x.id = v.id;
    perform private.log('technical', 'project_changed', v_me, null, jsonb_build_object('project', v.id::text, 'name', v_name));
    if p_lead is distinct from v.lead_id and p_lead is not null then perform private.tell_team('You now lead ' || v_name, '/projects/' || v.id, array[p_lead]); end if;
  end if;
  return v.id;
end $$;

create function public.link_project(p_project bigint, p_repo text, p_live text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.projects := private.need_project(p_project);
  v_repo text := private.github_link(p_repo);
  v_live text := private.web_link(p_live, 'Check the web address. It must start with https://');
begin
  if v.status = 'completed' and v_repo = '' then raise exception 'A completed project needs its GitHub link.'; end if;
  update private.projects x set repo = v_repo, live_url = v_live where x.id = v.id;
  if v_repo <> v.repo and v_repo <> '' then
    perform private.log('technical', 'project_linked', v_me, null, jsonb_build_object('project', v.id::text, 'name', v.name));
    perform private.tell_team('The GitHub link of ' || v.name || ' was added', '/projects/' || v.id);
  end if;
end $$;

create function public.move_project(p_project bigint, p_from text, p_to text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.projects := private.need_project(p_project);
begin
  if v.status is distinct from p_from then raise exception 'This project was already moved. Reload the page.'; end if;
  if p_to is null or p_to not in ('building', 'testing', 'live', 'completed', 'stopped') or p_to = v.status then raise exception 'Choose a different step.'; end if;
  if v.is_platform and p_to in ('completed', 'stopped') then raise exception 'This is the platform itself. It stays live.'; end if;
  if v.order_id is not null and not ((v.status = 'live' and p_to = 'completed') or (v.status = 'completed' and p_to = 'live')) then raise exception 'This project follows order EZ-%. An admin moves the order.', v.order_id; end if;
  if p_to = 'completed' then
    if v.repo = '' then raise exception 'Add the GitHub link first.'; end if;
    if exists (select 1 from private.work w where w.project_id = v.id and w.closed_at is null) then raise exception 'Close the open tickets of this project first.'; end if;
  end if;
  update private.projects x set status = p_to, live_at = case when p_to = 'live' then coalesce(x.live_at, now()) else x.live_at end, completed_at = case when p_to = 'completed' then now() end where x.id = v.id;
  perform private.log('technical', 'project_moved', v_me, null, jsonb_build_object('project', v.id::text, 'name', v.name, 'to', p_to));
  perform private.tell_team(v.name || case p_to when 'building' then ' is being built' when 'testing' then ' is now being tested' when 'live' then ' is live' when 'completed' then ' is completed' else ' was stopped' end, '/projects/' || v.id);
end $$;

create function public.team_projects() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_team();
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'about', x.about, 'status', x.status, 'order_id', x.order_id, 'is_platform', x.is_platform, 'lead', private.who(x.lead_id), 'repo', x.repo, 'live_url', x.live_url,
      'live_at', x.live_at, 'completed_at', x.completed_at, 'created_at', x.created_at,
      'open', (select count(*) from private.work w where w.project_id = x.id and w.closed_at is null), 'done', (select count(*) from private.work w where w.project_id = x.id and w.closed_at is not null),
      -- Open error tickets, and errors the platform recorded that have no ticket yet
      'errors', coalesce((select jsonb_agg(w.kind order by w.id desc) from private.work w where w.project_id = x.id and w.type = 'error' and w.closed_at is null), '[]')
        || case when x.is_platform then coalesce((select jsonb_agg('Recorded error'::text) from private.errors e where e.fixed_at is null and not exists (select 1 from private.work w where w.error_id = e.id and w.closed_at is null)), '[]') else '[]' end)
    order by x.is_platform, x.id desc) from private.projects x), '[]');
end $$;

-- The errors the platform recorded by itself. An error is fixed when its ticket is closed, and opens again if it comes back.
create function public.list_errors() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  perform private.need_team();
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.last_at desc) from (
    select e.id, e.source, e.page, e.message, e.digest, e.count, e.first_at, e.last_at, e.first_release, e.last_release, e.came_back, e.fixed_at, private.who(e.fixed_by) ->> 'name' as fixed_by,
      (select w.id from private.work w where w.error_id = e.id and w.closed_at is null) as work,
      -- The last 14 days, oldest first
      (select jsonb_agg(coalesce(d.count, 0) order by g.n desc) from generate_series(0, 13) g(n) left join private.error_days d on d.error_id = e.id and d.day = v_today - g.n) as days
    from private.errors e order by e.fixed_at is not null, e.last_at desc limit 200) x), '[]');
end $$;

-- ---------- tickets ----------
create function private.need_ticket(p_work bigint, p_open boolean default true) returns private.work language plpgsql security definer set search_path = '' as $$
declare v private.work;
begin
  select w.* into v from private.work w where w.id = p_work for update;
  if v.id is null then raise exception 'This ticket was not found.'; end if;
  if p_open and v.closed_at is not null then raise exception 'This ticket is closed. Open it again first.'; end if;
  return v;
end $$;
create function private.check_due(p_due date) returns void language plpgsql stable set search_path = '' as $$
begin
  if p_due < (now() at time zone 'Asia/Kolkata')::date or p_due > current_date + 730 then raise exception 'Choose a date from today on.'; end if;
end $$;

create function public.raise_work(p_type text, p_kind text, p_title text, p_details text, p_project bigint, p_assignee uuid, p_urgent boolean, p_due date, p_error bigint default null) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v_title text := private.clean(p_title, 140, 'Write a short title.');
  v_details text := btrim(coalesce(p_details, ''));
  v_kind text := '';
  v_project bigint := p_project;
  v private.work;
begin
  if p_type is null or p_type not in ('build', 'error', 'custom') then raise exception 'Choose the type of ticket.'; end if;
  if char_length(v_details) > 4000 then raise exception 'Please keep it under 4000 letters.'; end if;
  if p_type = 'error' then v_kind := private.clean(p_kind, 40, 'Choose what kind of error it is.'); elsif p_type = 'custom' then v_kind := private.clean(p_kind, 40, 'Write the type of this ticket.'); end if;
  if p_error is not null then
    if p_type <> 'error' then raise exception 'Choose the type of ticket.'; end if;
    perform 1 from private.errors e where e.id = p_error and e.fixed_at is null for update;
    if not found then raise exception 'This error is already fixed.'; end if;
    if exists (select 1 from private.work w where w.error_id = p_error and w.closed_at is null) then raise exception 'This error already has a ticket.'; end if;
    select x.id into v_project from private.projects x where x.is_platform;
  end if;
  if v_project is null and p_type <> 'custom' then raise exception 'Choose the project.'; end if;
  if v_project is not null and not exists (select 1 from private.projects x where x.id = v_project) then raise exception 'This project was not found.'; end if;
  perform private.need_member(p_assignee); perform private.check_due(p_due);
  insert into private.work (project_id, type, kind, title, details, urgent, due_on, assignee_id, raised_by, error_id) values (v_project, p_type, v_kind, v_title, v_details, coalesce(p_urgent, false), p_due, p_assignee, v_me, p_error) returning * into v;
  perform private.log_work('work_raised', v);
  perform private.tell_team('New ticket DEV-' || v.id || case when p_assignee is not null then ' for ' || (private.who(p_assignee) ->> 'name') else '' end || ': ' || v.title, '/board/' || v.id);
  return v.id;
end $$;

create function public.move_work(p_work bigint, p_from text, p_to text) returns void language plpgsql security definer set search_path = '' as $$
declare v private.work;
begin
  perform private.need_team(); v := private.need_ticket(p_work);
  if v.state is distinct from p_from then raise exception 'This ticket was already moved. Reload the page.'; end if;
  if p_to = 'done' then raise exception 'Add a screenshot as proof to close this ticket.'; end if;
  if p_to is null or p_to not in ('todo', 'doing', 'check') or p_to = v.state then raise exception 'Choose a different step.'; end if;
  update private.work w set state = p_to where w.id = v.id;
  perform private.log_work('work_moved', v, jsonb_build_object('to', p_to));
  perform private.tell_team('DEV-' || v.id || ' is now in ' || case p_to when 'todo' then 'To do' when 'doing' then 'Doing' else 'To check' end || ': ' || v.title, '/board/' || v.id, private.work_people(v));
end $$;

create function public.change_work(p_work bigint, p_assignee uuid, p_urgent boolean, p_due date) returns void language plpgsql security definer set search_path = '' as $$
declare v private.work;
begin
  perform private.need_team(); v := private.need_ticket(p_work); perform private.need_member(p_assignee);
  if p_due is distinct from v.due_on then perform private.check_due(p_due); end if;
  update private.work w set assignee_id = p_assignee, urgent = coalesce(p_urgent, false), due_on = p_due where w.id = v.id;
  if p_assignee is distinct from v.assignee_id then
    perform private.log_work('work_given', v, jsonb_build_object('to', coalesce(private.who(p_assignee) ->> 'name', 'nobody')));
    if p_assignee is not null then perform private.tell_team('DEV-' || v.id || ' is now yours: ' || v.title, '/board/' || v.id, array[p_assignee]); end if;
  end if;
  if (coalesce(p_urgent, false), p_due) is distinct from (v.urgent, v.due_on) then
    perform private.log_work('work_changed', v);
    if p_assignee is not distinct from v.assignee_id then perform private.tell_team('The date or urgency of DEV-' || v.id || ' changed: ' || v.title, '/board/' || v.id, private.work_people(v)); end if;
  end if;
end $$;

create function public.comment_work(p_work bigint, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.work := private.need_ticket(p_work, false);
begin
  insert into private.work_notes (work_id, by_id, body) values (v.id, v_me, private.clean(p_text, 2000, 'Write something first.'));
  perform private.tell_team((private.who(v_me) ->> 'name') || ' wrote on DEV-' || v.id || ': ' || v.title, '/board/' || v.id, private.work_people(v));
end $$;

-- A screenshot goes straight from the browser to private storage. This gives it a place, and close_work checks that it arrived.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('work-proof', 'work-proof', false, 5242880, array['image/png', 'image/jpeg', 'image/webp']);
create function public.start_proof(p_work bigint, p_name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.work := private.need_ticket(p_work);
  v_id uuid;
begin
  delete from private.proofs f where f.by_id = v_me and f.note_id is null and f.at < now() - interval '1 day';
  if (select count(*) from private.proofs f where f.by_id = v_me and f.note_id is null) >= 30 then raise exception 'Too many screenshots are waiting. Try again tomorrow.'; end if;
  insert into private.proofs (work_id, by_id, name) values (v.id, v_me, private.clean(p_name, 120, 'Choose a screenshot first.')) returning id into v_id;
  return v_id;
end $$;
create function private.my_proof(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select private.on_team() and exists (select 1 from private.proofs f where f.by_id = auth.uid() and f.note_id is null and p_name = f.work_id || '/' || f.id);
$$;
create policy work_proof_read on storage.objects for select to authenticated using (bucket_id = 'work-proof' and private.on_team());
create policy work_proof_add on storage.objects for insert to authenticated with check (bucket_id = 'work-proof' and private.my_proof(name));

create function public.close_work(p_work bigint, p_note text, p_link text, p_files uuid[]) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.work := private.need_ticket(p_work);
  v_text text := private.clean(p_note, 2000, 'Write what was done.');
  v_link text := private.github_link(p_link);
  v_files uuid[] := array(select distinct f from unnest(p_files) f where f is not null);
  v_note bigint;
begin
  if cardinality(v_files) = 0 then raise exception 'Add a screenshot as proof to close this ticket.'; end if;
  if cardinality(v_files) > 5 then raise exception 'You can add up to 5 screenshots.'; end if;
  if (select count(*) from private.proofs f join storage.objects s on s.bucket_id = 'work-proof' and s.name = f.work_id || '/' || f.id where f.id = any (v_files) and f.work_id = v.id and f.by_id = v_me and f.note_id is null) <> cardinality(v_files) then
    raise exception 'A screenshot did not arrive. Please try again.';
  end if;
  insert into private.work_notes (work_id, by_id, kind, body, link) values (v.id, v_me, 'closed', v_text, v_link) returning id into v_note;
  update private.proofs f set note_id = v_note where f.id = any (v_files);
  update private.work w set state = 'done', closed_at = now(), closed_by = v_me where w.id = v.id;
  update private.errors e set fixed_at = now(), fixed_by = v_me where e.id = v.error_id and e.fixed_at is null;
  perform private.log_work('work_closed', v);
  perform private.tell_team((private.who(v_me) ->> 'name') || ' closed DEV-' || v.id || ': ' || v.title, '/board/' || v.id);
end $$;

create function public.reopen_work(p_work bigint, p_why text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.work := private.need_ticket(p_work, false);
begin
  if v.closed_at is null then raise exception 'This ticket is already open.'; end if;
  insert into private.work_notes (work_id, by_id, kind, body) values (v.id, v_me, 'opened', private.clean(p_why, 2000, 'Write why it is opened again.'));
  -- The recorded error may have a newer ticket by now
  update private.work w set state = 'todo', closed_at = null, closed_by = null, error_id = case when exists (select 1 from private.work o where o.error_id = v.error_id and o.closed_at is null) then null else w.error_id end where w.id = v.id;
  perform private.log_work('work_opened', v);
  perform private.tell_team('DEV-' || v.id || ' was opened again: ' || v.title, '/board/' || v.id);
end $$;

create function private.work_json(w private.work) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', w.id, 'type', w.type, 'kind', w.kind, 'title', w.title, 'project_id', w.project_id, 'project', (select x.name from private.projects x where x.id = w.project_id), 'urgent', w.urgent, 'due_on', w.due_on, 'state', w.state,
    'for', private.who(w.assignee_id), 'by', private.who(w.raised_by), 'raised_at', w.raised_at, 'closed_by', private.who(w.closed_by), 'closed_at', w.closed_at);
$$;
-- Every open ticket, and the 300 closed last
create function public.team_work() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_team();
  return coalesce((select jsonb_agg(private.work_json(w) order by w.urgent desc, w.due_on nulls last, w.id desc) from private.work w where w.closed_at is null), '[]')
    || coalesce((select jsonb_agg(private.work_json(c) order by c.closed_at desc) from (select * from private.work w where w.closed_at is not null order by w.closed_at desc limit 300) c), '[]');
end $$;
create function public.work_page(p_work bigint) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v private.work;
begin
  perform private.need_team();
  select w.* into v from private.work w where w.id = p_work;
  if v.id is null then return null; end if;
  return private.work_json(v) || jsonb_build_object('details', v.details,
    'error', (select jsonb_build_object('page', e.page, 'message', e.message, 'count', e.count, 'last_at', e.last_at) from private.errors e where e.id = v.error_id),
    'notes', coalesce((select jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'body', n.body, 'link', n.link, 'at', n.at, 'by', private.who(n.by_id) ->> 'name',
      'proofs', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name) order by f.at) from private.proofs f where f.note_id = n.id), '[]')) order by n.id) from private.work_notes n where n.work_id = v.id), '[]'));
end $$;
create function public.proof_place(p_proof uuid) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_team();
  return (select f.work_id || '/' || f.id from private.proofs f where f.id = p_proof and f.note_id is not null);
end $$;

-- ---------- who did what ----------
create function public.team_people() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := private.need_team();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.full_name, 'is_me', p.id = v_me, 'roles', x.roles, 'ready', private.staff_ready(p.id), 'employee_id', (select s.employee_id from private.staff s where s.user_id = p.id), 'last_in', u.last_sign_in_at,
      'open', (select count(*) from private.work w where w.assignee_id = p.id and w.closed_at is null), 'done', (select count(*) from private.work w where w.closed_by = p.id),
      'projects', coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'name', j.name) order by j.id desc) from private.projects j where j.status not in ('completed', 'stopped') and (j.lead_id = p.id or exists (select 1 from private.work w where w.project_id = j.id and w.assignee_id = p.id and w.closed_at is null))), '[]')) order by p.full_name, p.id)
    from (select r.user_id, jsonb_agg(r.role order by r.role) as roles from public.user_roles r where r.role <> 'builder' group by r.user_id) x join public.profiles p on p.id = x.user_id join auth.users u on u.id = p.id), '[]');
end $$;
-- The same columns as read_activity. Only work on projects and tickets, by anyone on the team.
create function public.work_log(p_limit int default 50, p_user uuid default null, p_project bigint default null, p_before bigint default null)
returns table (id bigint, at timestamptz, area text, action text, actor text, subject text, details jsonb) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_team();
  return query select l.id, l.at, l.area, l.action, a.full_name, null::text, l.details from public.activity_log l left join public.profiles a on a.id = l.actor_id
    where l.area = 'technical' and l.action ~ '^(work|project)_' and (p_user is null or l.actor_id = p_user) and (p_project is null or l.details ->> 'project' = p_project::text) and (p_before is null or l.id < p_before)
    order by l.id desc limit least(greatest(p_limit, 1), 100);
end $$;

-- ---------- chat ----------
-- A room is "all", "p" with the number of a project, or "u" with the id of a person.
create function private.open_room(p_room text, out o_project bigint, out o_to uuid) language plpgsql stable security definer set search_path = '' as $$
begin
  if p_room = 'all' then return; end if;
  if p_room ~ '^p[0-9]{1,15}$' then select x.id into o_project from private.projects x where x.id = substr(p_room, 2)::bigint;
  elsif p_room ~ '^u[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then select u.id into o_to from auth.users u where u.id = substr(p_room, 2)::uuid and u.id <> auth.uid() and private.is_team(u.id); end if;
  if o_project is null and o_to is null then raise exception 'This chat was not found.'; end if;
end $$;
create function private.room_chat(p_project bigint, p_to uuid) returns setof private.chat language sql stable security definer set search_path = '' as $$
  select c.* from private.chat c where case when p_to is not null then (c.from_id = auth.uid() and c.to_id = p_to) or (c.from_id = p_to and c.to_id = auth.uid())
    when p_project is not null then c.project_id = p_project else c.project_id is null and c.to_id is null end;
$$;

create function public.say_chat(p_room text, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v_text text := private.clean(p_text, 2000, 'Write something first.');
  v_project bigint;
  v_to uuid;
begin
  select * into v_project, v_to from private.open_room(p_room);
  insert into private.chat (project_id, to_id, from_id, body) values (v_project, v_to, v_me, v_text);
  -- @Name tells that person, unless it is a private chat
  if v_to is null and strpos(v_text, '@') > 0 then
    perform private.tell_team((private.who(v_me) ->> 'name') || ' mentioned you in the chat', '/chat/' || p_room, array(select p.id from public.profiles p where private.is_team(p.id) and strpos(lower(v_text), '@' || lower(p.full_name)) > 0));
  end if;
end $$;

-- Reading a room also marks it as read, so the app asks only while the person is looking at it.
create function public.read_chat(p_room text, p_after bigint default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v_project bigint;
  v_to uuid;
  v_list jsonb;
begin
  select * into v_project, v_to from private.open_room(p_room);
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'at', c.at, 'by', coalesce(private.who(c.from_id) ->> 'name', 'A closed account'), 'mine', c.from_id is not distinct from v_me) order by c.id), '[]') into v_list
    from (select * from private.room_chat(v_project, v_to) m where m.id > coalesce(p_after, 0) order by m.id desc limit 100) c;
  if jsonb_array_length(v_list) > 0 then
    insert into private.chat_read as r (user_id, room, upto) values (v_me, p_room, (v_list -> -1 ->> 'id')::bigint) on conflict (user_id, room) do update set upto = greatest(r.upto, excluded.upto);
  end if;
  return v_list;
end $$;

create function private.unread(p_room text, p_project bigint, p_to uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from private.room_chat(p_project, p_to) c where c.from_id is distinct from auth.uid() and c.id > coalesce((select r.upto from private.chat_read r where r.user_id = auth.uid() and r.room = p_room), 0)
    -- Someone new does not start with years of unread messages
    and c.at >= (select min(g.granted_at) from public.user_roles g where g.user_id = auth.uid() and g.role <> 'builder');
$$;
create function public.chat_rooms() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := private.need_team();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('room', x.room, 'kind', x.kind, 'name', x.name, 'unread', private.unread(x.room, x.project, x.person)) order by x.sort, x.name) from (
    select 'all' as room, 'all' as kind, 'Everyone' as name, null::bigint as project, null::uuid as person, 0 as sort
    union all select 'p' || j.id, 'project', j.name, j.id, null, 1 from private.projects j where j.status not in ('completed', 'stopped') or exists (select 1 from private.chat c where c.project_id = j.id)
    union all select 'u' || p.id, 'person', p.full_name, null, p.id, 2 from public.profiles p where p.id <> v_me and private.is_team(p.id)) x), '[]');
end $$;

-- ---------- notifications ----------
create function public.team_notifications(p_before bigint default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := private.need_team();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'body', x.body, 'href', x.href, 'at', x.at, 'fresh', x.read_at is null, 'by', private.who(x.by_id) ->> 'name') order by x.id desc)
    from (select * from private.team_news n where n.user_id = v_me and (p_before is null or n.id < p_before) order by n.id desc limit 50) x), '[]');
end $$;
-- p_upto is the newest one the person saw. Read ones are kept for 90 days.
create function public.read_team_notifications(p_upto bigint) returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := private.need_team();
begin
  update private.team_news n set read_at = now() where n.user_id = v_me and n.read_at is null and n.id <= p_upto;
  delete from private.team_news n where n.user_id = v_me and n.read_at < now() - interval '90 days';
end $$;
create function public.team_badges() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := private.need_team();
begin
  return jsonb_build_object('board', (select count(*) from private.work w where w.assignee_id = v_me and w.closed_at is null), 'notifications', (select count(*) from private.team_news n where n.user_id = v_me and n.read_at is null),
    'chat', (select coalesce(sum((r ->> 'unread')::int), 0) from jsonb_array_elements(public.chat_rooms()) r));
end $$;

-- ---------- open only what is needed ----------
alter table private.staff enable row level security;
alter table private.staff_numbers enable row level security;
alter table private.projects enable row level security;
alter table private.work enable row level security;
alter table private.work_notes enable row level security;
alter table private.proofs enable row level security;
alter table private.chat enable row level security;
alter table private.chat_read enable row level security;
alter table private.team_news enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
grant execute on function private.on_team(), private.my_proof(text) to authenticated;
grant execute on function public.my_staff(), public.save_staff(text, text, text, text, text, text), public.team_staff(uuid), public.save_project(text, text, uuid, bigint), public.link_project(bigint, text, text), public.move_project(bigint, text, text), public.team_projects(), public.list_errors(),
  public.raise_work(text, text, text, text, bigint, uuid, boolean, date, bigint), public.move_work(bigint, text, text), public.change_work(bigint, uuid, boolean, date), public.comment_work(bigint, text), public.start_proof(bigint, text), public.close_work(bigint, text, text, uuid[]), public.reopen_work(bigint, text),
  public.team_work(), public.work_page(bigint), public.proof_place(uuid), public.team_people(), public.work_log(int, uuid, bigint, bigint), public.say_chat(text, text), public.read_chat(text, bigint), public.chat_rooms(), public.team_notifications(bigint), public.read_team_notifications(bigint), public.team_badges() to authenticated;
