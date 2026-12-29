-- The client dashboard: businesses, orders, quotes, payments, files and help.
-- Same rule as the base: no table is open from outside, every request goes through a function below.
-- Each person belongs to one business, and sees only that business.

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 80),
  social text not null default '' check (social = '' or social ~ '^https?://'),
  website text not null default '' check (website = '' or website ~ '^https?://'),
  created_at timestamptz not null default now()
);

create table public.business_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  business_id uuid not null references public.businesses (id),
  is_owner boolean not null default false,
  joined_at timestamptz not null default now()
);
create index business_members_business on public.business_members (business_id);

create table public.business_invites (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  email text not null check (email = lower(email)),
  token_hash bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  accepted_at timestamptz,
  cancelled_at timestamptz
);
create unique index one_open_member_invite on public.business_invites (business_id, email) where accepted_at is null and cancelled_at is null;

-- Everything that can be ordered: our own bots, and builders' agents once an admin has approved them.
-- hidden is the admin's switch, paused is the builder's. Either one stops new orders.
create table public.bots (
  id text primary key,
  name text not null,
  hidden boolean not null default false,
  paused boolean not null default false,
  builder_id uuid references auth.users (id),
  price int check (price > 0),
  days int check (days > 0)
);

-- stage: 0 Request, 1 Quote, 2 Research, 3 Design, 4 Development, 5 Integrations, 6 Testing, 7 Live. Prices are whole rupees.
create table public.orders (
  id bigint generated always as identity (start with 1001) primary key,
  business_id uuid not null references public.businesses (id),
  placed_by uuid references auth.users (id) on delete set null,
  placed_at timestamptz not null default now(),
  note text not null default '' check (char_length(note) <= 500),
  wants_support boolean not null default false,
  stage smallint not null default 0 check (stage between 0 and 7),
  team text not null default '',
  scope text not null default '',
  price int check (price > 0),
  days int check (days > 0),
  due_on date,
  test_url text check (test_url ~ '^https://'),
  accepted_at timestamptz,
  change_asked_at timestamptz,
  ready_at timestamptz,
  work_accepted_at timestamptz,
  live_at timestamptz,
  closed_at timestamptz,
  close_reason text not null default '' check (char_length(close_reason) <= 300),
  -- Copied when the order is placed, so new money rules never change an old order.
  builder_id uuid references auth.users (id),
  commission smallint check (commission between 0 and 100),
  payout_days smallint check (payout_days >= 0),
  check ((builder_id is null) = (commission is null) and (builder_id is null) = (payout_days is null)),
  check (stage = 0 or (price is not null and days is not null)),
  check (accepted_at is null or price is not null),
  check (stage < 2 or accepted_at is not null)
);
create index orders_business on public.orders (business_id, id desc);
create index orders_builder on public.orders (builder_id) where builder_id is not null;

-- The name is copied, so an old order still reads the same if a bot is renamed.
create table public.order_bots (
  order_id bigint not null references public.orders (id) on delete cascade,
  bot_id text not null references public.bots (id),
  name text not null,
  place smallint not null,
  primary key (order_id, bot_id)
);

create table public.payments (
  id bigint generated always as identity (start with 5001) primary key,
  order_id bigint not null references public.orders (id),
  half smallint not null check (half in (1, 2)),
  amount int not null check (amount > 0),
  method text not null default '',
  paid_at timestamptz not null default now(),
  unique (order_id, half)
);

-- A client asks, the team decides. returned means the money has been sent back.
create table public.refunds (
  id bigint generated always as identity (start with 301) primary key,
  payment_id bigint not null references public.payments (id),
  asked_by uuid references auth.users (id) on delete set null,
  amount int not null check (amount > 0),
  why text not null check (char_length(why) between 1 and 500),
  asked_at timestamptz not null default now(),
  status text not null default 'asked' check (status in ('asked', 'returned', 'declined')),
  answer text not null default '' check (char_length(answer) <= 500),
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz
);
create unique index one_open_refund on public.refunds (payment_id) where status = 'asked';

create table public.order_messages (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  from_team boolean not null default false,
  body text not null check (char_length(body) between 1 and 1000),
  at timestamptz not null default now()
);
create index order_messages_order on public.order_messages (order_id, id);

