-- The super admin dashboard: the team and its powers, blocked accounts, money rules, switches, appeals and business numbers.
-- Every function here is for super admins only, except site_status and send_appeal.
-- Nobody can block, reset or decide something about themselves, so there is always a second person.

-- ---------- the team ----------
create function public.set_powers(p_user uuid, p_powers text[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  if p_user = auth.uid() then raise exception 'You cannot change your own work. Ask another super admin.'; end if;
  perform private.check_powers(p_powers);
  update public.user_roles r set powers = p_powers where r.user_id = p_user and r.role = 'admin';
  if not found then raise exception 'This person is not an admin.'; end if;
  perform private.log('owner', 'powers_set', auth.uid(), p_user, jsonb_build_object('powers', array_to_string(p_powers, ', ')));
end $$;

-- For a lost phone. The next sign-in with the right password sets up a new one.
create function public.reset_code(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  if p_user = auth.uid() then raise exception 'You cannot reset your own phone code. Ask another super admin.'; end if;
  delete from auth.mfa_factors f where f.user_id = p_user;
  if not found then raise exception 'This person has no phone code yet.'; end if;
  delete from auth.sessions s where s.user_id = p_user;
  perform private.log('owner', 'code_reset', auth.uid(), p_user);
end $$;

-- ---------- blocked accounts ----------
create table public.blocked_people (
  user_id uuid primary key references auth.users (id) on delete cascade,
  reason text not null,
  blocked_by uuid references auth.users (id) on delete set null,
  blocked_at timestamptz not null default now()
);
alter table public.blocked_people enable row level security;
revoke all on public.blocked_people from anon, authenticated;

create function private.person_json(p_user uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', u.id, 'name', p.full_name, 'email', u.email, 'since', u.created_at, 'is_me', u.id = auth.uid(),
    'roles', coalesce((select jsonb_agg(r.role order by r.role) from public.user_roles r where r.user_id = u.id), '[]'),
    'business', (select nullif(b.name, '') from public.business_members m join public.businesses b on b.id = m.business_id where m.user_id = u.id limit 1),
    'block', (select jsonb_build_object('reason', x.reason, 'by', y.full_name, 'at', x.blocked_at) from public.blocked_people x left join public.profiles y on y.id = x.blocked_by where x.user_id = u.id))
  from auth.users u join public.profiles p on p.id = u.id where u.id = p_user;
$$;

-- Shows nothing until someone is searched for, so nobody scrolls through every client.
create function public.find_people(p_text text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v text := lower(btrim(coalesce(p_text, '')));
begin
  perform private.need('super_admin');
  if char_length(v) < 3 then raise exception 'Type at least 3 letters.'; end if;
  return coalesce((select jsonb_agg(private.person_json(f.id) order by f.full_name) from (
    select p.id, p.full_name from public.profiles p join auth.users u on u.id = p.id
    where strpos(lower(p.full_name), v) > 0 or strpos(lower(u.email), v) > 0
      or exists (select 1 from public.business_members m join public.businesses b on b.id = m.business_id where m.user_id = p.id and strpos(lower(b.name), v) > 0)
    order by p.full_name limit 20) f), '[]');
end $$;

create function public.list_blocked() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  return coalesce((select jsonb_agg(private.person_json(b.user_id) order by b.blocked_at desc) from public.blocked_people b), '[]');
end $$;

-- Signs the person out, stops new sign-ins and takes their agents off sale. Their orders and records stay.
create function public.block_person(p_user uuid, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
declare v_reason text;
begin
  perform private.need('super_admin');
  if p_user = auth.uid() then raise exception 'You cannot block yourself.'; end if;
  v_reason := private.clean(p_reason, 300, 'Write why.');
  -- The same lock as remove_role, so two super admins cannot block each other at the same moment.
  perform pg_advisory_xact_lock(hashtext('ezd_user_roles'));
  perform private.need('super_admin');
  if not exists (select 1 from auth.users u where u.id = p_user) then raise exception 'This account was not found.'; end if;
  insert into public.blocked_people (user_id, reason, blocked_by) values (p_user, v_reason, auth.uid()) on conflict do nothing;
  if not found then raise exception 'This account is already blocked.'; end if;
  update auth.users u set banned_until = now() + interval '100 years' where u.id = p_user;
  delete from auth.sessions s where s.user_id = p_user;
  update public.bots b set paused = true where b.builder_id = p_user;
  perform private.cancel_invites_of(p_user);
  perform private.log('owner', 'person_blocked', auth.uid(), p_user, jsonb_build_object('reason', v_reason));
end $$;

-- A builder's agents stay paused. The builder puts them back on sale.
create function public.unblock_person(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  delete from public.blocked_people b where b.user_id = p_user;
  if not found then raise exception 'This account is not blocked.'; end if;
  update auth.users u set banned_until = null where u.id = p_user;
  perform private.log('owner', 'person_unblocked', auth.uid(), p_user);
end $$;

-- ---------- settings ----------
create table private.notice (only_one boolean primary key default true check (only_one), body text not null default '');
insert into private.notice default values;

create function private.setting(p_key text) returns int language sql stable security definer set search_path = '' as $$
  select s.value from private.settings s where s.key = p_key;
$$;

create function public.read_settings() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  return (select jsonb_object_agg(s.key, s.value) from private.settings s) || jsonb_build_object('notice', (select n.body from private.notice n));
end $$;

create function private.set_setting(p_key text, p_value int) returns void language plpgsql security definer set search_path = '' as $$
declare v_old int;
begin
  select s.value into v_old from private.settings s where s.key = p_key for update;
  if v_old = p_value then return; end if;
  update private.settings s set value = p_value where s.key = p_key;
  perform private.log('owner', 'rule_changed', auth.uid(), null, jsonb_build_object('rule', p_key, 'from', v_old::text, 'to', p_value::text));
end $$;

-- Commission and payout days are copied onto each new order, so old orders keep theirs. The refund limit counts at once.
create function public.set_money_rules(p_commission int, p_refund_limit int, p_payout_days int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  if p_commission is null or p_commission not between 0 and 50 then raise exception 'Enter a commission from 0 to 50.'; end if;
  if p_refund_limit is null or p_refund_limit not between 0 and 1000000 then raise exception 'Enter a refund limit from 0 to 10,00,000 rupees.'; end if;
  if p_payout_days is null or p_payout_days not between 0 and 60 then raise exception 'Enter from 0 to 60 days.'; end if;
  perform private.set_setting('commission', p_commission);
  perform private.set_setting('payout_days', p_payout_days);
  perform private.set_setting('refund_limit', p_refund_limit);
end $$;

create function public.set_switch(p_key text, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  if p_on is null or p_key is null or p_key not in ('orders_open', 'builders_open') then raise exception 'This setting was not found.'; end if;
  perform private.set_setting(p_key, p_on::int);
end $$;

create function public.set_notice(p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare v text := btrim(coalesce(p_text, ''));
begin
  perform private.need('super_admin');
  if char_length(v) > 200 then raise exception 'Please keep it under 200 letters.'; end if;
  update private.notice n set body = v where n.body <> v;
  if found then perform private.log('owner', case when v = '' then 'notice_removed' else 'notice_set' end, auth.uid(), null, jsonb_build_object('text', v)); end if;
end $$;

-- What the client and builder dashboards need to know
create function public.site_status() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.signed_in();
  return jsonb_build_object('orders_open', private.setting('orders_open') = 1, 'notice', (select n.body from private.notice n));
end $$;

-- ---------- appeals ----------
create function public.send_appeal(p_text text, p_agent bigint default null) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.signed_in();
  v_status text;
begin
  if p_agent is null then select b.status into v_status from public.builders b where b.user_id = v_user for update;
  else v_status := (private.my_agent(p_agent)).status; end if;
  if exists (select 1 from public.appeals a where a.user_id = v_user and a.agent_id is not distinct from p_agent) then raise exception 'You can ask only once, and you already did.'; end if;
  if v_status is distinct from 'rejected' then raise exception 'There is nothing to look at again.'; end if;
  insert into public.appeals (user_id, agent_id, body) values (v_user, p_agent, private.clean(p_text, 1000, 'Tell us why we should look again.'));
  perform private.log('account', 'appeal_sent', v_user, v_user);
end $$;

-- Who said no: for an application it is on the builder, for an agent it is the last review.
create function private.said_no(a public.appeals) returns uuid language sql stable security definer set search_path = '' as $$
  select case when a.agent_id is null then (select b.decided_by from public.builders b where b.user_id = a.user_id)
    else (select r.by from public.agent_reviews r where r.agent_id = a.agent_id and r.decision = 'reject' order by r.id desc limit 1) end;
$$;

-- An open appeal shows what was turned down. A finished one does not, because the builder may have changed it since.
create function public.list_appeals() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need('super_admin');
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'builder', b.name, 'person', p.full_name, 'email', u.email, 'body', a.body, 'sent_at', a.sent_at, 'status', a.status, 'answer', a.answer, 'decided_at', a.decided_at, 'decided_by', d.full_name,
      'agent_id', a.agent_id, 'agent', g.draft ->> 'name')
      || case when a.status = 'sent' then jsonb_build_object('builder_id', a.user_id, 'no_by', n.full_name, 'no_why', coalesce(g.answer, b.answer), 'about', b.about, 'past_work', b.past_work, 'portfolio', b.portfolio, 'github', b.github, 'linkedin', b.linkedin, 'files', private.files_json(b.user_id), 'listing', g.draft, 'comments', g.comments,
        'can_decide', a.user_id <> auth.uid() and private.said_no(a) is distinct from auth.uid()) else '{}' end
      order by a.status = 'sent' desc, case when a.status = 'sent' then a.id end, a.id desc)
    from public.appeals a join public.builders b on b.user_id = a.user_id join public.profiles p on p.id = a.user_id join auth.users u on u.id = a.user_id
    left join public.agents g on g.id = a.agent_id left join public.profiles d on d.id = a.decided_by left join public.profiles n on n.id = private.said_no(a)), '[]');
end $$;

-- Yes does not approve anything. It lets the builder fix and send it again, and the usual checks follow.
create function public.decide_appeal(p_appeal bigint, p_yes boolean, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.appeals;
  v_text text := private.clean(p_text, 500, 'Write an answer for the seller.');
begin
  perform private.need('super_admin');
  if p_yes is null then raise exception 'Choose yes or no.'; end if;
  select a.* into v from public.appeals a where a.id = p_appeal for update;
  if v.id is null or v.status <> 'sent' then raise exception 'This appeal is already decided.'; end if;
  perform private.not_builder(v.user_id);
  if private.said_no(v) = auth.uid() then raise exception 'You gave the first answer. Another super admin has to decide this.'; end if;
  update public.appeals a set status = case when p_yes then 'opened' else 'declined' end, answer = v_text, decided_by = auth.uid(), decided_at = now() where a.id = v.id;
  if p_yes and v.agent_id is null then update public.builders b set status = 'changes', answer = v_text where b.user_id = v.user_id and b.status = 'rejected';
  elsif p_yes then update public.agents a set status = 'changes', answer = v_text where a.id = v.agent_id and a.status = 'rejected'; end if;
  perform private.log('owner', case when p_yes then 'appeal_opened' else 'appeal_declined' end, auth.uid(), v.user_id);
end $$;

-- ---------- business numbers ----------
-- The last six months by Indian time, newest first. A new client is a business with its first order in that month.
-- Commission counts in the month an order is paid in full and accepted.
create function public.business_numbers() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  perform private.need('super_admin');
  return jsonb_build_object(
    'open', (select count(*) from public.orders o where o.stage < 7 and o.closed_at is null),
    'late', (select count(*) from public.orders o where o.stage < 7 and o.closed_at is null and o.ready_at is null and o.due_on < v_today),
    'months', (select jsonb_agg(jsonb_build_object('month', to_char(m.d, 'YYYY-MM-DD'),
        'received', (select coalesce(sum(p.amount), 0) from public.payments p where p.paid_at >= m.a and p.paid_at < m.z),
        'returned', (select coalesce(sum(r.amount), 0) from public.refunds r where r.status = 'returned' and r.decided_at >= m.a and r.decided_at < m.z),
        'paid_out', (select coalesce(sum(y.amount), 0) from public.payouts y where y.status = 'paid' and y.decided_at >= m.a and y.decided_at < m.z),
        'commission', (select coalesce(sum(s.commission), 0) from public.builders b cross join lateral private.sales(b.user_id) s join public.orders o on o.id = s.order_id where s.ready_on - o.payout_days * interval '1 day' >= m.a and s.ready_on - o.payout_days * interval '1 day' < m.z),
        'orders', (select count(*) from public.orders o where o.placed_at >= m.a and o.placed_at < m.z),
        'clients', (select count(*) from (select min(o.placed_at) as first from public.orders o group by o.business_id) f where f.first >= m.a and f.first < m.z)) order by m.d desc)
      from (select g.d::date as d, g.d at time zone 'Asia/Kolkata' as a, (g.d + interval '1 month') at time zone 'Asia/Kolkata' as z
        from generate_series(date_trunc('month', v_today::timestamp) - interval '5 months', date_trunc('month', v_today::timestamp), interval '1 month') g(d)) m));
end $$;

-- ---------- open only what is needed ----------
revoke all on all tables in schema private from public, anon, authenticated;
grant execute on function public.set_powers(uuid, text[]), public.reset_code(uuid), public.find_people(text), public.list_blocked(), public.block_person(uuid, text), public.unblock_person(uuid), public.read_settings(),
  public.set_money_rules(int, int, int), public.set_switch(text, boolean), public.set_notice(text), public.site_status(), public.send_appeal(text, bigint), public.list_appeals(), public.decide_appeal(bigint, boolean, text), public.business_numbers() to authenticated;
