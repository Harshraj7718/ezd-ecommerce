-- Numbers for the super admin dashboard: website visits, agents, quotes, refund causes and the team. And strikes, a formal warning to someone on the team.

-- ---------- website visits ----------
-- One count per browser per day. Nothing about the person is kept: no address, no name, no page.
create table private.visits (day date primary key, visits int not null default 0, fresh int not null default 0);

-- Only our own server may count, with the same key it uses to report errors.
create function public.count_visit(p_key text, p_fresh boolean) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.key_fits(p_key) then return false; end if;
  insert into private.visits as v (day, visits, fresh) values ((now() at time zone 'Asia/Kolkata')::date, 1, (p_fresh is true)::int)
    on conflict (day) do update set visits = v.visits + 1, fresh = v.fresh + excluded.fresh;
  return true;
end $$;

-- ---------- why a buyer wants money back ----------
alter table public.refunds add column cause text not null default 'other' check (cause in ('not_needed', 'late', 'not_working', 'not_agreed', 'price', 'other'));
drop function public.ask_refund(bigint, int, text);
create function public.ask_refund(p_payment bigint, p_amount int, p_why text, p_cause text default 'other') returns void language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.my_business();
  v_pay public.payments;
  v_left int;
begin
  select p.* into v_pay from public.payments p join public.orders o on o.id = p.order_id where p.id = p_payment and o.business_id = v_business for update of p;
  if v_pay.id is null then raise exception 'This payment was not found.'; end if;
  if exists (select 1 from public.refunds r where r.payment_id = v_pay.id and r.status = 'asked') then raise exception 'You already asked for this. We will answer soon.'; end if;
  v_left := v_pay.amount - coalesce((select sum(r.amount) from public.refunds r where r.payment_id = v_pay.id and r.status = 'returned'), 0);
  if p_amount is null or p_amount < 1 or p_amount > v_left then raise exception 'Enter an amount up to %.', v_left; end if;
  if p_cause is null or p_cause not in ('not_needed', 'late', 'not_working', 'not_agreed', 'price', 'other') then raise exception 'Choose the reason.'; end if;
  insert into public.refunds (payment_id, asked_by, amount, why, cause) values (v_pay.id, auth.uid(), p_amount, private.clean(p_why, 500, 'Tell us the reason.'), p_cause);
  perform private.log('account', 'refund_asked', auth.uid(), auth.uid(), jsonb_build_object('order', v_pay.order_id::text, 'amount', p_amount::text));
end $$;

-- ---------- strikes ----------
create table private.strikes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  by_id uuid references auth.users (id) on delete set null,
  reason text not null check (char_length(reason) between 1 and 500),
  at timestamptz not null default now(),
  taken_back_at timestamptz,
  taken_back_by uuid references auth.users (id) on delete set null
);
create index on private.strikes (user_id);

create function public.send_strike(p_user uuid, p_reason text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_reason text;
  v_count int;
begin
  perform private.need('super_admin');
  if p_user = auth.uid() then raise exception 'You cannot send a strike to yourself.'; end if;
  v_reason := private.clean(p_reason, 500, 'Write what went wrong.');
  -- One at a time for each person, so two strikes never carry the same number
  perform 1 from auth.users u where u.id = p_user for no key update;
  if not exists (select 1 from public.user_roles r where r.user_id = p_user and r.role in ('admin', 'developer')) then raise exception 'A strike is only for admins and core developers.'; end if;
  if exists (select 1 from public.user_roles r where r.user_id = p_user and r.role = 'super_admin') then raise exception 'A super admin cannot get a strike.'; end if;
  insert into private.strikes (user_id, by_id, reason) values (p_user, auth.uid(), v_reason);
  select count(*) into v_count from private.strikes s where s.user_id = p_user and s.taken_back_at is null;
  perform private.tell_team('You got strike ' || v_count || ': ' || v_reason, '/developers/' || p_user, array[p_user]);
  perform private.log('owner', 'strike_sent', auth.uid(), p_user, jsonb_build_object('reason', v_reason, 'number', v_count::text));
end $$;

create function public.take_back_strike(p_strike bigint) returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid;
begin
  perform private.need('super_admin');
  update private.strikes s set taken_back_at = now(), taken_back_by = auth.uid() where s.id = p_strike and s.taken_back_at is null and s.user_id <> auth.uid() returning s.user_id into v_user;
  if v_user is null then raise exception 'This strike was already taken back.'; end if;
  perform private.tell_team('A strike was taken back', '/developers/' || v_user, array[v_user]);
  perform private.log('owner', 'strike_taken_back', auth.uid(), v_user);
end $$;

-- Super admins see every strike. Everyone else on the team sees only their own.
create function public.team_strikes() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_me uuid := private.need_team();
  v_all boolean := private.has_role('super_admin');
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'user', s.user_id, 'reason', s.reason, 'at', s.at, 'by', private.who(s.by_id) ->> 'name') order by s.id)
    from private.strikes s where s.taken_back_at is null and (v_all or s.user_id = v_me)), '[]');