-- The team asks for a file by adding a row with a label. The client can also add files of their own.
create table public.order_files (
  id uuid primary key default gen_random_uuid(),
  order_id bigint not null references public.orders (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 120),
  asked boolean not null default true,
  file_name text,
  created_at timestamptz not null default now(),
  uploaded_at timestamptz
);
create index order_files_order on public.order_files (order_id);

create table public.tickets (
  id bigint generated always as identity (start with 201) primary key,
  business_id uuid not null references public.businesses (id),
  opened_by uuid references auth.users (id) on delete set null,
  order_id bigint references public.orders (id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  is_open boolean not null default true,
  urgent boolean not null default false,
  opened_at timestamptz not null default now()
);
create index tickets_business on public.tickets (business_id, id desc);

create table public.ticket_messages (
  id bigint generated always as identity primary key,
  ticket_id bigint not null references public.tickets (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  from_team boolean not null default false,
  body text not null check (char_length(body) between 1 and 1000),
  at timestamptz not null default now()
);
create index ticket_messages_ticket on public.ticket_messages (ticket_id, id);

do $$ declare t text; begin
  foreach t in array array['businesses', 'business_members', 'business_invites', 'bots', 'orders', 'order_bots', 'payments', 'refunds', 'order_messages', 'order_files', 'tickets', 'ticket_messages'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated;

insert into public.bots (id, name, hidden) values
  ('whatsapp-sales', 'WhatsApp Sales Agent', false),
  ('outfit-builder', 'Outfit Builder', false),
  ('drop-alerts', 'Drop Alerts', false),
  ('instagram-dm', 'Instagram DM Seller', false),
  ('cart-recovery', 'Cart Recovery', false),
  ('size-finder', 'Size Finder', false),
  ('buyer-offers', 'Buyer Offer Management', false),
  ('product-photo', 'Product Photography', false),
  ('social-media', 'Social Media Marketing', false),
  ('marketplace-listing', 'Marketplace Listing', false),
  ('lead-generation', 'Lead Generation', true),
  ('seo-audit', 'SEO Audit', true),
  ('cod-check', 'COD Confirmation', false),
  ('returns', 'Returns & Exchange', false),
  ('order-management', 'Order Management', true),
  ('price-monitoring', 'Supplier & Price Monitoring', true),
  ('sales-analytics', 'Sales & Analytics', true),
  ('ugc-ads', 'UGC Ad Generator', true),
  ('competitor-ads', 'Competitor Ad Intelligence', true),
  ('order-taking', 'Order-taking Agent', false),
  ('table-booking', 'Table Booking', false),
  ('catering-quote', 'Catering Quote', false),
  ('restaurant-support', 'Customer Support Agent', false),
  ('review-request', 'Review Request', false),
  ('bring-back-regulars', 'Bring Back Regulars', false),
  ('missed-call', 'Missed Call', false),
  ('appointments', 'Appointment Management', false),
  ('waiting-list', 'Waiting List', false),
  ('patient-enquiry', 'Patient Enquiry System', false),
  ('treatment-follow-up', 'Treatment Follow-up', false),
  ('flat-shortlist', 'Flat Shortlist', false),
  ('lead-qualification', 'Lead Qualification', false),
  ('rent-reminder', 'Rent Reminder', false),
  ('follow-up', 'Follow-up Automation', false),
  ('site-visit-booking', 'Site Visit Booking', false),
  ('chair-booking', 'Chair Booking', false),
  ('membership-renewal', 'Membership Renewal', false),
  ('come-back-offer', 'Come Back Offer', false),
  ('admission-enquiry', 'Admission Enquiry', false),
  ('trial-class', 'Trial Class', false),
  ('fee-reminder', 'Fee Reminder', false);

-- ---------- a business for every account ----------
create function private.new_business(p_user uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.businesses default values returning id into v_id;
  insert into public.business_members (user_id, business_id, is_owner) values (p_user, v_id, true);
  return v_id;
end $$;

create or replace function private.on_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'full_name'), 80), ''), nullif(left(split_part(new.email, '@', 1), 80), ''), 'Client'));
  perform private.new_business(new.id);
  perform private.log('account', 'account_created', new.id, new.id);
  return new;
end $$;
select private.new_business(p.id) from public.profiles p;

-- ---------- who is asking ----------
create function private.my_business() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v_id uuid;
begin
  if private.session_open() then
    select m.business_id into v_id from public.business_members m where m.user_id = auth.uid();
  end if;
  if v_id is null then raise exception 'Please sign in again.' using errcode = '42501'; end if;
  return v_id;
