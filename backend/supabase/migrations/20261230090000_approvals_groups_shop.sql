-- Admins give the last yes on finished work, put developers in groups, and add our own agents to the shop.

-- ---------- approvals ----------
-- A ticket in "check" has its proof and waits for an admin. A project waits when someone asked for it to be completed.
alter table private.work add column sent_by uuid references auth.users (id) on delete set null, add column sent_at timestamptz, add column approved_by uuid references auth.users (id) on delete set null,
  add constraint work_sent check ((state = 'check') = (sent_at is not null));
alter table private.work_notes drop constraint work_notes_kind_check, add constraint work_notes_kind_check check (kind in ('said', 'closed', 'opened', 'sent', 'approved', 'returned'));
alter table private.projects add column asked_by uuid references auth.users (id) on delete set null, add column asked_at timestamptz;

create function private.is_lead() returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_role('admin') or private.has_role('super_admin');
$$;
create function private.leads() returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct r.user_id), '{}') from public.user_roles r where r.role in ('admin', 'super_admin');
$$;

create or replace function public.move_work(p_work bigint, p_from text, p_to text) returns void language plpgsql security definer set search_path = '' as $$
declare v private.work;
begin
  perform private.need_team(); v := private.need_ticket(p_work);
  if v.state is distinct from p_from then raise exception 'This ticket was already moved. Reload the page.'; end if;
  if p_to = 'done' then raise exception 'Add a screenshot as proof to close this ticket.'; end if;
  if p_to = 'check' then raise exception 'Add a screenshot as proof to send this ticket for approval.'; end if;
  if p_to is null or p_to not in ('todo', 'doing') or p_to = v.state then raise exception 'Choose a different step.'; end if;
  update private.work w set state = p_to, sent_by = null, sent_at = null where w.id = v.id;
  perform private.log_work('work_moved', v, jsonb_build_object('to', p_to));
  perform private.tell_team('DEV-' || v.id || ' is now in ' || case p_to when 'todo' then 'To do' else 'Doing' end || ': ' || v.title, '/board/' || v.id, private.work_people(v));
end $$;

-- From a developer the proof goes to an admin. An admin who adds the proof gives the last yes at the same time.
create or replace function public.close_work(p_work bigint, p_note text, p_link text, p_files uuid[]) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v_lead boolean := private.is_lead();
  v private.work := private.need_ticket(p_work);
  v_text text := private.clean(p_note, 2000, 'Write what was done.');
  v_link text := private.github_link(p_link);
  v_files uuid[] := array(select distinct f from unnest(p_files) f where f is not null);
  v_note bigint;
begin
  if v.state = 'check' then raise exception 'This ticket is already waiting for approval.'; end if;
  if cardinality(v_files) = 0 then raise exception 'Add a screenshot as proof to close this ticket.'; end if;
  if cardinality(v_files) > 5 then raise exception 'You can add up to 5 screenshots.'; end if;
  if (select count(*) from private.proofs f join storage.objects s on s.bucket_id = 'work-proof' and s.name = f.work_id || '/' || f.id where f.id = any (v_files) and f.work_id = v.id and f.by_id = v_me and f.note_id is null) <> cardinality(v_files) then
    raise exception 'A screenshot did not arrive. Please try again.';
  end if;
  insert into private.work_notes (work_id, by_id, kind, body, link) values (v.id, v_me, case when v_lead then 'closed' else 'sent' end, v_text, v_link) returning id into v_note;
  update private.proofs f set note_id = v_note where f.id = any (v_files);
  if not v_lead then
    update private.work w set state = 'check', sent_by = v_me, sent_at = now() where w.id = v.id;
    perform private.log_work('work_sent', v);
    perform private.tell_team((private.who(v_me) ->> 'name') || ' finished DEV-' || v.id || ' and asks for your approval: ' || v.title, '/board/' || v.id, private.leads() || private.work_people(v));
    return;
  end if;
  update private.work w set state = 'done', closed_at = now(), closed_by = v_me, approved_by = v_me where w.id = v.id;
  update private.errors e set fixed_at = now(), fixed_by = v_me where e.id = v.error_id and e.fixed_at is null;
  perform private.log_work('work_closed', v);
  perform private.tell_team((private.who(v_me) ->> 'name') || ' closed DEV-' || v.id || ': ' || v.title, '/board/' || v.id);
