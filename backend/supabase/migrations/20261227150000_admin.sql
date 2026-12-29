-- The admin dashboard: quotes, order steps, payments received, tickets, refunds, clients and what is on sale.
-- Admins and super admins may use it. Core developers may not: they never see client data.
-- Nobody can work on an order of their own business, so no one approves their own money.

-- The rules a super admin can change. The two switches are 1 for on and 0 for off.
create table private.settings (key text primary key, value int not null);
insert into private.settings values ('refund_limit', 5000), ('commission', 15), ('payout_days', 7), ('orders_open', 1), ('builders_open', 1);

-- Each admin does one or more kinds of work: orders (with refunds), reviews (builders, agents, payouts, shop) and support (tickets).
-- A super admin can do all of it.
create function private.can(p_power text) returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_role('super_admin') or (private.has_role('admin') and exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin' and p_power = any (r.powers)));
$$;

create function private.need_admin(p_power text, p_or text default null) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.can(p_power) or coalesce(private.can(p_or), false)) then
    raise exception 'You do not have access to this.' using errcode = '42501';
  end if;
end $$;

create function private.not_own(p_business uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.business_members m where m.user_id = auth.uid() and m.business_id = p_business) then
    raise exception 'This is your own order. Another admin has to handle it.';
  end if;
end $$;