end $$;

-- Finds an order of the caller's own business and holds it until the change is done.
create function private.my_order(p_order bigint) returns public.orders language plpgsql security definer set search_path = '' as $$
declare v public.orders;
begin
  select o.* into v from public.orders o where o.id = p_order and o.business_id = private.my_business() for update;
  if v.id is null then raise exception 'This order was not found.'; end if;
  if v.closed_at is not null then raise exception 'This order is closed.'; end if;
  return v;
end $$;

create function private.clean(p_text text, p_max int, p_empty text) returns text language plpgsql immutable set search_path = '' as $$
declare v text := btrim(coalesce(p_text, ''), E' \n\r\t');
begin
  if v = '' then raise exception '%', p_empty; end if;
  if char_length(v) > p_max then raise exception 'Please keep it under % letters.', p_max; end if;
  return v;
end $$;

-- ---------- orders ----------
create function public.place_order(p_bots text[], p_note text default '', p_business text default '', p_support boolean default false) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.my_business();
  v_bots text[];
  v_builder uuid;
  v_id bigint;
begin
  if (select s.value from private.settings s where s.key = 'orders_open') = 0 then raise exception 'We are not taking new orders right now. Please try again later.'; end if;
  select array_agg(b.id order by b.at) into v_bots from (select x.id, min(x.at) as at from unnest(p_bots) with ordinality x(id, at) group by x.id) b;
  if v_bots is null then raise exception 'Add a bot to your order first.'; end if;
  if cardinality(v_bots) > 20 then raise exception 'Please order 20 bots or fewer at a time.'; end if;
  if (select count(*) from public.bots b where b.id = any (v_bots) and not b.hidden and not b.paused) <> cardinality(v_bots) then
    raise exception 'One of these bots is not on sale any more. Remove it and try again.';
  end if;
  -- One builder's agent per order, so the price and the commission are never split by guesswork.
  select b.builder_id into v_builder from public.bots b where b.id = any (v_bots) and b.builder_id is not null limit 1;
  if v_builder is not null then
    if cardinality(v_bots) > 1 then raise exception 'Order this agent on its own.'; end if;
    if exists (select 1 from public.business_members m where m.user_id = v_builder and m.business_id = v_business) then raise exception 'This is your own agent, so you cannot order it.'; end if;
  end if;
  if char_length(coalesce(p_note, '')) > 500 or char_length(coalesce(p_business, '')) > 80 then raise exception 'Please shorten your details.'; end if;
  perform 1 from public.businesses b where b.id = v_business for update;
  if (select count(*) from public.orders o where o.business_id = v_business and o.stage = 0 and o.closed_at is null) >= 10 then
    raise exception 'You have 10 orders waiting for a quote. We will answer those first.';
  end if;
  insert into public.orders (business_id, placed_by, note, wants_support, builder_id, commission, payout_days)
    values (v_business, auth.uid(), btrim(coalesce(p_note, '')), coalesce(p_support, false), v_builder, case when v_builder is not null then (select s.value from private.settings s where s.key = 'commission') end,
      case when v_builder is not null then (select s.value from private.settings s where s.key = 'payout_days') end) returning id into v_id;
  insert into public.order_bots (order_id, bot_id, name, place) select v_id, b.id, b.name, array_position(v_bots, b.id) from public.bots b where b.id = any (v_bots);
  update public.businesses b set name = btrim(p_business) where b.id = v_business and b.name = '' and btrim(coalesce(p_business, '')) <> '';
  perform private.log('account', 'order_placed', auth.uid(), auth.uid(), jsonb_build_object('order', v_id::text));
  return v_id;
end $$;