end $$;

-- The last yes or no of an admin. The person who sent the proof stays the one who closed it.
create function public.decide_work(p_work bigint, p_yes boolean, p_text text default '') returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_lead();
  v private.work := private.need_ticket(p_work);
  v_text text := btrim(coalesce(p_text, ''));
begin
  if v.state <> 'check' then raise exception 'This ticket is not waiting for approval. Reload the page.'; end if;
  if p_yes is null then raise exception 'Choose an answer.'; end if;
  if p_yes then
    if char_length(v_text) > 2000 then raise exception 'Please keep it under 2000 letters.'; end if;
    insert into private.work_notes (work_id, by_id, kind, body) values (v.id, v_me, 'approved', v_text);
    update private.work w set state = 'done', closed_at = now(), closed_by = v.sent_by, approved_by = v_me, sent_by = null, sent_at = null where w.id = v.id;
    update private.errors e set fixed_at = now(), fixed_by = v.sent_by where e.id = v.error_id and e.fixed_at is null;
    perform private.log_work('work_approved', v);
    perform private.tell_team((private.who(v_me) ->> 'name') || ' approved DEV-' || v.id || ', so it is closed: ' || v.title, '/board/' || v.id);
  else
    insert into private.work_notes (work_id, by_id, kind, body) values (v.id, v_me, 'returned', private.clean(v_text, 2000, 'Write what is still missing.'));
    update private.work w set state = 'doing', sent_by = null, sent_at = null where w.id = v.id;
    perform private.log_work('work_returned', v);
    perform private.tell_team((private.who(v_me) ->> 'name') || ' sent DEV-' || v.id || ' back: ' || v.title, '/board/' || v.id, array_remove(private.work_people(v) || v.sent_by, null));
  end if;
end $$;

create or replace function public.reopen_work(p_work bigint, p_why text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.work := private.need_ticket(p_work, false);
begin
  if v.closed_at is null then raise exception 'This ticket is already open.'; end if;
  insert into private.work_notes (work_id, by_id, kind, body) values (v.id, v_me, 'opened', private.clean(p_why, 2000, 'Write why it is opened again.'));
  -- The recorded error may have a newer ticket by now
  update private.work w set state = 'todo', closed_at = null, closed_by = null, approved_by = null, error_id = case when exists (select 1 from private.work o where o.error_id = v.error_id and o.closed_at is null) then null else w.error_id end where w.id = v.id;
  perform private.log_work('work_opened', v);
  perform private.tell_team('DEV-' || v.id || ' was opened again: ' || v.title, '/board/' || v.id);
end $$;

create or replace function private.work_json(w private.work) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', w.id, 'type', w.type, 'kind', w.kind, 'title', w.title, 'project_id', w.project_id, 'project', (select x.name from private.projects x where x.id = w.project_id), 'urgent', w.urgent, 'due_on', w.due_on, 'state', w.state,
    'for', private.who(w.assignee_id), 'by', private.who(w.raised_by), 'raised_at', w.raised_at, 'sent_by', private.who(w.sent_by), 'sent_at', w.sent_at, 'closed_by', private.who(w.closed_by), 'closed_at', w.closed_at, 'approved_by', private.who(w.approved_by));
$$;

-- A project that moves to another step no longer waits for a yes.
create function private.project_step() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> old.status then new.asked_by := null; new.asked_at := null; end if;
  return new;