end $$;

-- ---------- a buyer says no to a quote ----------
alter table public.orders add column said_no text check (said_no in ('price', 'late', 'not_fit', 'someone_else', 'not_now', 'other')), add check (said_no is null or (closed_at is not null and accepted_at is null));
-- News for admins can open an order
alter table private.team_news drop constraint team_news_href_check, add constraint team_news_href_check check (href ~ '^/(board|projects|chat|developers|orders)/');

create function public.decline_quote(p_order bigint, p_price int, p_cause text, p_text text default '') returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.orders := private.my_order(p_order);
  v_text text := case when btrim(coalesce(p_text, '')) = '' then '' else private.clean(p_text, 300, '') end;
begin
  if v.stage <> 1 or v.accepted_at is not null then raise exception 'There is no quote to answer on this order.'; end if;
  if v.price is distinct from p_price then raise exception 'This quote has changed. Reload the page and read it again.'; end if;
  if p_cause is null or p_cause not in ('price', 'late', 'not_fit', 'someone_else', 'not_now', 'other') then raise exception 'Choose the reason.'; end if;
  if p_cause = 'other' and v_text = '' then raise exception 'Tell us the reason in a few words.'; end if;
  update public.orders o set closed_at = now(), close_reason = v_text, said_no = p_cause where o.id = v.id;
  perform private.tell_team(coalesce((select nullif(b.name, '') from public.businesses b where b.id = v.business_id), 'A buyer') || ' said no to the quote for EZ-' || v.id, '/orders/' || v.id,
    array(select r.user_id from public.user_roles r where r.role = 'admin' and 'orders' = any (r.powers)));
  perform private.tell(v.builder_id, 'EZ-' || v.id || ' was closed. The buyer said no to the quote', '/builder/earnings');
  perform private.log('account', 'quote_declined', auth.uid(), auth.uid(), jsonb_build_object('order', v.id::text));
end $$;
create or replace function private.order_json(o public.orders) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'stage', o.stage, 'placed_at', o.placed_at, 'note', o.note, 'wants_support', o.wants_support, 'team', o.team, 'scope', o.scope, 'price', o.price, 'days', o.days,
    'due_on', o.due_on, 'test_url', o.test_url, 'accepted_at', o.accepted_at, 'change_asked_at', o.change_asked_at, 'ready_at', o.ready_at, 'work_accepted_at', o.work_accepted_at, 'live_at', o.live_at,
    'closed_at', o.closed_at, 'close_reason', o.close_reason, 'said_no', o.said_no,
    'bots', (select jsonb_agg(jsonb_build_object('id', b.bot_id, 'name', b.name) order by b.place) from public.order_bots b where b.order_id = o.id),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'half', p.half, 'amount', p.amount, 'method', p.method, 'paid_at', p.paid_at,
        'refunds', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'amount', r.amount, 'status', r.status, 'answer', r.answer, 'asked_at', r.asked_at) order by r.id) from public.refunds r where r.payment_id = p.id), '[]')) order by p.half)
      from public.payments p where p.order_id = o.id), '[]'),
    'files', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'label', f.label, 'asked', f.asked, 'file_name', f.file_name, 'uploaded_at', f.uploaded_at) order by f.created_at, f.id)
      from public.order_files f where f.order_id = o.id and (f.asked or f.uploaded_at is not null)), '[]'));
$$;