-- One order as the dashboards show it. Holds nothing that only the team may see.
create function private.order_json(o public.orders) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'stage', o.stage, 'placed_at', o.placed_at, 'note', o.note, 'wants_support', o.wants_support, 'team', o.team, 'scope', o.scope, 'price', o.price, 'days', o.days,
    'due_on', o.due_on, 'test_url', o.test_url, 'accepted_at', o.accepted_at, 'change_asked_at', o.change_asked_at, 'ready_at', o.ready_at, 'work_accepted_at', o.work_accepted_at, 'live_at', o.live_at,
    'closed_at', o.closed_at, 'close_reason', o.close_reason,
    'bots', (select jsonb_agg(jsonb_build_object('id', b.bot_id, 'name', b.name) order by b.place) from public.order_bots b where b.order_id = o.id),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'half', p.half, 'amount', p.amount, 'method', p.method, 'paid_at', p.paid_at,
        'refunds', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'amount', r.amount, 'status', r.status, 'answer', r.answer, 'asked_at', r.asked_at) order by r.id) from public.refunds r where r.payment_id = p.id), '[]')) order by p.half)
      from public.payments p where p.order_id = o.id), '[]'),
    'files', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'label', f.label, 'asked', f.asked, 'file_name', f.file_name, 'uploaded_at', f.uploaded_at) order by f.created_at, f.id)
      from public.order_files f where f.order_id = o.id and (f.asked or f.uploaded_at is not null)), '[]'));
$$;

create function public.my_orders() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_business uuid := private.my_business();
begin
  return coalesce((select jsonb_agg(private.order_json(o) order by o.id desc) from public.orders o where o.business_id = v_business), '[]');
end $$;

create function public.my_order_messages(p_order bigint) returns table (id bigint, body text, at timestamptz, from_team boolean, author text)
language plpgsql stable security definer set search_path = '' as $$
declare v_business uuid := private.my_business();
begin
  return query select m.id, m.body, m.at, m.from_team, case when m.from_team then 'EzyDhandha team' else coalesce(p.full_name, 'Closed account') end
    from public.order_messages m join public.orders o on o.id = m.order_id left join public.profiles p on p.id = m.author_id
    where o.id = p_order and o.business_id = v_business order by m.id;
end $$;

-- Enough for a real talk, too little to flood the team or the database.
create function private.not_too_fast(p_sent bigint) returns void language plpgsql immutable set search_path = '' as $$
begin
  if p_sent >= 30 then raise exception 'You sent 30 messages in the last hour. Please wait a little before the next one.'; end if;
end $$;