end $$;
create trigger project_step before update of status on private.projects for each row execute function private.project_step();
create function private.can_finish(p private.projects) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p.is_platform then raise exception 'This is the platform itself. It stays live.'; end if;
  if p.status <> 'live' then raise exception 'A project must be live before it can be completed.'; end if;
  if p.repo = '' then raise exception 'Add the GitHub link first.'; end if;
  if exists (select 1 from private.work w where w.project_id = p.id and w.closed_at is null) then raise exception 'Close the open tickets of this project first.'; end if;
end $$;

create or replace function public.move_project(p_project bigint, p_from text, p_to text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.projects := private.need_project(p_project);
begin
  if v.status is distinct from p_from then raise exception 'This project was already moved. Reload the page.'; end if;
  if p_to is null or p_to not in ('building', 'testing', 'live', 'completed', 'stopped') or p_to = v.status then raise exception 'Choose a different step.'; end if;
  if v.is_platform and p_to in ('completed', 'stopped') then raise exception 'This is the platform itself. It stays live.'; end if;
  if v.order_id is not null and not ((v.status = 'live' and p_to = 'completed') or (v.status = 'completed' and p_to = 'live')) then raise exception 'This project follows order EZ-%. An admin moves the order.', v.order_id; end if;
  if p_to = 'completed' then perform private.can_finish(v); end if;
  if 'completed' in (p_to, v.status) and not private.is_lead() then raise exception 'An admin gives the last yes on this. Ask for approval instead.'; end if;
  update private.projects x set status = p_to, live_at = case when p_to = 'live' then coalesce(x.live_at, now()) else x.live_at end, completed_at = case when p_to = 'completed' then now() end where x.id = v.id;
  perform private.log('technical', 'project_moved', v_me, null, jsonb_build_object('project', v.id::text, 'name', v.name, 'to', p_to));
  perform private.tell_team(v.name || case p_to when 'building' then ' is being built' when 'testing' then ' is now being tested' when 'live' then ' is live' when 'completed' then ' is approved and completed' else ' was stopped' end, '/projects/' || v.id);
end $$;
create function public.ask_project(p_project bigint) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v private.projects := private.need_project(p_project);
begin
  if v.asked_at is not null then raise exception 'This project is already waiting for approval.'; end if;
  perform private.can_finish(v);
  update private.projects x set asked_by = v_me, asked_at = now() where x.id = v.id;
  perform private.log('technical', 'project_asked', v_me, null, jsonb_build_object('project', v.id::text, 'name', v.name));
  perform private.tell_team((private.who(v_me) ->> 'name') || ' says ' || v.name || ' is done and asks for your approval', '/projects/' || v.id, private.leads());
end $$;
create function public.decide_project(p_project bigint, p_yes boolean, p_text text default '') returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_lead();
  v private.projects := private.need_project(p_project);
  v_text text;
begin
  if v.asked_at is null then raise exception 'This project is not waiting for approval. Reload the page.'; end if;
  if p_yes is null then raise exception 'Choose an answer.'; end if;
  if p_yes then perform public.move_project(v.id, v.status, 'completed'); return; end if;
  v_text := private.clean(p_text, 1000, 'Write what is still missing.');
  update private.projects x set asked_by = null, asked_at = null where x.id = v.id;
  -- The reason goes to the chat of the project, where everyone can answer it
  insert into private.chat (project_id, from_id, body) values (v.id, v_me, 'Not completed yet: ' || v_text);
  perform private.log('technical', 'project_returned', v_me, null, jsonb_build_object('project', v.id::text, 'name', v.name));
  perform private.tell_team((private.who(v_me) ->> 'name') || ' did not approve ' || v.name || ' yet. The reason is in its chat', '/chat/p' || v.id, array_remove(array[v.asked_by, v.lead_id], null));
end $$;

-- ---------- groups of developers ----------
create table private.groups (
  id bigint generated always as identity primary key,
  name text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index groups_name on private.groups (lower(name));
create table private.group_people (group_id bigint not null references private.groups (id) on delete cascade, user_id uuid not null references auth.users (id) on delete cascade, primary key (group_id, user_id));
create index group_people_user on private.group_people (user_id);
alter table private.projects add column group_id bigint references private.groups (id) on delete set null;
create index projects_group on private.projects (group_id);

create function private.group_ids(p_group bigint) returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(m.user_id), '{}') from private.group_people m where m.group_id = p_group;
$$;
-- Without p_group it makes a new one.
create function public.save_group(p_name text, p_people uuid[], p_group bigint default null) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_lead();
  v_name text := private.clean(p_name, 60, 'Write the name of the group.');
  v_people uuid[] := array(select distinct x from unnest(p_people) x where x is not null);
  v_old uuid[];
  v_id bigint := p_group;
  v_one uuid;
begin
  if cardinality(v_people) = 0 then raise exception 'Choose at least one developer.'; end if;
  foreach v_one in array v_people loop
    perform private.need_member(v_one);
    if not exists (select 1 from public.user_roles r where r.user_id = v_one and r.role = 'developer') then raise exception 'A group is for core developers only.'; end if;
  end loop;
  perform pg_advisory_xact_lock(hashtext('ezd_groups'));
  if exists (select 1 from private.groups g where lower(g.name) = lower(v_name) and g.id is distinct from p_group) then raise exception 'Another group already has this name.'; end if;
  if v_id is null then insert into private.groups (name, created_by) values (v_name, v_me) returning id into v_id;
  else
    update private.groups g set name = v_name where g.id = v_id;
    if not found then raise exception 'This group was not found.'; end if;
  end if;
  v_old := private.group_ids(v_id);
  delete from private.group_people m where m.group_id = v_id and m.user_id <> all (v_people);
  insert into private.group_people (group_id, user_id) select v_id, x from unnest(v_people) x on conflict do nothing;
  perform private.log('technical', case when p_group is null then 'group_added' else 'group_changed' end, v_me, null, jsonb_build_object('name', v_name));
  for v_one in select x from unnest(v_people) x where x <> all (v_old) loop perform private.tell_team('You are now in the group ' || v_name, '/developers/' || v_one, array[v_one]); end loop;
  return v_id;
end $$;
create function public.delete_group(p_group bigint) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_lead();
  v_name text;
begin
  delete from private.groups g where g.id = p_group returning g.name into v_name;
  if v_name is null then raise exception 'This group was not found.'; end if;
  perform private.log('technical', 'group_deleted', v_me, null, jsonb_build_object('name', v_name));
end $$;
-- Gives a project to a group, or takes it back when p_group is empty.
create function public.give_project(p_project bigint, p_group bigint) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.need_lead();
  v private.projects := private.need_project(p_project);
  v_name text;
begin
  if p_group is not null then
    select g.name into v_name from private.groups g where g.id = p_group for key share;
    if v_name is null then raise exception 'This group was not found.'; end if;
    if v.status in ('completed', 'stopped') then raise exception 'This project is not being worked on any more.'; end if;
  end if;
  if v.group_id is not distinct from p_group then return; end if;
  update private.projects x set group_id = p_group where x.id = v.id;
  perform private.log('technical', 'project_given', v_me, null, jsonb_build_object('project', v.id::text, 'name', v.name, 'to', coalesce(v_name, 'nobody')));
  if p_group is not null then perform private.tell_team('Your group ' || v_name || ' now works on ' || v.name, '/projects/' || v.id, private.group_ids(p_group)); end if;
end $$;
create function public.team_groups() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_team();
  return coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name,
      'people', coalesce((select jsonb_agg(private.who(m.user_id) order by p.full_name) from private.group_people m join public.profiles p on p.id = m.user_id where m.group_id = g.id), '[]'),
      'projects', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name) order by x.id desc) from private.projects x where x.group_id = g.id and x.status not in ('completed', 'stopped')), '[]')) order by g.name) from private.groups g), '[]');