-- ---------- the numbers ----------
create function public.owner_numbers() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_month date := date_trunc('month', v_today)::date;
begin
  perform private.need('super_admin');
  return jsonb_build_object(
    'visits', jsonb_build_object(
      'today', coalesce((select v.visits from private.visits v where v.day = v_today), 0),
      'month', coalesce((select sum(v.visits) from private.visits v where v.day >= v_month), 0),
      'people', coalesce((select sum(v.fresh) from private.visits v), 0),
      'days', (select jsonb_agg(jsonb_build_object('day', g.d::date, 'n', coalesce(v.visits, 0)) order by g.d) from generate_series(v_today::timestamp - interval '6 days', v_today::timestamp, interval '1 day') g(d) left join private.visits v on v.day = g.d::date)),
    -- Being built: the first half is paid and it is not handed over yet
    'building', coalesce((select jsonb_agg(jsonb_build_object('order', o.id, 'name', b.name, 'stage', o.stage, 'business', coalesce(nullif(x.name, ''), 'No name'), 'due', o.due_on) order by o.id, b.place)
      from public.orders o join public.order_bots b on b.order_id = o.id join public.businesses x on x.id = o.business_id where o.stage between 2 and 6 and o.closed_at is null), '[]'),
    'delivered', (select count(*) from public.orders o join public.order_bots b on b.order_id = o.id where o.stage = 7),
    'delivered_months', (select jsonb_agg(jsonb_build_object('month', g.d::date, 'n', (select count(*) from public.orders o join public.order_bots b on b.order_id = o.id where o.stage = 7 and o.live_at >= g.d at time zone 'Asia/Kolkata' and o.live_at < (g.d + interval '1 month') at time zone 'Asia/Kolkata')) order by g.d)
      from generate_series(v_month::timestamp - interval '5 months', v_month::timestamp, interval '1 month') g(d)),
    'accepted', (select count(*) from public.orders o where o.accepted_at is not null),
    -- A quote was sent and the buyer has not said yes
    'refused', coalesce((select jsonb_agg(jsonb_build_object('order', o.id, 'business_id', o.business_id, 'business', coalesce(nullif(x.name, ''), 'No name'), 'names', (select string_agg(b.name, ', ' order by b.place) from public.order_bots b where b.order_id = o.id), 'price', o.price,
        'state', case when o.said_no is not null then 'no' when o.closed_at is not null then 'closed' when o.change_asked_at is not null then 'change' else 'waiting' end, 'cause', o.said_no, 'reason', o.close_reason) order by o.closed_at is not null, o.id desc)
      from public.orders o join public.businesses x on x.id = o.business_id where o.accepted_at is null and o.price is not null and (o.stage = 1 or o.closed_at is not null)), '[]'),
    'no_causes', coalesce((select jsonb_object_agg(c.said_no, c.n) from (select o.said_no, count(*) as n from public.orders o where o.said_no is not null group by o.said_no) c), '{}'),
    'refunds', (select jsonb_build_object('asked', count(*) filter (where r.status = 'asked'), 'returned', count(*) filter (where r.status = 'returned'), 'declined', count(*) filter (where r.status = 'declined')) from public.refunds r),
    'causes', coalesce((select jsonb_object_agg(c.cause, c.n) from (select r.cause, count(*) as n from public.refunds r group by r.cause) c), '{}'),
    'team', coalesce((select jsonb_agg(jsonb_build_object('id', t.user_id, 'name', p.full_name, 'roles', t.roles, 'powers', coalesce((select to_jsonb(r.powers) from public.user_roles r where r.user_id = t.user_id and r.role = 'admin'), '[]'), 'seen', s.seen, 'today', coalesce((s.seen at time zone 'Asia/Kolkata')::date = v_today, false),
        'strikes', (select count(*) from private.strikes k where k.user_id = t.user_id and k.taken_back_at is null)) order by p.full_name, p.id)
      from (select r.user_id, jsonb_agg(r.role order by r.role) as roles from public.user_roles r where r.role <> 'builder' group by r.user_id) t
      join public.profiles p on p.id = t.user_id join auth.users u on u.id = t.user_id
      cross join lateral (select greatest(u.last_sign_in_at, (select max(x.last_seen) from private.team_sessions x where x.user_id = t.user_id)) as seen) s), '[]'));
end $$;

-- ---------- open only what is needed ----------
alter table private.visits enable row level security;
alter table private.strikes enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all sequences in schema private from public, anon, authenticated;
revoke all on function public.count_visit(text, boolean), public.ask_refund(bigint, int, text, text), public.send_strike(uuid, text), public.take_back_strike(bigint), public.team_strikes(), public.decline_quote(bigint, int, text, text), public.owner_numbers() from public, anon, authenticated;
grant execute on function public.count_visit(text, boolean) to anon, authenticated;
grant execute on function public.ask_refund(bigint, int, text, text), public.send_strike(uuid, text), public.take_back_strike(bigint), public.team_strikes(), public.decline_quote(bigint, int, text, text), public.owner_numbers() to authenticated;
