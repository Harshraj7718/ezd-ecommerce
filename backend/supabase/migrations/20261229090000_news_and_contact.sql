-- Notifications in the header of the shop, and the contact details everyone can read.

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  href text not null check (href ~ '^/(account|builder)(/|$)'),
  at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_user on public.notifications (user_id, id desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;

create function private.tell(p_user uuid, p_body text, p_href text) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, body, href) select p_user, p_body, p_href where p_user is not null and p_user is distinct from auth.uid();
$$;
create function private.tell_business(p_business uuid, p_body text, p_href text) returns void language sql security definer set search_path = '' as $$
  select private.tell(m.user_id, p_body, p_href) from public.business_members m where m.business_id = p_business;
$$;

-- Every important step is already written to the activity log, so that is where notifications start.
create function private.on_activity() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  d jsonb := new.details;
  o public.orders;
  t public.tickets;
  v_code text;
  v_page text;
  v_agent text := coalesce(nullif(d ->> 'agent', ''), 'Your agent');
  v_money text := '₹' || btrim(to_char((d ->> 'amount')::numeric, 'FM99,99,99,99,999'), ', ');
begin
  if d ? 'order' then
    select x.* into o from public.orders x where x.id = (d ->> 'order')::bigint;
    if o.id is null then return new; end if;
    v_code := 'EZ-' || o.id; v_page := '/account/orders/' || o.id;
    case new.action
      when 'order_placed' then perform private.tell(o.builder_id, 'New order ' || v_code || ' for ' || (select b.name from public.order_bots b where b.order_id = o.id limit 1), '/builder/earnings');
      when 'quote_sent' then perform private.tell_business(o.business_id, 'Your quote for ' || v_code || ' is ready', v_page);
      when 'payment_recorded', 'paid_online' then
        perform private.tell_business(o.business_id, 'We received ' || v_money || ' for ' || v_code, '/account/payments');
        perform private.tell(o.builder_id, 'The buyer paid ' || v_money || ' for ' || v_code, '/builder/earnings');
      when 'order_moved' then perform private.tell_business(o.business_id, v_code || ' is now at the step ' || (array['Request', 'Quote', 'Research', 'Design', 'Development', 'Integrations', 'Testing', 'Live'])[(d ->> 'step')::int + 1], v_page);
      when 'work_ready' then perform private.tell_business(o.business_id, v_code || ' is ready for you to try', v_page);
      when 'file_asked' then perform private.tell_business(o.business_id, 'We need a file from you for ' || v_code, '/account/files');
      when 'order_closed' then
        perform private.tell_business(o.business_id, v_code || ' was closed', v_page);
        perform private.tell(o.builder_id, v_code || ' was closed', '/builder/earnings');
      when 'refund_returned' then
        perform private.tell_business(o.business_id, 'We sent ' || v_money || ' back to you for ' || v_code, '/account/payments');
        perform private.tell(o.builder_id, v_money || ' went back to the buyer for ' || v_code, '/builder/earnings');
      when 'refund_declined' then perform private.tell_business(o.business_id, 'We answered your refund request for ' || v_code, '/account/payments');
      else null;
    end case;
  elsif d ? 'ticket' and new.action in ('ticket_answered', 'ticket_closed') then
    select x.* into t from public.tickets x where x.id = (d ->> 'ticket')::bigint;
    if t.id is not null then perform private.tell_business(t.business_id, case new.action when 'ticket_answered' then 'We answered your question "' else 'We closed your question "' end || t.title || '"', '/account/help/' || t.id); end if;
  else
    case new.action
      when 'builder_approved' then perform private.tell(new.subject_id, 'Your agent seller account is open. You can add agents now', '/builder');
      when 'builder_sent_back' then perform private.tell(new.subject_id, 'Your application needs a change', '/builder');
      when 'builder_rejected' then perform private.tell(new.subject_id, 'We answered your application', '/builder');
      when 'bank_checked' then perform private.tell(new.subject_id, 'Your new bank details are checked', '/builder/profile');
      when 'agent_approved' then perform private.tell(new.subject_id, v_agent || ' is approved and on sale', '/builder');
      when 'agent_sent_back' then perform private.tell(new.subject_id, v_agent || ' needs changes. Read our comments', '/builder');
      when 'agent_rejected' then perform private.tell(new.subject_id, v_agent || ' was not accepted', '/builder');
      when 'payout_paid' then perform private.tell(new.subject_id, 'We paid you ' || v_money, '/builder/earnings');
      when 'appeal_opened', 'appeal_declined' then perform private.tell(new.subject_id, 'We answered your request to look again', '/builder');
      when 'bot_off_sale', 'bot_on_sale' then
        perform private.tell(b.builder_id, b.name || case new.action when 'bot_on_sale' then ' is back on sale' else ' was taken off sale by our team' end, '/builder') from public.bots b where b.name = d ->> 'bot' and b.builder_id is not null;
      else null;
    end case;
  end if;
  return new;