end $$;

create or replace function public.team_projects() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_team();
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'about', x.about, 'status', x.status, 'order_id', x.order_id, 'is_platform', x.is_platform, 'lead', private.who(x.lead_id), 'repo', x.repo, 'live_url', x.live_url,
      'group', (select jsonb_build_object('id', g.id, 'name', g.name) from private.groups g where g.id = x.group_id), 'asked_by', private.who(x.asked_by), 'asked_at', x.asked_at,
      'live_at', x.live_at, 'completed_at', x.completed_at, 'created_at', x.created_at,
      'open', (select count(*) from private.work w where w.project_id = x.id and w.closed_at is null), 'done', (select count(*) from private.work w where w.project_id = x.id and w.closed_at is not null),
      -- Open error tickets, and errors the platform recorded that have no ticket yet
      'errors', coalesce((select jsonb_agg(w.kind order by w.id desc) from private.work w where w.project_id = x.id and w.type = 'error' and w.closed_at is null), '[]')
        || case when x.is_platform then coalesce((select jsonb_agg('Recorded error'::text) from private.errors e where e.fixed_at is null and not exists (select 1 from private.work w where w.error_id = e.id and w.closed_at is null)), '[]') else '[]' end)
    order by x.is_platform, x.id desc) from private.projects x), '[]');
