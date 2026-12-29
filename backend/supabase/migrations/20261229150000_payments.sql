-- Online payment. Razorpay holds the payment page; this keeps which link belongs to which half, and records the money once.

-- Only our own server may say that money arrived. It proves itself with a key, and only a fingerprint of it is kept here.
-- Set it once on the live database: select private.set_pay_key('a long random text');
create table private.pay_key (only_one boolean primary key default true check (only_one), hash bytea not null);

create table private.pay_links (
  id text primary key check (id ~ '^plink_[A-Za-z0-9]{6,40}$'),
  order_id bigint not null references public.orders (id),
  half smallint not null check (half in (1, 2)),
  amount int not null check (amount > 0),
  url text not null check (url ~ '^https://[^\s"<>]+$'),
  test boolean not null,
  state text not null default 'open' check (state in ('open', 'paid', 'closed', 'extra')),
  payment_ref text not null default '',
  made_at timestamptz not null default now(),
  done_at timestamptz
);
-- One open link for each half, so nobody pays the same half through two links.
create unique index one_open_pay_link on private.pay_links (order_id, half) where state = 'open';

create function private.set_pay_key(p_key text) returns text language plpgsql security definer set search_path = '' as $$
begin
  if char_length(coalesce(p_key, '')) < 20 then raise exception 'Use a longer key.'; end if;
  insert into private.pay_key (hash) values (sha256(convert_to(p_key, 'UTF8'))) on conflict (only_one) do update set hash = excluded.hash;
  return 'Done';
end $$;
create function private.need_pay_key(p_key text) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.pay_key k where k.hash = sha256(convert_to(coalesce(p_key, ''), 'UTF8'))) then raise exception 'Not allowed.' using errcode = '42501'; end if;
end $$;

-- Which half has to be paid now, or null
create function private.half_due(o public.orders) returns smallint language sql stable security definer set search_path = '' as $$
  select case when o.closed_at is not null then null
    when o.accepted_at is not null and not exists (select 1 from public.payments p where p.order_id = o.id and p.half = 1) then 1
    when o.work_accepted_at is not null and not exists (select 1 from public.payments p where p.order_id = o.id and p.half = 2) then 2 end::smallint;
$$;

-- ---------- for the client ----------
create function public.pay_due(p_order bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v public.orders := private.my_order(p_order);
  v_half smallint := private.half_due(v);
begin
  if v_half is null then raise exception 'There is nothing to pay on this order right now.'; end if;
  return jsonb_build_object('half', v_half, 'amount', case v_half when 1 then (v.price + 1) / 2 else v.price / 2 end,
    'link', (select l.id from private.pay_links l where l.order_id = v.id and l.half = v_half and l.state = 'open'));
end $$;

-- Links that were opened and not finished yet, so the page can ask Razorpay how they went.
create function public.my_pay_links() returns text[] language plpgsql stable security definer set search_path = '' as $$
declare v_business uuid := private.my_business();
begin
  return array(select l.id from private.pay_links l join public.orders o on o.id = l.order_id where o.business_id = v_business and l.state = 'open' order by l.made_at desc limit 10);
end $$;

-- ---------- for our own server ----------
-- Gives back the link to use. If two clicks made two links, the first one wins and the server cancels the other.
create function public.keep_pay_link(p_key text, p_order bigint, p_half int, p_amount int, p_id text, p_url text, p_test boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v public.orders;
  l private.pay_links;
begin
  perform private.need_pay_key(p_key);
  select o.* into v from public.orders o where o.id = p_order for update;
  if v.id is null or private.half_due(v) is distinct from p_half::smallint or p_amount is distinct from (case p_half when 1 then (v.price + 1) / 2 else v.price / 2 end) then
    raise exception 'This payment has changed. Reload the page.';
  end if;
  insert into private.pay_links (id, order_id, half, amount, url, test) values (p_id, v.id, p_half, p_amount, p_url, p_test) on conflict (order_id, half) where state = 'open' do nothing;
  select x.* into l from private.pay_links x where x.order_id = v.id and x.half = p_half and x.state = 'open';
  return jsonb_build_object('id', l.id, 'url', l.url);
end $$;

create function public.order_pay_links(p_key text, p_order bigint) returns text[] language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_pay_key(p_key);
  return array(select l.id from private.pay_links l where l.order_id = p_order and l.state = 'open');
end $$;

-- What Razorpay said about a link. Safe to call many times: the money is recorded once.
create function public.finish_pay_link(p_key text, p_id text, p_paid boolean, p_amount int default 0, p_ref text default '', p_method text default '') returns text language plpgsql security definer set search_path = '' as $$
declare
  l private.pay_links;
  v public.orders;
  v_order bigint;
  v_ticket bigint;
begin
  perform private.need_pay_key(p_key);
  select x.order_id into v_order from private.pay_links x where x.id = p_id;
  if v_order is null then return 'unknown'; end if;
  -- The order is always locked first, the same as everywhere else.
  select o.* into v from public.orders o where o.id = v_order for update;
  select x.* into l from private.pay_links x where x.id = p_id for update;
  if l.state in ('paid', 'extra') then return l.state; end if;
  if p_paid is not true then
    update private.pay_links x set state = 'closed', done_at = now() where x.id = l.id and x.state = 'open';
    return 'closed';
  end if;
  if p_amount is distinct from l.amount then raise exception 'The amount does not match the quote.'; end if;
  if private.half_due(v) is distinct from l.half then
    -- Money we did not expect: the half was already paid another way, or the order was closed. A person has to send it back.
    update private.pay_links x set state = 'extra', payment_ref = left(coalesce(p_ref, ''), 60), done_at = now() where x.id = l.id;
    insert into public.tickets (business_id, order_id, title, urgent) values (v.business_id, v.id, 'Extra payment for EZ-' || v.id, true) returning id into v_ticket;
    insert into public.ticket_messages (ticket_id, body) values (v_ticket, 'An online payment of ' || l.amount || ' rupees arrived for EZ-' || v.id || ', but nothing was due. It has to be sent back. Razorpay reference: ' || left(coalesce(p_ref, ''), 60));
    return 'extra';
  end if;
  insert into public.payments (order_id, half, amount, method) values (v.id, l.half, l.amount, left('Razorpay' || case when l.test then ' test' else '' end || coalesce(', ' || nullif(btrim(p_method), ''), '') || coalesce(', ' || nullif(btrim(p_ref), ''), ''), 80));
  if l.half = 1 then update public.orders o set stage = 2, due_on = coalesce(o.due_on, (now() at time zone 'Asia/Kolkata')::date + v.days) where o.id = v.id; end if;
  update private.pay_links x set state = 'paid', payment_ref = left(coalesce(p_ref, ''), 60), done_at = now() where x.id = l.id;
  perform private.log('account', 'paid_online', null, v.placed_by, jsonb_build_object('order', v.id::text, 'amount', l.amount::text));
  return 'paid';
end $$;

-- ---------- open only what is needed ----------
alter table private.pay_key enable row level security;
alter table private.pay_links enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
grant execute on function public.pay_due(bigint), public.my_pay_links() to authenticated;
grant execute on function public.keep_pay_link(text, bigint, int, int, text, text, boolean), public.order_pay_links(text, bigint), public.finish_pay_link(text, text, boolean, int, text, text) to anon;