end $$;
create trigger on_activity after insert on public.activity_log for each row execute function private.on_activity();

create function private.on_team_message() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform private.tell_business(o.business_id, 'New message from our team on EZ-' || o.id, '/account/orders/' || o.id) from public.orders o where o.id = new.order_id;
  return new;
end $$;
create trigger on_team_message after insert on public.order_messages for each row when (new.from_team) execute function private.on_team_message();

-- An account is either buying or selling, so it sees only that side. Help belongs to both.
create function private.my_news(p_seller boolean) returns setof public.notifications language sql stable security definer set search_path = '' as $$
  select n.* from public.notifications n where n.user_id = auth.uid() and (n.href like '/account/help%' or (n.href like '/builder%') = coalesce(p_seller, false));
$$;
create function public.my_notifications(p_seller boolean default false) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.signed_in();
  return jsonb_build_object('unread', (select count(*) from private.my_news(p_seller) n where n.read_at is null),
    'list', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'body', x.body, 'href', x.href, 'at', x.at, 'fresh', x.read_at is null) order by x.id desc) from (select * from private.my_news(p_seller) n order by n.id desc limit 20) x), '[]'));
end $$;
-- p_upto is the newest one the person saw, so one that arrives at the same moment stays new. Read ones are kept for 90 days.
create function public.read_notifications(p_upto bigint, p_seller boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.signed_in();
begin
  update public.notifications n set read_at = now() where n.id in (select x.id from private.my_news(p_seller) x where x.read_at is null and x.id <= p_upto);
  delete from public.notifications n where n.user_id = v_user and n.read_at < now() - interval '90 days';
end $$;

-- ---------- contact details ----------
create table private.contact (only_one boolean primary key default true check (only_one), email text not null default '', phone text not null default '', address text not null default '');
insert into private.contact default values;

create function public.contact_details() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('email', c.email, 'phone', c.phone, 'address', c.address) from private.contact c;
$$;
create function public.set_contact(p_email text, p_phone text, p_address text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_phone text := btrim(coalesce(p_phone, ''));
  v_address text := btrim(coalesce(p_address, ''));
begin
  perform private.need('super_admin');
  if v_email <> '' and (v_email !~ '^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$' or char_length(v_email) > 254) then raise exception 'Check the email address.'; end if;
  if v_phone <> '' and v_phone !~ '^\+?[0-9][0-9 ()-]{5,24}$' then raise exception 'Check the phone number. Start with + and the country code.'; end if;
  if char_length(v_address) > 300 then raise exception 'Please keep the address under 300 letters.'; end if;
  update private.contact c set email = v_email, phone = v_phone, address = v_address where (c.email, c.phone, c.address) is distinct from (v_email, v_phone, v_address);
  if found then perform private.log('owner', 'contact_changed', auth.uid()); end if;
end $$;

-- ---------- open only what is needed ----------
revoke all on all tables in schema private from public, anon, authenticated;
alter table private.contact enable row level security;
grant execute on function public.my_notifications(boolean), public.read_notifications(bigint, boolean), public.set_contact(text, text, text) to authenticated;
grant execute on function public.contact_details() to anon, authenticated;