end $$;
-- Someone works on a project when they lead it, are in its group, or have an open ticket of it.
create or replace function public.team_people() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := private.need_team();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.full_name, 'is_me', p.id = v_me, 'roles', x.roles, 'ready', private.staff_ready(p.id), 'employee_id', (select s.employee_id from private.staff s where s.user_id = p.id), 'last_in', u.last_sign_in_at,
      'open', (select count(*) from private.work w where w.assignee_id = p.id and w.closed_at is null), 'doing', (select count(*) from private.work w where w.assignee_id = p.id and w.state = 'doing'), 'done', (select count(*) from private.work w where w.closed_by = p.id),
      'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name) order by g.name) from private.group_people m join private.groups g on g.id = m.group_id where m.user_id = p.id), '[]'),
      'projects', coalesce((select jsonb_agg(jsonb_build_object('id', j.id, 'name', j.name) order by j.id desc) from private.projects j where j.status not in ('completed', 'stopped') and (j.lead_id = p.id or exists (select 1 from private.group_people m where m.group_id = j.group_id and m.user_id = p.id) or exists (select 1 from private.work w where w.project_id = j.id and w.assignee_id = p.id and w.closed_at is null))), '[]')) order by p.full_name, p.id)
    from (select r.user_id, jsonb_agg(r.role order by r.role) as roles from public.user_roles r where r.role <> 'builder' group by r.user_id) x join public.profiles p on p.id = x.user_id join auth.users u on u.id = p.id), '[]');
end $$;
create or replace function public.work_log(p_limit int default 50, p_user uuid default null, p_project bigint default null, p_before bigint default null)
returns table (id bigint, at timestamptz, area text, action text, actor text, subject text, details jsonb) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_team();
  return query select l.id, l.at, l.area, l.action, a.full_name, null::text, l.details from public.activity_log l left join public.profiles a on a.id = l.actor_id
    where l.area = 'technical' and l.action ~ '^(work|project|group)_' and (p_user is null or l.actor_id = p_user) and (p_project is null or l.details ->> 'project' = p_project::text) and (p_before is null or l.id < p_before)
    order by l.id desc limit least(greatest(p_limit, 1), 100);
end $$;
-- A ticket that waits for a yes is not work for the person who sent it, but for the admins.
create or replace function public.team_badges() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_me uuid := private.need_team();
begin
  return jsonb_build_object('board', (select count(*) from private.work w where w.assignee_id = v_me and w.closed_at is null and w.state <> 'check'), 'notifications', (select count(*) from private.team_news n where n.user_id = v_me and n.read_at is null),
    'approvals', case when private.is_lead() then (select count(*) from private.work w where w.state = 'check') + (select count(*) from private.projects x where x.asked_at is not null) else 0 end,
    'chat', (select coalesce(sum((r ->> 'unread')::int), 0) from jsonb_array_elements(public.chat_rooms()) r));
end $$;