create function public.write_to_team(p_order bigint, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.my_order(p_order);
begin
  perform private.not_too_fast((select count(*) from public.order_messages m where m.order_id = v.id and m.author_id = auth.uid() and m.at > now() - interval '1 hour'));
  insert into public.order_messages (order_id, author_id, body) values (v.id, auth.uid(), private.clean(p_text, 1000, 'Write a message first.'));
end $$;

-- p_price is the price the client was looking at, so a quote that just changed cannot be accepted by mistake.
create function public.accept_quote(p_order bigint, p_price int) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.my_order(p_order);
begin
  if v.stage <> 1 or v.accepted_at is not null then raise exception 'There is no quote to accept on this order.'; end if;
  if v.change_asked_at is not null then raise exception 'You asked for a change. We will send a new quote first.'; end if;
  if v.price is distinct from p_price then raise exception 'This quote has changed. Reload the page and read it again.'; end if;
  update public.orders o set accepted_at = now() where o.id = v.id;
  perform private.log('account', 'quote_accepted', auth.uid(), auth.uid(), jsonb_build_object('order', v.id::text, 'price', v.price::text));
end $$;

create function public.accept_work(p_order bigint) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.my_order(p_order);
begin
  if v.ready_at is null or v.work_accepted_at is not null then raise exception 'There is no finished work to accept on this order.'; end if;
  update public.orders o set work_accepted_at = now() where o.id = v.id;
  perform private.log('account', 'work_accepted', auth.uid(), auth.uid(), jsonb_build_object('order', v.id::text));
end $$;

-- For a quote or for finished work, whichever is waiting for an answer.
create function public.ask_change(p_order bigint, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.my_order(p_order);
begin
  if not ((v.stage = 1 and v.accepted_at is null) or (v.ready_at is not null and v.work_accepted_at is null)) or v.change_asked_at is not null then
    raise exception 'There is nothing to change right now. Write a message to the team instead.';
  end if;
  insert into public.order_messages (order_id, author_id, body) values (v.id, auth.uid(), private.clean(p_text, 1000, 'Tell us what should change.'));
  update public.orders o set change_asked_at = now(), ready_at = null where o.id = v.id;
  perform private.log('account', 'change_asked', auth.uid(), auth.uid(), jsonb_build_object('order', v.id::text));
end $$;

create function public.ask_refund(p_payment bigint, p_amount int, p_why text) returns void language plpgsql security definer set search_path = '' as $$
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
  insert into public.refunds (payment_id, asked_by, amount, why) values (v_pay.id, auth.uid(), p_amount, private.clean(p_why, 500, 'Tell us the reason.'));
  perform private.log('account', 'refund_asked', auth.uid(), auth.uid(), jsonb_build_object('order', v_pay.order_id::text, 'amount', p_amount::text));
end $$;

-- ---------- files ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('order-files', 'order-files', false, 10485760, array[
  'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/csv', 'text/plain', 'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

-- A stored file is named order/file, and only its own business can reach it.
create function private.my_file(p_name text) returns boolean language sql stable security definer set search_path = '' as $$
  select private.session_open() and exists (select 1 from public.order_files f join public.orders o on o.id = f.order_id join public.business_members m on m.business_id = o.business_id
    where m.user_id = auth.uid() and p_name = o.id || '/' || f.id);
$$;
create policy order_files_read on storage.objects for select to authenticated using (bucket_id = 'order-files' and private.my_file(name));
create policy order_files_add on storage.objects for insert to authenticated with check (bucket_id = 'order-files' and private.my_file(name));
create policy order_files_replace on storage.objects for update to authenticated using (bucket_id = 'order-files' and private.my_file(name)) with check (bucket_id = 'order-files' and private.my_file(name));

-- Gives the place to store it. Without p_file it is an extra file the team did not ask for.
create function public.start_file(p_order bigint, p_name text, p_file uuid default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v public.orders := private.my_order(p_order);
  v_name text := private.clean(p_name, 120, 'Choose a file first.');
  v_id uuid;
begin
  if p_file is not null then
    select f.id into v_id from public.order_files f where f.id = p_file and f.order_id = v.id;
    if v_id is null then raise exception 'This file was not found.'; end if;
    return v_id;
  end if;
  delete from public.order_files f where f.order_id = v.id and not f.asked and f.uploaded_at is null and f.created_at < now() - interval '1 day';
  if (select count(*) from public.order_files f where f.order_id = v.id) >= 40 then raise exception 'This order already has 40 files.'; end if;
  insert into public.order_files (order_id, label, asked) values (v.id, v_name, false) returning id into v_id;
  return v_id;
end $$;

create function public.finish_file(p_order bigint, p_file uuid, p_name text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.orders := private.my_order(p_order);
begin
  if not exists (select 1 from storage.objects s where s.bucket_id = 'order-files' and s.name = v.id || '/' || p_file) then raise exception 'The file did not arrive. Please try again.'; end if;
  update public.order_files f set file_name = private.clean(p_name, 120, 'Choose a file first.'), uploaded_at = now() where f.id = p_file and f.order_id = v.id;
  if not found then raise exception 'This file was not found.'; end if;
  perform private.log('account', 'file_sent', auth.uid(), auth.uid(), jsonb_build_object('order', v.id::text));
end $$;

-- ---------- help ----------
create function public.open_ticket(p_title text, p_text text, p_order bigint default null) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.my_business();
  v_id bigint;
begin
  if p_order is not null and not exists (select 1 from public.orders o where o.id = p_order and o.business_id = v_business) then raise exception 'This order was not found.'; end if;
  perform 1 from public.businesses b where b.id = v_business for update;
  if (select count(*) from public.tickets t where t.business_id = v_business and t.is_open) >= 20 then raise exception 'You have 20 open questions. Please add to one of those.'; end if;
  insert into public.tickets (business_id, opened_by, order_id, title) values (v_business, auth.uid(), p_order, private.clean(p_title, 80, 'Tell us what it is about.')) returning id into v_id;
  insert into public.ticket_messages (ticket_id, author_id, body) values (v_id, auth.uid(), private.clean(p_text, 1000, 'Tell us a little more.'));
  perform private.log('account', 'question_asked', auth.uid(), auth.uid(), jsonb_build_object('ticket', v_id::text));
  return v_id;
end $$;

create function public.reply_ticket(p_ticket bigint, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.my_business();
  v_open boolean;
begin
  select t.is_open into v_open from public.tickets t where t.id = p_ticket and t.business_id = v_business for update;
  if v_open is null then raise exception 'This question was not found.'; end if;
  if not v_open then raise exception 'This question is closed. Ask a new one.'; end if;
  perform private.not_too_fast((select count(*) from public.ticket_messages m where m.ticket_id = p_ticket and m.author_id = auth.uid() and m.at > now() - interval '1 hour'));
  insert into public.ticket_messages (ticket_id, author_id, body) values (p_ticket, auth.uid(), private.clean(p_text, 1000, 'Write a reply first.'));
end $$;

create function public.my_tickets() returns table (id bigint, title text, is_open boolean, opened_at timestamptz, order_id bigint, answered boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v_business uuid := private.my_business();
begin
  return query select t.id, t.title, t.is_open, t.opened_at, t.order_id, (select m.from_team from public.ticket_messages m where m.ticket_id = t.id order by m.id desc limit 1)
    from public.tickets t where t.business_id = v_business order by t.is_open desc, t.id desc limit 200;
end $$;

create function public.my_ticket_messages(p_ticket bigint) returns table (id bigint, body text, at timestamptz, from_team boolean, author text)
language plpgsql stable security definer set search_path = '' as $$
declare v_business uuid := private.my_business();
begin
  return query select m.id, m.body, m.at, m.from_team, case when m.from_team then 'EzyDhandha team' else coalesce(p.full_name, 'Closed account') end
    from public.ticket_messages m join public.tickets t on t.id = m.ticket_id left join public.profiles p on p.id = m.author_id
    where t.id = p_ticket and t.business_id = v_business order by m.id;
end $$;

-- ---------- business profile and staff ----------
create function public.my_business() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_business uuid := private.my_business();
begin
  return (select jsonb_build_object('name', b.name, 'social', b.social, 'website', b.website,
    'is_owner', (select m.is_owner from public.business_members m where m.user_id = auth.uid()),
    'people', (select jsonb_agg(jsonb_build_object('id', m.user_id, 'name', p.full_name, 'email', u.email, 'is_owner', m.is_owner, 'is_me', m.user_id = auth.uid()) order by m.is_owner desc, m.joined_at)
      from public.business_members m join public.profiles p on p.id = m.user_id join auth.users u on u.id = m.user_id where m.business_id = b.id),
    'invites', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'email', i.email, 'expires_at', i.expires_at, 'expired', i.expires_at <= now()) order by i.created_at)
      from public.business_invites i where i.business_id = b.id and i.accepted_at is null and i.cancelled_at is null), '[]'))
    from public.businesses b where b.id = v_business);
end $$;

create function private.need_owner() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v_business uuid := private.my_business();
begin
  if not (select m.is_owner from public.business_members m where m.user_id = auth.uid()) then
    raise exception 'Only the account owner can do this.' using errcode = '42501';
  end if;
  return v_business;
end $$;

-- People often leave out the https:// part, so it is added for them.
create function private.clean_link(p_text text) returns text language sql immutable set search_path = '' as $$
  select case when t = '' or t ~* '^[a-z]+://' then t else 'https://' || t end from btrim(coalesce(p_text, ''), E' \n\r\t') t;
$$;

-- An empty link is fine. Anything else has to be a real web address.
create function private.web_link(p_text text, p_error text) returns text language plpgsql immutable set search_path = '' as $$
declare v text := private.clean_link(p_text);
begin
  if v <> '' and (v !~ '^https?://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+([/?#:][^\s"<>]*)?$' or char_length(v) > 300) then raise exception '%', p_error; end if;
  return v;
end $$;

create function public.save_business(p_name text, p_social text, p_website text) returns void language plpgsql security definer set search_path = '' as $$
declare v_business uuid := private.need_owner();
begin
  update public.businesses b set name = private.clean(p_name, 80, 'Enter your business name.'),
    social = private.web_link(p_social, 'Paste the full link to your page, like https://instagram.com/yourshop'),
    website = private.web_link(p_website, 'Check the website link. It looks like https://yourshop.com') where b.id = v_business;
  perform private.log('account', 'business_saved', auth.uid(), auth.uid());
end $$;

create function public.save_my_name(p_name text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.my_business();
  update public.profiles p set full_name = private.clean(p_name, 80, 'Enter your name.') where p.id = auth.uid();
end $$;

create function public.invite_member(p_email text) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_business uuid := private.need_owner();
  v_email text := lower(btrim(p_email));
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_email) > 254 then raise exception 'Enter a valid email address.'; end if;
  perform 1 from public.businesses b where b.id = v_business for update;
  if exists (select 1 from public.business_members m join auth.users u on u.id = m.user_id where m.business_id = v_business and lower(u.email) = v_email) then raise exception 'This person can already sign in.'; end if;
  update public.business_invites i set cancelled_at = now() where i.business_id = v_business and i.email = v_email and i.accepted_at is null and i.cancelled_at is null;
  if (select count(*) from public.business_members m where m.business_id = v_business) + (select count(*) from public.business_invites i where i.business_id = v_business and i.accepted_at is null and i.cancelled_at is null) >= 20 then
    raise exception 'A business can have up to 20 people.';
  end if;
  insert into public.business_invites (business_id, email, token_hash) values (v_business, v_email, sha256(convert_to(v_token, 'UTF8')));
  perform private.log('account', 'staff_invited', auth.uid(), auth.uid(), jsonb_build_object('email', v_email));
  return v_token;
end $$;

create function public.cancel_member_invite(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_business uuid := private.need_owner();
begin
  update public.business_invites i set cancelled_at = now() where i.id = p_id and i.business_id = v_business and i.accepted_at is null and i.cancelled_at is null;
  if not found then raise exception 'This invite is already used or cancelled.'; end if;
end $$;

create function public.read_member_invite(p_token text) returns table (email text, business text) language sql stable security definer set search_path = '' as $$
  select i.email, coalesce(nullif(b.name, ''), 'a business') from public.business_invites i join public.businesses b on b.id = i.business_id
  where i.token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8')) and i.accepted_at is null and i.cancelled_at is null and i.expires_at > now();
$$;

create function public.accept_member_invite(p_token text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old uuid := private.my_business();
  v_invite public.business_invites;
begin
  select i.* into v_invite from public.business_invites i where i.token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8')) for update;
  if v_invite.id is null or v_invite.accepted_at is not null or v_invite.cancelled_at is not null or v_invite.expires_at <= now() then
    raise exception 'This invite link does not work any more. Ask for a new one.';
  end if;
  if not exists (select 1 from auth.users u where u.id = auth.uid() and lower(u.email) = v_invite.email and u.email_confirmed_at is not null) then
    raise exception 'This invite is for a different email address.';
  end if;
  -- A new account starts with an empty business of its own. One with orders, questions or staff is never dropped.
  perform 1 from public.businesses b where b.id = v_old for update;
  if exists (select 1 from public.orders o where o.business_id = v_old) or exists (select 1 from public.tickets t where t.business_id = v_old)
    or (select count(*) from public.business_members m where m.business_id = v_old) > 1 then
    raise exception 'This account already belongs to another business. Use a different email address.';
  end if;
  update public.business_invites i set accepted_at = now() where i.id = v_invite.id;
  update public.business_members m set business_id = v_invite.business_id, is_owner = false, joined_at = now() where m.user_id = auth.uid();
  delete from public.businesses b where b.id = v_old;
  perform private.log('account', 'staff_joined', auth.uid(), auth.uid());
end $$;

create function public.remove_member(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_business uuid := private.need_owner();
begin
  if p_user = auth.uid() then raise exception 'You are the owner and cannot be removed.'; end if;
  delete from public.business_members m where m.user_id = p_user and m.business_id = v_business;
  if not found then raise exception 'This person is not on your list.'; end if;
  perform private.new_business(p_user);
  perform private.log('account', 'staff_removed', auth.uid(), p_user);
end $$;

-- ---------- open only what is needed ----------
revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.my_file(text) to authenticated;
grant execute on function public.place_order(text[], text, text, boolean), public.my_orders(), public.my_order_messages(bigint), public.write_to_team(bigint, text), public.accept_quote(bigint, int),
  public.accept_work(bigint), public.ask_change(bigint, text), public.ask_refund(bigint, int, text), public.start_file(bigint, text, uuid), public.finish_file(bigint, uuid, text), public.open_ticket(text, text, bigint), public.reply_ticket(bigint, text),
  public.my_tickets(), public.my_ticket_messages(bigint), public.my_business(), public.save_business(text, text, text), public.save_my_name(text), public.invite_member(text), public.cancel_member_invite(uuid),
  public.accept_member_invite(text), public.remove_member(uuid) to authenticated;
grant execute on function public.read_member_invite(text) to anon, authenticated;