create function private.not_builder(p_builder uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_builder = auth.uid() then raise exception 'This is your own work. Another admin has to handle it.'; end if;
end $$;

-- Finds an order to change and holds it until the change is done.
create function private.team_order(p_order bigint) returns public.orders language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  perform private.need_admin('orders');
  select o.* into v from public.orders o where o.id = p_order for update;
  if v.id is null then raise exception 'This order was not found.'; end if;
  perform private.not_own(v.business_id);
  perform private.not_builder(v.builder_id);
  if v.closed_at is not null then raise exception 'This order is closed.'; end if;
  return v;
end $$;

create function private.log_order(p_action text, p_order bigint, p_details jsonb default '{}') returns void language sql security definer set search_path = '' as $$
  select private.log('admin', p_action, auth.uid(), null, jsonb_build_object('order', p_order::text) || p_details);
$$;

-- ---------- reading ----------
create function public.team_orders() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('orders');
  return coalesce((select jsonb_agg(private.order_json(o) || jsonb_build_object('business_id', o.business_id, 'business', coalesce(nullif(b.name, ''), p.full_name, 'No name'), 'client', p.full_name, 'email', u.email, 'builder', (select x.name from public.builders x where x.user_id = o.builder_id), 'commission', o.commission,
      'list_price', (select l.price from public.order_bots ob join public.bots l on l.id = ob.bot_id where ob.order_id = o.id and l.price is not null and (select count(*) from public.order_bots n where n.order_id = o.id) = 1), 'list_days', (select l.days from public.order_bots ob join public.bots l on l.id = ob.bot_id where ob.order_id = o.id and l.price is not null and (select count(*) from public.order_bots n where n.order_id = o.id) = 1), 'waiting_since',
      (select min(m.at) from public.order_messages m where m.order_id = o.id and not m.from_team and m.id > coalesce((select max(t.id) from public.order_messages t where t.order_id = o.id and t.from_team), 0))) order by o.id desc)
    from public.orders o join public.businesses b on b.id = o.business_id
    left join public.profiles p on p.id = o.placed_by left join auth.users u on u.id = o.placed_by), '[]');
end $$;

create function public.team_order_messages(p_order bigint) returns table (id bigint, body text, at timestamptz, from_team boolean, author text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('orders');
  return query select m.id, m.body, m.at, m.from_team, coalesce(p.full_name, case when m.from_team then 'EzyDhandha team' else 'Closed account' end)
    from public.order_messages m left join public.profiles p on p.id = m.author_id where m.order_id = p_order order by m.id;
end $$;

create function public.team_tickets() returns table (id bigint, title text, is_open boolean, urgent boolean, opened_at timestamptz, order_id bigint, answered boolean, last_at timestamptz, business_id uuid, business text, client text, email text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('support');
  return query select t.id, t.title, t.is_open, t.urgent, t.opened_at, t.order_id, l.from_team, l.at, t.business_id, coalesce(nullif(b.name, ''), p.full_name, 'No name'), p.full_name, u.email::text
    from public.tickets t join public.businesses b on b.id = t.business_id left join public.profiles p on p.id = t.opened_by left join auth.users u on u.id = t.opened_by
    left join lateral (select m.from_team, m.at from public.ticket_messages m where m.ticket_id = t.id order by m.id desc limit 1) l on true
    order by t.is_open desc, t.urgent desc, l.from_team, l.at;
end $$;

create function public.team_ticket_messages(p_ticket bigint) returns table (id bigint, body text, at timestamptz, from_team boolean, author text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('support');
  return query select m.id, m.body, m.at, m.from_team, coalesce(p.full_name, case when m.from_team then 'EzyDhandha team' else 'Closed account' end)
    from public.ticket_messages m left join public.profiles p on p.id = m.author_id where m.ticket_id = p_ticket order by m.id;
end $$;

-- can_decide is false when the amount needs a super admin.
create function public.team_refunds() returns table (id bigint, amount int, why text, asked_at timestamptz, status text, answer text, decided_at timestamptz, decided_by text, order_id bigint, half smallint, paid int, business text, can_decide boolean, refund_limit int)
language plpgsql stable security definer set search_path = '' as $$
declare v_limit int := (select s.value from private.settings s where s.key = 'refund_limit');
begin
  perform private.need_admin('orders');
  return query select r.id, r.amount, r.why, r.asked_at, r.status, r.answer, r.decided_at, d.full_name, p.order_id, p.half, p.amount, coalesce(nullif(b.name, ''), a.full_name, 'No name'),
      r.amount <= v_limit or private.has_role('super_admin'), v_limit
    from public.refunds r join public.payments p on p.id = r.payment_id join public.orders o on o.id = p.order_id join public.businesses b on b.id = o.business_id
    left join public.profiles a on a.id = r.asked_by left join public.profiles d on d.id = r.decided_by
    order by r.status = 'asked' desc, case when r.status = 'asked' then r.id end, r.id desc;
end $$;

-- Accounts that belong to the team and never ordered anything are left out.
create function public.team_clients() returns table (id uuid, name text, social text, website text, since timestamptz, people jsonb, orders bigint, paid bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('orders', 'support');
  return query select b.id, coalesce(nullif(b.name, ''), (select p.full_name from public.business_members m join public.profiles p on p.id = m.user_id where m.business_id = b.id order by m.is_owner desc limit 1), 'No name'), b.social, b.website, b.created_at,
      coalesce((select jsonb_agg(jsonb_build_object('name', p.full_name, 'email', u.email, 'is_owner', m.is_owner) order by m.is_owner desc, m.joined_at) from public.business_members m join public.profiles p on p.id = m.user_id join auth.users u on u.id = m.user_id where m.business_id = b.id), '[]'),
      (select count(*) from public.orders o where o.business_id = b.id),
      (select coalesce(sum(p.amount), 0) from public.payments p join public.orders o on o.id = p.order_id where o.business_id = b.id) - (select coalesce(sum(r.amount), 0) from public.refunds r join public.payments p on p.id = r.payment_id join public.orders o on o.id = p.order_id where o.business_id = b.id and r.status = 'returned')
    from public.businesses b
    where exists (select 1 from public.orders o where o.business_id = b.id) or exists (select 1 from public.tickets t where t.business_id = b.id)
      or not exists (select 1 from public.business_members m join public.user_roles r on r.user_id = m.user_id where m.business_id = b.id and r.role <> 'builder')
    order by b.created_at desc;
end $$;

create function public.team_bots() returns table (id text, name text, hidden boolean, orders bigint) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('reviews');
  return query select b.id, b.name, b.hidden, (select count(*) from public.order_bots x where x.bot_id = b.id) from public.bots b order by b.name;
end $$;

-- ---------- orders ----------
-- Also replaces a quote the client has not accepted yet.
create function public.send_quote(p_order bigint, p_price int, p_days int, p_scope text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.team_order(p_order);
begin
  if v.stage > 1 or v.accepted_at is not null then raise exception 'The buyer already accepted the quote. It cannot be changed.'; end if;
  if p_price is null or p_price not between 100 and 10000000 then raise exception 'Enter a price between 100 and 1,00,00,000 rupees.'; end if;
  if p_days is null or p_days not between 1 and 365 then raise exception 'Enter between 1 and 365 days.'; end if;
  update public.orders o set stage = 1, price = p_price, days = p_days, scope = private.clean(p_scope, 1000, 'Write what is included.'), change_asked_at = null where o.id = v.id;
  perform private.log_order('quote_sent', v.id, jsonb_build_object('price', p_price::text));
end $$;

-- For money that arrived outside the website. The amount always comes from the accepted quote.
create function public.record_payment(p_order bigint, p_half int, p_method text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders := private.team_order(p_order);
  v_amount int;
begin
  if p_half is null or p_half not in (1, 2) then raise exception 'Choose the first or second half.'; end if;
  if v.accepted_at is null then raise exception 'The buyer has not accepted the quote yet.'; end if;
  if p_half = 2 and v.work_accepted_at is null then raise exception 'The buyer has not accepted the work yet.'; end if;
  if exists (select 1 from public.payments p where p.order_id = v.id and p.half = p_half) then raise exception 'This payment is already recorded.'; end if;
  v_amount := case p_half when 1 then (v.price + 1) / 2 else v.price / 2 end;
  insert into public.payments (order_id, half, amount, method) values (v.id, p_half, v_amount, private.clean(p_method, 80, 'Write how it was paid.'));
  if p_half = 1 then
    update public.orders o set stage = 2, due_on = coalesce(o.due_on, (now() at time zone 'Asia/Kolkata')::date + v.days) where o.id = v.id;
  end if;
  perform private.log_order('payment_recorded', v.id, jsonb_build_object('amount', v_amount::text));
end $$;

-- One step forward, or one back after a mistake. p_from is the step the admin saw, so two clicks move it once.
create function public.move_order(p_order bigint, p_from int, p_to int) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.team_order(p_order);
begin
  if v.stage is distinct from p_from then raise exception 'Someone already moved this order. Reload the page.'; end if;
  if v.stage < 2 then raise exception 'Work starts when the first half is paid.'; end if;
  if v.stage = 7 then raise exception 'This order is already live.'; end if;
  if p_to is null or abs(p_to - v.stage) <> 1 or p_to not between 2 and 7 then raise exception 'Move the order one step at a time.'; end if;
  if v.work_accepted_at is not null and p_to < v.stage then raise exception 'The buyer already accepted the work.'; end if;
  if p_to = 7 and not exists (select 1 from public.payments p where p.order_id = v.id and p.half = 2) then raise exception 'The second half is not paid yet.'; end if;
  update public.orders o set stage = p_to, live_at = case when p_to = 7 then now() end, ready_at = case when p_to >= v.stage then o.ready_at end where o.id = v.id;
  perform private.log_order('order_moved', v.id, jsonb_build_object('step', p_to::text));
end $$;

create function public.mark_ready(p_order bigint, p_url text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders := private.team_order(p_order);
  v_url text := nullif(btrim(coalesce(p_url, '')), '');
begin
  if v.stage <> 6 then raise exception 'Move the order to Testing first.'; end if;
  if v.work_accepted_at is not null then raise exception 'The buyer already accepted the work.'; end if;
  if v_url is not null and (v_url !~ '^https://[^\s]+$' or char_length(v_url) > 500) then raise exception 'The test link must start with https://'; end if;
  update public.orders o set ready_at = now(), change_asked_at = null, test_url = v_url where o.id = v.id;
  perform private.log_order('work_ready', v.id);
end $$;

create function public.set_order_team(p_order bigint, p_team text, p_due date) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.team_order(p_order);
begin
  if char_length(coalesce(p_team, '')) > 80 then raise exception 'Please shorten the team name.'; end if;
  if p_due is distinct from v.due_on and p_due is not null and p_due < v.placed_at::date then raise exception 'The date is before the order was placed.'; end if;
  update public.orders o set team = btrim(coalesce(p_team, '')), due_on = p_due where o.id = v.id;
  perform private.log_order('team_set', v.id, jsonb_build_object('team', btrim(coalesce(p_team, '')), 'due', coalesce(p_due::text, '')));
end $$;

create function public.reply_order(p_order bigint, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.team_order(p_order);
begin
  insert into public.order_messages (order_id, author_id, from_team, body) values (v.id, auth.uid(), true, private.clean(p_text, 1000, 'Write a message first.'));
end $$;

create function public.ask_file(p_order bigint, p_label text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.team_order(p_order);
begin
  if (select count(*) from public.order_files f where f.order_id = v.id) >= 40 then raise exception 'This order already has 40 files.'; end if;
  insert into public.order_files (order_id, label) values (v.id, private.clean(p_label, 80, 'Write which file you need.'));
  perform private.log_order('file_asked', v.id);
end $$;

create function public.drop_file_ask(p_order bigint, p_file uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.team_order(p_order);
begin
  delete from public.order_files f where f.id = p_file and f.order_id = v.id and f.uploaded_at is null;
  if not found then raise exception 'The buyer already sent this file.'; end if;
end $$;

-- A paid order can be closed only when it is not live yet and every rupee has gone back to the client.
create function public.close_order(p_order bigint, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.team_order(p_order);
begin
  if exists (select 1 from public.payments p where p.order_id = v.id and (v.stage = 7 or p.amount > coalesce((select sum(r.amount) from public.refunds r where r.payment_id = p.id and r.status = 'returned'), 0))) then raise exception 'This order is paid, so it cannot be closed. Finish it or handle a refund.'; end if;
  update public.orders o set closed_at = now(), close_reason = private.clean(p_reason, 300, 'Tell the buyer why.') where o.id = v.id;
  perform private.log_order('order_closed', v.id);
end $$;

-- ---------- tickets ----------
create function public.answer_ticket(p_ticket bigint, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare v_open boolean;
begin
  perform private.need_admin('support');
  select t.is_open into v_open from public.tickets t where t.id = p_ticket for update;
  if v_open is null then raise exception 'This ticket was not found.'; end if;
  if not v_open then raise exception 'This ticket is closed. Open it again first.'; end if;
  insert into public.ticket_messages (ticket_id, author_id, from_team, body) values (p_ticket, auth.uid(), true, private.clean(p_text, 1000, 'Write a reply first.'));
  perform private.log('admin', 'ticket_answered', auth.uid(), null, jsonb_build_object('ticket', p_ticket::text));
end $$;

create function public.set_ticket(p_ticket bigint, p_open boolean, p_urgent boolean) returns void language plpgsql security definer set search_path = '' as $$
declare v public.tickets;
begin
  perform private.need_admin('support');
  select t.* into v from public.tickets t where t.id = p_ticket for update;
  if v.id is null then raise exception 'This ticket was not found.'; end if;
  update public.tickets t set is_open = coalesce(p_open, t.is_open), urgent = coalesce(p_urgent, t.urgent) where t.id = p_ticket;
  if p_open is distinct from v.is_open and p_open is not null then
    perform private.log('admin', case when p_open then 'ticket_opened_again' else 'ticket_closed' end, auth.uid(), null, jsonb_build_object('ticket', p_ticket::text));
  end if;
end $$;

-- ---------- refunds ----------
-- Yes is pressed after the money has been sent back by hand. Above the limit only a super admin can press it.
create function public.decide_refund(p_refund bigint, p_yes boolean, p_answer text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.refunds;
  v_order public.orders;
begin
  perform private.need_admin('orders');
  select r.* into v from public.refunds r where r.id = p_refund for update;
  if v.id is null or v.status <> 'asked' then raise exception 'This refund is already decided.'; end if;
  if p_yes is null then raise exception 'Choose yes or no.'; end if;
  select o.* into v_order from public.orders o join public.payments p on p.order_id = o.id where p.id = v.payment_id;
  perform private.not_own(v_order.business_id);
  perform private.not_builder(v_order.builder_id);
  if v.amount > (select s.value from private.settings s where s.key = 'refund_limit') and not private.has_role('super_admin') then
    raise exception 'This refund is above your limit. A super admin has to decide it.' using errcode = '42501';
  end if;
  update public.refunds r set status = case when p_yes then 'returned' else 'declined' end, answer = private.clean(p_answer, 500, 'Write a short answer for the buyer.'), decided_by = auth.uid(), decided_at = now() where r.id = v.id;
  perform private.log_order(case when p_yes then 'refund_returned' else 'refund_declined' end, v_order.id, jsonb_build_object('amount', v.amount::text));
end $$;

-- ---------- shop ----------
create function public.set_bot_sale(p_bot text, p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_admin('reviews');
  update public.bots b set hidden = not p_on where b.id = p_bot and p_on is not null;
  if not found then raise exception 'This bot was not found.'; end if;
  perform private.log('admin', case when p_on then 'bot_on_sale' else 'bot_off_sale' end, auth.uid(), null, jsonb_build_object('bot', (select b.name from public.bots b where b.id = p_bot)));
end $$;

-- ---------- files clients sent ----------
create function private.team_file(p_power text) returns boolean language sql stable security definer set search_path = '' as $$
  select private.can(p_power);
$$;
create policy order_files_team on storage.objects for select to authenticated using (bucket_id = 'order-files' and private.team_file('orders'));

-- ---------- open only what is needed ----------
revoke all on all tables in schema private from public, anon, authenticated;
grant execute on function private.team_file(text) to authenticated;
grant execute on function public.team_orders(), public.team_order_messages(bigint), public.team_tickets(), public.team_ticket_messages(bigint), public.team_refunds(), public.team_clients(), public.team_bots(),
  public.send_quote(bigint, int, int, text), public.record_payment(bigint, int, text), public.move_order(bigint, int, int), public.mark_ready(bigint, text), public.set_order_team(bigint, text, date), public.reply_order(bigint, text),
  public.ask_file(bigint, text), public.drop_file_ask(bigint, uuid), public.close_order(bigint, text), public.answer_ticket(bigint, text), public.set_ticket(bigint, boolean, boolean), public.decide_refund(bigint, boolean, text), public.set_bot_sale(text, boolean) to authenticated;