-- ---------- our own agents, added from the admin shop ----------
-- They have the same page as an agent from a seller, but no seller and no commission. A paid order becomes a project of the team.
alter table public.bots add column listing jsonb, add constraint bots_listing check (listing is null or builder_id is null);
create sequence private.shop_agent_numbers;

create function public.save_shop_agent(p_data jsonb, p_bot text default null) returns text language plpgsql security definer set search_path = '' as $$
declare
  v jsonb;
  v_id text := p_bot;
  v_missing text;
begin
  perform private.need_admin('reviews');
  v := private.clean_agent(p_data);
  -- The demo link is optional here: our own agents often get their demo later
  select string_agg(f.label, ', ' order by f.ord) into v_missing from private.agent_fields() with ordinality f(key, label, longest, low, high, ord) where f.key <> 'demo' and not v ? f.key;
  if v_missing is not null then raise exception 'Still to fill in: %.', v_missing; end if;
  perform pg_advisory_xact_lock(hashtext('ezd_bot_names'));
  if exists (select 1 from public.bots b where lower(b.name) = lower(v ->> 'name') and b.id is distinct from p_bot) then raise exception 'Another agent already has this name. Choose a different one.'; end if;
  if v_id is null then
    v_id := 'ez-' || nextval('private.shop_agent_numbers');
    insert into public.bots (id, name, price, days, listing) values (v_id, v ->> 'name', (v ->> 'price')::int, (v ->> 'days')::int, v);
  else
    update public.bots b set name = v ->> 'name', price = (v ->> 'price')::int, days = (v ->> 'days')::int, listing = v where b.id = v_id and b.listing is not null;
    if not found then raise exception 'This agent was not found.'; end if;
  end if;
  perform private.log('admin', case when p_bot is null then 'shop_agent_added' else 'shop_agent_changed' end, auth.uid(), null, jsonb_build_object('bot', v ->> 'name'));
  return v_id;
end $$;

drop function public.team_bots();
create function public.team_bots() returns table (id text, name text, hidden boolean, orders bigint, seller text, listing jsonb) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('reviews');
  return query select b.id, b.name, b.hidden, (select count(*) from public.order_bots x where x.bot_id = b.id), (select s.name from public.builders s where s.user_id = b.builder_id), b.listing from public.bots b order by b.name;
end $$;
create or replace function public.shop_agents() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := private.signed_in();
begin
  return coalesce((select jsonb_agg(b.listing || jsonb_build_object('id', b.id, 'bot', b.id, 'by', 'EzyDhandha', 'ours', true, 'mine', false) order by substr(b.id, 4)::bigint desc) from public.bots b where b.listing is not null and not b.hidden and not b.paused), '[]')
    || coalesce((select jsonb_agg(a.live || jsonb_build_object('id', a.id, 'bot', a.bot_id, 'by', b.name, 'ours', false, 'mine', a.builder_id = v_user) order by a.live_at desc)
      from public.agents a join public.bots x on x.id = a.bot_id join public.builders b on b.user_id = a.builder_id where a.live is not null and not x.hidden and not x.paused), '[]');
end $$;

-- For the public All bots page, without signing in. Only our own agents that are on sale. The page of an agent holds nothing private.
create function public.website_agents() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(b.listing || jsonb_build_object('id', b.id) order by substr(b.id, 4)::bigint desc), '[]') from public.bots b where b.listing is not null and not b.hidden and not b.paused;
$$;

-- ---------- open only what is needed ----------
grant execute on function public.website_agents() to anon, authenticated;
alter table private.groups enable row level security;
alter table private.group_people enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all sequences in schema private from public, anon, authenticated;
grant execute on function public.decide_work(bigint, boolean, text), public.ask_project(bigint), public.decide_project(bigint, boolean, text), public.save_group(text, uuid[], bigint), public.delete_group(bigint), public.give_project(bigint, bigint), public.team_groups(),
  public.save_shop_agent(jsonb, text), public.team_bots() to authenticated;
