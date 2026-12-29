-- The builder dashboard: applying, adding agents, checks by an admin, earnings and payouts.
-- Three promises kept here:
--   * Nothing goes on sale, and no change goes live, without an admin's yes.
--   * Nobody checks or pays their own work. One person prepares a payout, another gives the final yes.
--   * A money record is never changed. A refund after a payout becomes a minus line in the next one.

create table public.builders (
  user_id uuid primary key references auth.users (id),
  status text not null default 'draft' check (status in ('draft', 'sent', 'changes', 'approved', 'rejected')),
  name text not null,
  about text not null,
  past_work text not null default '',
  portfolio text not null default '' check (portfolio = '' or portfolio ~ '^https://'),
  github text not null default '' check (github = '' or github ~ '^https://(www\.)?github\.com/'),
  linkedin text not null default '' check (linkedin = '' or linkedin ~ '^https://([a-z]{2,3}\.)?linkedin\.com/'),
  -- The country decides which identity paper and which bank details are asked for. See private.clean_identity and private.clean_bank.
  country text not null default 'IN' check (country ~ '^[A-Z]{2}$'),
  id_kind text not null default 'pan' check (id_kind in ('pan', 'passport', 'national_id', 'driving_licence', 'residence_permit')),
  legal_name text not null,
  id_number text not null check (id_number ~ '^[A-Z0-9/-]{4,30}$'),
  bank_name text not null,
  bank_account text not null check (bank_account ~ '^[A-Z0-9]{5,34}$'),
  bank_code text not null check (bank_code ~ '^[A-Z0-9]{8,11}$'),
  bank_ok boolean not null default false,
  paper_version text,
  answer text not null default '',
  sent_at timestamptz,
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null
);

-- Examples of past work, up to 10 for each person. uploaded_at is empty until the file has arrived.
create table public.builder_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  size bigint not null default 0,
  created_at timestamptz not null default now(),
  uploaded_at timestamptz
);
create index builder_files_user on public.builder_files (user_id);

-- draft is what the builder is writing. live is the last version an admin approved, and the one clients see.
create table public.agents (
  id bigint generated always as identity (start with 501) primary key,
  builder_id uuid not null references public.builders (user_id),
  status text not null default 'draft' check (status in ('draft', 'sent', 'changes', 'approved', 'rejected')),
  draft jsonb not null default '{}',
  live jsonb,
  bot_id text unique references public.bots (id),
  version int not null default 0,
  comments jsonb not null default '{}',
  answer text not null default '',
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  live_at timestamptz
);
create index agents_builder on public.agents (builder_id);

-- Who decided what, on exactly which version
create table public.agent_reviews (
  id bigint generated always as identity primary key,
  agent_id bigint not null references public.agents (id),
  version int not null,
  decision text not null check (decision in ('approve', 'changes', 'reject')),
  checks text[] not null default '{}',
  comments jsonb not null default '{}',
  answer text not null default '',
  content jsonb not null,
  by uuid references auth.users (id) on delete set null,
  at timestamptz not null default now()
);
create index agent_reviews_agent on public.agent_reviews (agent_id);

create table public.payouts (
  id bigint generated always as identity (start with 701) primary key,
  builder_id uuid not null references public.builders (user_id),
  amount int not null check (amount > 0),
  status text not null default 'prepared' check (status in ('prepared', 'paid', 'declined')),
  bank_name text not null,
  bank_account text not null,
  bank_code text not null,
  prepared_by uuid references auth.users (id) on delete set null,
  prepared_at timestamptz not null default now(),
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  answer text not null default ''
);
create unique index one_open_payout on public.payouts (builder_id) where status = 'prepared';

create table public.payout_lines (
  payout_id bigint not null references public.payouts (id),
  order_id bigint not null references public.orders (id),
  amount int not null check (amount <> 0),
  primary key (payout_id, order_id)
);
create index payout_lines_order on public.payout_lines (order_id);

do $$ declare t text; begin
  foreach t in array array['builders', 'builder_files', 'agents', 'agent_reviews', 'payouts', 'payout_lines'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
revoke all on all tables in schema public from anon, authenticated;

-- A builder who was turned down may ask a super admin to look again, once. agent_id is empty when it is about the application.
create table public.appeals (
  id bigint generated always as identity (start with 801) primary key,
  user_id uuid not null references public.builders (user_id),
  agent_id bigint references public.agents (id),
  body text not null,
  sent_at timestamptz not null default now(),
  status text not null default 'sent' check (status in ('sent', 'opened', 'declined')),
  answer text not null default '',
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  unique nulls not distinct (user_id, agent_id)
);
alter table public.appeals enable row level security;
revoke all on public.appeals from anon, authenticated;

create function private.appeal_json(p_user uuid, p_agent bigint) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('body', a.body, 'status', a.status, 'answer', a.answer, 'sent_at', a.sent_at) from public.appeals a where a.user_id = p_user and a.agent_id is not distinct from p_agent;
$$;

-- Blocking is the super admin's job. Here it only stops new listings and money.
create function private.is_blocked(p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u where u.id = p_user and u.banned_until > now());
$$;
create function private.not_blocked(p_user uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if private.is_blocked(p_user) then raise exception 'This seller is blocked. A super admin has to unblock them first.'; end if;
end $$;

-- ---------- applying ----------
create function private.signed_in() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.session_open() then raise exception 'Please sign in again.' using errcode = '42501'; end if;
  return auth.uid();
end $$;

create function private.need_builder() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role('builder') or not exists (select 1 from public.builders b where b.user_id = auth.uid() and b.status = 'approved') then
    raise exception 'Your agent seller account is not open.' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function private.has_paper(p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from storage.objects s where s.bucket_id = 'builder-papers' and s.name = p_user || '/identity');
$$;

create function private.files_json(p_user uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'size', f.size) order by f.uploaded_at), '[]') from public.builder_files f where f.user_id = p_user and f.uploaded_at is not null;
$$;

-- The full bank number is never sent back, only its last four digits.
create function public.my_builder() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := private.signed_in();
begin
  return jsonb_build_object('id', v_user, 'open', private.has_role('builder') and exists (select 1 from public.builders b where b.user_id = v_user and b.status = 'approved'),
      'has_paper', private.has_paper(v_user), 'files', private.files_json(v_user), 'commission', (select s.value from private.settings s where s.key = 'commission'), 'payout_days', (select s.value from private.settings s where s.key = 'payout_days'),
      'applications_open', (select s.value from private.settings s where s.key = 'builders_open') = 1, 'appeal', private.appeal_json(v_user, null))
    || coalesce((select jsonb_build_object('status', b.status, 'name', b.name, 'about', b.about, 'past_work', b.past_work, 'portfolio', b.portfolio, 'github', b.github, 'linkedin', b.linkedin, 'country', b.country, 'id_kind', b.id_kind, 'legal_name', b.legal_name, 'id_number', b.id_number, 'bank_name', b.bank_name,
      'bank_last', right(b.bank_account, 4), 'bank_code', b.bank_code, 'bank_ok', b.bank_ok, 'answer', b.answer, 'sent_at', b.sent_at) from public.builders b where b.user_id = v_user), '{"status": "new"}');
end $$;

-- In India money is sent with an IFSC code. Everywhere else it is an account number or IBAN with a SWIFT code.
create function private.clean_bank(p_country text, inout p_account text, inout p_bank_code text) language plpgsql immutable set search_path = '' as $$
begin
  p_account := upper(regexp_replace(coalesce(p_account, ''), '[\s-]', '', 'g')); p_bank_code := upper(regexp_replace(coalesce(p_bank_code, ''), '\s', '', 'g'));
  if p_country = 'IN' then
    if p_account !~ '^[0-9]{6,18}$' then raise exception 'Check the bank account number.'; end if;
    if p_bank_code !~ '^[A-Z]{4}0[A-Z0-9]{6}$' then raise exception 'Check the IFSC code. It has 11 letters and numbers.'; end if;
  else
    if p_account !~ '^[A-Z0-9]{5,34}$' then raise exception 'Check the account number or IBAN.'; end if;
    if p_bank_code !~ '^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$' then raise exception 'Check the SWIFT code. It has 8 or 11 letters and numbers.'; end if;
  end if;
end $$;

-- India needs the PAN for tax. Any other country can use a passport, a national identity card, a driving licence or a residence permit.
create function private.clean_identity(inout p_country text, inout p_id_kind text, inout p_id_number text) language plpgsql immutable set search_path = '' as $$
begin
  p_country := upper(btrim(coalesce(p_country, ''))); p_id_number := upper(regexp_replace(coalesce(p_id_number, ''), '\s', '', 'g'));
  if p_country !~ '^[A-Z]{2}$' then raise exception 'Choose your country.'; end if;
  if p_country = 'IN' then
    if p_id_kind is distinct from 'pan' then raise exception 'In India we need your PAN card.'; end if;
    if p_id_number !~ '^[A-Z]{5}[0-9]{4}[A-Z]$' then raise exception 'Check the PAN. It has 10 letters and numbers.'; end if;
  else
    if p_id_kind is null or p_id_kind not in ('passport', 'national_id', 'driving_licence', 'residence_permit') then raise exception 'Choose an identity paper.'; end if;
    if p_id_number !~ '^[A-Z0-9/-]{4,30}$' then raise exception 'Check the number on your identity paper.'; end if;
  end if;
end $$;

create function private.clean_work(inout p_portfolio text, inout p_github text, inout p_linkedin text) language plpgsql immutable set search_path = '' as $$
begin
  p_portfolio := private.clean_link(p_portfolio); p_github := private.clean_link(p_github); p_linkedin := split_part(private.clean_link(p_linkedin), '?', 1);
  if p_portfolio <> '' and (p_portfolio !~ '^https://[^\s"<>/]+\.[^\s"<>]+$' or char_length(p_portfolio) > 300) then raise exception 'Check the portfolio link. It must start with https://'; end if;
  if p_github <> '' and (p_github !~ '^https://(www\.)?github\.com/[A-Za-z0-9-]+(/[A-Za-z0-9._-]+)?/?$' or char_length(p_github) > 300) then raise exception 'Check the GitHub link. It looks like https://github.com/name/repo'; end if;
  if p_linkedin <> '' and (p_linkedin !~ '^https://([a-z]{2,3}\.)?linkedin\.com/(in|company)/[^\s"<>/#]+/?$' or char_length(p_linkedin) > 300) then raise exception 'Check the LinkedIn link. It looks like https://linkedin.com/in/name'; end if;
end $$;

create function private.need_work(p_user uuid, p_portfolio text) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(p_portfolio, '') = '' and private.files_json(p_user) = '[]' then raise exception 'Add a portfolio link or at least one file of your work.'; end if;
end $$;

-- The switch stops new applications. Someone we asked for changes may still finish.
create function private.applications_open(p_status text) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if p_status is distinct from 'changes' and (select s.value from private.settings s where s.key = 'builders_open') = 0 then raise exception 'We are not taking new sellers right now. Please try again later.'; end if;
end $$;

-- An empty account number keeps the saved one, because the form cannot show it.
create function public.save_builder(p_name text, p_about text, p_past_work text, p_portfolio text, p_github text, p_linkedin text, p_country text, p_id_kind text, p_legal_name text, p_id_number text, p_bank_name text, p_account text, p_bank_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.signed_in();
  v public.builders;
  w record;
  i record;
  k record;
begin
  select b.* into v from public.builders b where b.user_id = v_user for update;
  if v.status not in ('draft', 'changes') then raise exception 'Your application is already sent.'; end if;
  perform private.applications_open(v.status);
  select * into w from private.clean_work(p_portfolio, p_github, p_linkedin);
  if char_length(btrim(coalesce(p_past_work, ''))) > 600 then raise exception 'Please keep it under 600 letters.'; end if;
  select * into i from private.clean_identity(p_country, p_id_kind, p_id_number);
  select * into k from private.clean_bank(i.p_country, coalesce(nullif(btrim(p_account), ''), v.bank_account), p_bank_code);
  insert into public.builders (user_id, name, about, past_work, portfolio, github, linkedin, country, id_kind, legal_name, id_number, bank_name, bank_account, bank_code)
    values (v_user, private.clean(p_name, 60, 'Enter the name buyers will see.'), private.clean(p_about, 600, 'Tell us what you build.'), btrim(coalesce(p_past_work, '')), w.p_portfolio, w.p_github, w.p_linkedin, i.p_country, i.p_id_kind,
      private.clean(p_legal_name, 80, 'Enter your full name as on your identity paper.'), i.p_id_number, private.clean(p_bank_name, 80, 'Enter the name on the bank account.'), k.p_account, k.p_bank_code)
    on conflict (user_id) do update set name = excluded.name, about = excluded.about, past_work = excluded.past_work, portfolio = excluded.portfolio, github = excluded.github, linkedin = excluded.linkedin, country = excluded.country, id_kind = excluded.id_kind,
      legal_name = excluded.legal_name, id_number = excluded.id_number, bank_name = excluded.bank_name, bank_account = excluded.bank_account, bank_code = excluded.bank_code;
end $$;

-- An approved builder can keep their examples up to date. Clients do not see them.
create function public.save_portfolio(p_portfolio text, p_github text, p_linkedin text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.need_builder();
  w record;
begin
  select * into w from private.clean_work(p_portfolio, p_github, p_linkedin);
  perform private.need_work(v_user, w.p_portfolio);
  update public.builders b set portfolio = w.p_portfolio, github = w.p_github, linkedin = w.p_linkedin where b.user_id = v_user;
end $$;

create function public.send_builder() returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.signed_in();
  v_paper text;
begin
  select s.version into v_paper from storage.objects s where s.bucket_id = 'builder-papers' and s.name = v_user || '/identity';
  if not found then raise exception 'Add your identity paper first.'; end if;
  perform private.need_work(v_user, (select b.portfolio from public.builders b where b.user_id = v_user));
  perform private.applications_open((select b.status from public.builders b where b.user_id = v_user));
  update public.builders b set status = 'sent', sent_at = now(), paper_version = v_paper, answer = '' where b.user_id = v_user and b.status in ('draft', 'changes');
  if not found then raise exception 'Save your details first.'; end if;
  perform private.log('account', 'builder_applied', v_user, v_user);
end $$;

-- After approval, new bank details stop payouts until an admin has checked them.
create function public.change_bank(p_bank_name text, p_account text, p_bank_code text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.need_builder();
  k record;
begin
  select * into k from private.clean_bank((select b.country from public.builders b where b.user_id = v_user), p_account, p_bank_code);
  update public.builders b set bank_name = private.clean(p_bank_name, 80, 'Enter the name on the bank account.'), bank_account = k.p_account, bank_code = k.p_bank_code, bank_ok = false where b.user_id = v_user;
  perform private.log('account', 'bank_changed', v_user, v_user);
end $$;

-- ---------- identity papers ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('builder-papers', 'builder-papers', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png']);

create function private.my_paper(p_name text, p_write boolean) returns boolean language sql stable security definer set search_path = '' as $$
  select private.session_open() and p_name = auth.uid() || '/identity'
    and (not p_write or exists (select 1 from public.builders b where b.user_id = auth.uid() and b.status in ('draft', 'changes')));
$$;
create policy builder_papers_read on storage.objects for select to authenticated using (bucket_id = 'builder-papers' and (private.my_paper(name, false) or private.team_file('reviews')));
create policy builder_papers_add on storage.objects for insert to authenticated with check (bucket_id = 'builder-papers' and private.my_paper(name, true));
create policy builder_papers_replace on storage.objects for update to authenticated using (bucket_id = 'builder-papers' and private.my_paper(name, true)) with check (bucket_id = 'builder-papers' and private.my_paper(name, true));

-- ---------- portfolio files ----------
-- Any kind of file, so they are only ever downloaded and never shown as a page. Programs are refused, because an admin opens these on their own computer.
insert into storage.buckets (id, name, public, file_size_limit) values ('builder-work', 'builder-work', false, 10485760);

create function private.can_edit_work() returns boolean language sql stable security definer set search_path = '' as $$
  select private.session_open() and not exists (select 1 from public.builders b where b.user_id = auth.uid() and b.status in ('sent', 'rejected'));
$$;
-- p_part is read, add or remove. A file cannot be replaced once it has arrived.
create function private.my_work(p_name text, p_part text) returns boolean language sql stable security definer set search_path = '' as $$
  select private.session_open() and exists (select 1 from public.builder_files f where f.user_id = auth.uid() and p_name = f.user_id || '/' || f.id and (p_part <> 'add' or f.uploaded_at is null))
    and (p_part = 'read' or private.can_edit_work());
$$;
create policy builder_work_read on storage.objects for select to authenticated using (bucket_id = 'builder-work' and (private.my_work(name, 'read') or private.team_file('reviews')));
create policy builder_work_add on storage.objects for insert to authenticated with check (bucket_id = 'builder-work' and private.my_work(name, 'add'));
create policy builder_work_remove on storage.objects for delete to authenticated using (bucket_id = 'builder-work' and private.my_work(name, 'remove'));

create function private.edit_work() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := private.signed_in();
begin
  if not private.can_edit_work() then raise exception 'You cannot change your files right now.'; end if;
  return v_user;
end $$;

create function public.start_work_file(p_name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.edit_work();
  v_name text := private.clean(p_name, 120, 'Choose a file first.');
  v_id uuid;
begin
  if v_name ~* '\.(exe|msi|bat|cmd|com|scr|pif|ps1|vbs|vbe|js|jse|wsf|hta|jar|lnk|reg|dll|apk|dmg|pkg|sh)$' then raise exception 'Programs cannot be sent. Put code in a ZIP file or share a GitHub link.'; end if;
  perform private.applications_open((select b.status from public.builders b where b.user_id = v_user)) where not private.has_role('builder');
  perform 1 from public.profiles p where p.id = v_user for update;
  delete from public.builder_files f where f.user_id = v_user and f.uploaded_at is null and f.created_at < now() - interval '1 day';
  if (select count(*) from public.builder_files f where f.user_id = v_user) >= 10 then raise exception 'You can add 10 files. Remove one first.'; end if;
  insert into public.builder_files (user_id, name) values (v_user, v_name) returning id into v_id;
  return v_id;
end $$;

create function public.finish_work_file(p_file uuid) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.edit_work();
  v_size bigint;
begin
  select coalesce((s.metadata ->> 'size')::bigint, 0) into v_size from storage.objects s where s.bucket_id = 'builder-work' and s.name = v_user || '/' || p_file;
  if not found then raise exception 'The file did not arrive. Please try again.'; end if;
  update public.builder_files f set uploaded_at = now(), size = v_size where f.id = p_file and f.user_id = v_user and f.uploaded_at is null;
  if not found then raise exception 'This file was not found.'; end if;
end $$;

-- The app removes the stored file first.
create function public.drop_work_file(p_file uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.edit_work();
begin
  if exists (select 1 from storage.objects s where s.bucket_id = 'builder-work' and s.name = v_user || '/' || p_file) then raise exception 'The file could not be removed. Please try again.'; end if;
  delete from public.builder_files f where f.id = p_file and f.user_id = v_user;
  if not found then raise exception 'This file was not found.'; end if;
end $$;

-- ---------- agents ----------
-- Every field of the form: its name for messages and its longest text. Numbers have a smallest and largest value.
create function private.agent_fields() returns table (key text, label text, longest int, low int, high int) language sql immutable set search_path = '' as $$
  values ('name', 'the name', 60, null::int, null::int), ('business', 'the business type', 20, null, null), ('line', 'the short line', 140, null, null), ('what', 'what it does', 1000, null, null),
    ('demo', 'the demo link', 500, null, null), ('before', 'before', 300, null, null), ('after', 'after', 300, null, null), ('need', 'what the buyer gives', 500, null, null),
    ('tools', 'the tools it connects to', 300, null, null), ('data', 'the data it reads', 500, null, null), ('fails', 'what happens when it fails', 500, null, null),
    ('price', 'the price', null, 500, 10000000), ('days', 'the delivery days', null, 1, 365), ('running', 'the monthly running cost', null, 0, 1000000);
$$;

-- Keeps only known fields. A draft may be half finished, but what is there must be valid.
create function private.clean_agent(p jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  f record;
  v text;
  v_out jsonb := '{}';
begin
  for f in select * from private.agent_fields() loop
    v := btrim(coalesce(p ->> f.key, ''), E' \n\r\t');
    if v = '' then continue; end if;
    if f.longest is null then
      v := regexp_replace(v, '[,\s₹]', '', 'g');
      if v !~ '^[0-9]{1,8}$' or v::int not between f.low and f.high then raise exception 'Check %. Enter a whole number from % to %.', f.label, f.low, f.high; end if;
      v_out := v_out || jsonb_build_object(f.key, v::int);
    else
      if char_length(v) > f.longest then raise exception 'Shorten %. Keep it under % letters.', f.label, f.longest; end if;
      v_out := v_out || jsonb_build_object(f.key, v);
    end if;
  end loop;
  if v_out ? 'demo' and v_out ->> 'demo' !~ '^https://[^\s"<>]+$' then raise exception 'The demo link must start with https://'; end if;
  if v_out ? 'business' and v_out ->> 'business' not in ('any', 'shop', 'restaurant', 'clinic', 'realestate', 'salon', 'coaching') then raise exception 'Choose a business type.'; end if;
  return v_out;
end $$;

create function private.name_free(p_name text, p_agent bigint) returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.bots b where lower(b.name) = lower(p_name) and b.id <> 'ag-' || p_agent) then raise exception 'Another agent already has this name. Choose a different one.'; end if;
end $$;

create function private.my_agent(p_agent bigint) returns public.agents language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.need_builder();
  v public.agents;
begin
  select a.* into v from public.agents a where a.id = p_agent and a.builder_id = v_user for update;
  if v.id is null then raise exception 'This agent was not found.'; end if;
  return v;
end $$;

create function public.my_agents() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := private.need_builder();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'status', a.status, 'draft', a.draft, 'is_live', a.live is not null, 'edited', a.draft is distinct from a.live, 'paused', coalesce(b.paused, false), 'hidden', coalesce(b.hidden, false),
      'comments', a.comments, 'answer', a.answer, 'sent_at', a.sent_at, 'live_at', a.live_at, 'orders', (select count(*) from public.order_bots x where x.bot_id = a.bot_id),
      -- sold counts orders the client has paid for and not got all their money back. earned is the same money as on the earnings page.
      'sold', m.sold, 'earned', m.earned, 'appeal', private.appeal_json(v_user, a.id)) order by a.id desc)
    from public.agents a left join public.bots b on b.id = a.bot_id
    cross join lateral (select count(*) filter (where s.price > s.refunded and exists (select 1 from public.payments y where y.order_id = s.order_id)) as sold, coalesce(sum(s.share) filter (where s.ready_on is not null), 0) as earned
      from private.sales(v_user) s join public.order_bots x on x.order_id = s.order_id where x.bot_id = a.bot_id) m where a.builder_id = v_user), '[]');
end $$;

-- Adds one or several agents at once, each with only its name.
create function public.new_agents(p_names text[]) returns bigint[] language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.need_builder();
  v_left int;
  v_names text[];
  v_ids bigint[];
begin
  select array_agg(btrim(n.name) order by n.ord) into v_names from unnest(p_names) with ordinality n(name, ord) where btrim(coalesce(n.name, '')) <> '';
  if v_names is null then raise exception 'Write the name of at least one agent.'; end if;
  if (select count(distinct lower(n)) from unnest(v_names) n) < cardinality(v_names) then raise exception 'Two of these agents have the same name.'; end if;
  perform 1 from public.builders b where b.user_id = v_user for update;
  select 10 - count(*) into v_left from public.agents a where a.builder_id = v_user and a.live is null and a.status <> 'rejected';
  if v_left <= 0 then raise exception 'You have 10 agents that are not live yet. Finish or delete one first.'; end if;
  if cardinality(v_names) > v_left then raise exception 'You can have 10 agents that are not live yet, so you can add % more now.', v_left; end if;
  with made as (insert into public.agents (builder_id, draft) select v_user, private.clean_agent(jsonb_build_object('name', n.name)) from unnest(v_names) with ordinality n(name, ord) order by n.ord returning id)
    select array_agg(m.id order by m.id) into v_ids from made m;
  return v_ids;
end $$;

create function public.save_agent(p_agent bigint, p_draft jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v public.agents := private.my_agent(p_agent);
begin
  if v.status = 'sent' then raise exception 'An admin is checking this agent. Take it back first to change it.'; end if;
  if v.status = 'rejected' then raise exception 'This agent was not accepted, so it cannot be changed.'; end if;
  update public.agents a set draft = private.clean_agent(p_draft), status = case when a.status = 'approved' then 'draft' else a.status end where a.id = v.id;
end $$;

create function public.send_agent(p_agent bigint) returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.agents := private.my_agent(p_agent);
  v_missing text;
begin
  if v.status not in ('draft', 'changes') then raise exception 'There is nothing new to send.'; end if;
  select string_agg(f.label, ', ' order by f.ord) into v_missing from private.agent_fields() with ordinality f(key, label, longest, low, high, ord) where not v.draft ? f.key;
  if v_missing is not null then raise exception 'Still to fill in: %.', v_missing; end if;
  if v.draft = v.live then raise exception 'There is nothing new to send.'; end if;
  perform private.name_free(v.draft ->> 'name', v.id);
  update public.agents a set status = 'sent', sent_at = now(), version = a.version + 1, comments = '{}', answer = '' where a.id = v.id;
  perform private.log('account', 'agent_sent', auth.uid(), auth.uid(), jsonb_build_object('agent', v.draft ->> 'name'));
end $$;

create function public.take_back_agent(p_agent bigint) returns void language plpgsql security definer set search_path = '' as $$
declare v public.agents := private.my_agent(p_agent);
begin
  if v.status <> 'sent' then raise exception 'This agent is already checked. Reload the page.'; end if;
  update public.agents a set status = 'draft' where a.id = v.id;
end $$;

create function public.delete_agent(p_agent bigint) returns void language plpgsql security definer set search_path = '' as $$
declare v public.agents := private.my_agent(p_agent);
begin
  if v.version > 0 then raise exception 'This agent was sent to us before, so it stays in your list.'; end if;
  delete from public.agents a where a.id = v.id;
end $$;

create function public.pause_agent(p_agent bigint, p_pause boolean) returns void language plpgsql security definer set search_path = '' as $$
declare v public.agents := private.my_agent(p_agent);
begin
  if v.live is null or p_pause is null then raise exception 'This agent is not live yet.'; end if;
  update public.bots b set paused = p_pause where b.id = v.bot_id;
  perform private.log('account', case when p_pause then 'agent_paused' else 'agent_resumed' end, auth.uid(), auth.uid(), jsonb_build_object('agent', v.live ->> 'name'));
end $$;

-- When someone stops being a builder, their agents leave the shop at once.
create function private.on_builder_removed() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.bots b set paused = true where b.builder_id = old.user_id;
  return old;
end $$;
create trigger on_builder_removed after delete on public.user_roles for each row when (old.role = 'builder') execute function private.on_builder_removed();

-- What a signed-in client can see and order
create function public.shop_agents() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := private.signed_in();
begin
  return coalesce((select jsonb_agg(a.live || jsonb_build_object('id', a.id, 'bot', a.bot_id, 'by', b.name, 'mine', a.builder_id = v_user) order by a.live_at desc)
    from public.agents a join public.bots x on x.id = a.bot_id join public.builders b on b.user_id = a.builder_id where a.live is not null and not x.hidden and not x.paused), '[]');
end $$;

-- ---------- money ----------
-- One line for each order of a builder's agent. owed can be below zero after a refund on an order that was already paid out.
create function private.sales(p_builder uuid) returns table (order_id bigint, agent text, business text, stage smallint, closed boolean, placed_at timestamptz, price int, refunded int, rate smallint, commission int, share int, ready_on timestamptz, on_hold boolean, listed int, paid_out int, owed int)
language sql stable security definer set search_path = '' as $$
  select t.id, t.agent, t.business, t.stage, t.closed, t.placed_at, t.price, t.refunded, t.rate, t.fee, t.price - t.refunded - t.fee, t.ready_on, t.on_hold, t.listed, t.paid_out,
    case when t.ready_on <= now() and not t.on_hold then t.price - t.refunded - t.fee - t.listed else 0 end
  from (select o.id, (select ob.name from public.order_bots ob where ob.order_id = o.id limit 1) as agent,
      case when exists (select 1 from public.payments p where p.order_id = o.id) then coalesce(nullif(b.name, ''), (select pr.full_name from public.profiles pr where pr.id = o.placed_by)) end as business,
      o.stage, o.closed_at is not null as closed, o.placed_at, o.price, r.refunded, o.commission as rate, round((o.price - r.refunded) * o.commission / 100.0)::int as fee, r.on_hold,
      case when o.work_accepted_at is not null then greatest(o.work_accepted_at, (select p.paid_at from public.payments p where p.order_id = o.id and p.half = 2)) + o.payout_days * interval '1 day' end
        + case when (select count(*) from public.payments p where p.order_id = o.id) < 2 then null else interval '0' end as ready_on,
      l.listed, l.paid_out
    from public.orders o join public.businesses b on b.id = o.business_id
    cross join lateral (select coalesce(sum(x.amount) filter (where x.status = 'returned'), 0)::int as refunded, coalesce(bool_or(x.status = 'asked'), false) as on_hold from public.refunds x join public.payments p on p.id = x.payment_id where p.order_id = o.id) r
    cross join lateral (select coalesce(sum(x.amount) filter (where y.status <> 'declined'), 0)::int as listed, coalesce(sum(x.amount) filter (where y.status = 'paid'), 0)::int as paid_out from public.payout_lines x join public.payouts y on y.id = x.payout_id where x.order_id = o.id) l
    where o.builder_id = p_builder) t;
$$;

create function public.my_earnings() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_user uuid := private.need_builder();
begin
  return jsonb_build_object(
    'sales', coalesce((select jsonb_agg(to_jsonb(s) order by s.order_id desc) from private.sales(v_user) s), '[]'),
    'payouts', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'amount', p.amount, 'status', p.status, 'prepared_at', p.prepared_at, 'decided_at', p.decided_at, 'reference', case when p.status = 'paid' then p.answer end, 'bank_last', right(p.bank_account, 4),
      'lines', (select jsonb_agg(jsonb_build_object('order_id', l.order_id, 'amount', l.amount) order by l.order_id) from public.payout_lines l where l.payout_id = p.id)) order by p.id desc) from public.payouts p where p.builder_id = v_user and p.status <> 'declined'), '[]'));
end $$;

-- ---------- for admins: builders ----------
create function public.team_builders() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('reviews');
  return coalesce((select jsonb_agg(jsonb_build_object('id', b.user_id, 'status', b.status, 'name', b.name, 'person', p.full_name, 'email', u.email, 'about', b.about, 'past_work', b.past_work, 'portfolio', b.portfolio, 'github', b.github, 'linkedin', b.linkedin, 'files', private.files_json(b.user_id), 'country', b.country, 'id_kind', b.id_kind, 'legal_name', b.legal_name, 'id_number', b.id_number, 'bank_name', b.bank_name,
      'bank_last', right(b.bank_account, 4), 'bank_code', b.bank_code, 'bank_ok', b.bank_ok, 'has_paper', private.has_paper(b.user_id),
      -- An upload link works for two hours, so a paper can still change after it was sent. Then the admin is told.
      'paper_changed', b.status in ('sent', 'approved') and exists (select 1 from storage.objects s where s.bucket_id = 'builder-papers' and s.name = b.user_id || '/identity' and s.version is distinct from b.paper_version), 'answer', b.answer, 'sent_at', b.sent_at, 'mine', b.user_id = auth.uid(),
      'blocked', private.is_blocked(b.user_id), 'same_id', exists (select 1 from public.builders x where (x.country, x.id_kind, x.id_number) = (b.country, b.id_kind, b.id_number) and x.user_id <> b.user_id), 'can_sell', exists (select 1 from public.user_roles r where r.user_id = b.user_id and r.role = 'builder'),
      'agents', (select count(*) from public.agents a where a.builder_id = b.user_id and a.live is not null), 'owed', (select coalesce(sum(s.owed), 0) from private.sales(b.user_id) s),
      'lines', coalesce((select jsonb_agg(jsonb_build_object('order_id', s.order_id, 'agent', s.agent, 'price', s.price, 'refunded', s.refunded, 'commission', s.commission, 'before', s.listed, 'amount', s.owed) order by s.order_id) from private.sales(b.user_id) s where s.owed <> 0), '[]')) order by b.sent_at)
    from public.builders b join public.profiles p on p.id = b.user_id join auth.users u on u.id = b.user_id where b.status <> 'draft'), '[]');
end $$;

create function public.decide_builder(p_user uuid, p_decision text, p_text text default '') returns void language plpgsql security definer set search_path = '' as $$
declare v public.builders;
begin
  perform private.need_admin('reviews');
  perform private.not_builder(p_user);
  select b.* into v from public.builders b where b.user_id = p_user for update;
  if v.status is distinct from 'sent' then raise exception 'This application is not waiting for an answer.'; end if;
  if p_decision is null or p_decision not in ('approve', 'changes', 'reject') then raise exception 'Choose an answer.'; end if;
  if p_decision = 'approve' then
    -- The paper has to be the one that was sent, not one swapped in later.
    if not exists (select 1 from storage.objects s where s.bucket_id = 'builder-papers' and s.name = p_user || '/identity' and s.version is not distinct from v.paper_version) then
      raise exception 'The identity paper changed after it was sent. Ask for it again.';
    end if;
    insert into public.user_roles (user_id, role, granted_by) values (p_user, 'builder', auth.uid()) on conflict do nothing;
  end if;
  update public.builders b set status = case p_decision when 'approve' then 'approved' when 'reject' then 'rejected' else 'changes' end, bank_ok = p_decision = 'approve', decided_at = now(), decided_by = auth.uid(),
    answer = case when p_decision = 'approve' then '' else private.clean(p_text, 500, 'Tell the seller why.') end where b.user_id = p_user;
  perform private.log('admin', case p_decision when 'approve' then 'builder_approved' when 'reject' then 'builder_rejected' else 'builder_sent_back' end, auth.uid(), p_user);
end $$;

-- p_last is the number the admin saw, so a change made in between is not waved through.
create function public.check_bank(p_user uuid, p_last text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.need_admin('reviews');
  perform private.not_builder(p_user);
  update public.builders b set bank_ok = true where b.user_id = p_user and b.status = 'approved' and not b.bank_ok and right(b.bank_account, 4) || b.bank_code = p_last;
  if not found then raise exception 'These bank details changed. Reload the page.'; end if;
  perform private.log('admin', 'bank_checked', auth.uid(), p_user);
end $$;

-- ---------- for admins: agents ----------
create function public.team_agents() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('reviews');
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'status', a.status, 'version', a.version, 'draft', case when a.status in ('sent', 'rejected') then a.draft end, 'live', a.live, 'sent_at', a.sent_at, 'answer', a.answer, 'by', b.name, 'builder_id', a.builder_id, 'mine', a.builder_id = auth.uid(),
      'paused', coalesce(x.paused, false), 'hidden', coalesce(x.hidden, false),
      'reviews', coalesce((select jsonb_agg(jsonb_build_object('decision', r.decision, 'version', r.version, 'answer', r.answer, 'comments', r.comments, 'by', p.full_name, 'at', r.at) order by r.id desc) from public.agent_reviews r left join public.profiles p on p.id = r.by where r.agent_id = a.id), '[]')) order by a.sent_at)
    from public.agents a join public.builders b on b.user_id = a.builder_id left join public.bots x on x.id = a.bot_id where a.version > 0), '[]');
end $$;

create function private.review_checks() returns text[] language sql immutable set search_path = '' as $$
  select array['demo', 'tested', 'asks', 'says_ai', 'data', 'off_switch', 'cost', 'honest'];
$$;

create function public.decide_agent(p_agent bigint, p_version int, p_decision text, p_checks text[] default '{}', p_comments jsonb default '{}', p_text text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.agents;
  v_comments jsonb;
  v_text text := btrim(coalesce(p_text, ''));
begin
  perform private.need_admin('reviews');
  select a.* into v from public.agents a where a.id = p_agent for update;
  if v.id is null then raise exception 'This agent was not found.'; end if;
  perform private.not_builder(v.builder_id);
  if v.status <> 'sent' or v.version is distinct from p_version then raise exception 'This agent changed since you opened it. Reload the page.'; end if;
  select coalesce(jsonb_object_agg(c.key, left(btrim(c.value), 300)), '{}') into v_comments from jsonb_each_text(coalesce(p_comments, '{}')) c join private.agent_fields() f on f.key = c.key where btrim(c.value) <> '';
  if char_length(v_text) > 500 then raise exception 'Please keep it under 500 letters.'; end if;

  if p_decision = 'approve' then
    if not coalesce(p_checks, '{}') @> private.review_checks() then raise exception 'Tick every line of the checklist first.'; end if;
    if v_comments <> '{}' then raise exception 'You wrote comments. Send the agent back, or clear them first.'; end if;
    if not exists (select 1 from public.user_roles r where r.user_id = v.builder_id and r.role = 'builder') then raise exception 'This agent seller account is closed.'; end if;
    perform private.not_blocked(v.builder_id);
    perform pg_advisory_xact_lock(hashtext('ezd_bot_names'));
    perform private.name_free(v.draft ->> 'name', v.id);
    insert into public.bots (id, name, builder_id, price, days) values ('ag-' || v.id, v.draft ->> 'name', v.builder_id, (v.draft ->> 'price')::int, (v.draft ->> 'days')::int)
      on conflict (id) do update set name = excluded.name, price = excluded.price, days = excluded.days;
    update public.agents a set status = 'approved', live = a.draft, bot_id = 'ag-' || a.id, live_at = coalesce(a.live_at, now()), comments = '{}', answer = '' where a.id = v.id;
  elsif p_decision = 'changes' then
    if v_comments = '{}' and v_text = '' then raise exception 'Tell the seller what to change.'; end if;
    update public.agents a set status = 'changes', comments = v_comments, answer = v_text where a.id = v.id;
  elsif p_decision = 'reject' then
    if v.live is not null then raise exception 'This agent is already live. Send the update back, or take the agent off sale in Shop.'; end if;
    update public.agents a set status = 'rejected', comments = v_comments, answer = private.clean(v_text, 500, 'Tell the seller why.') where a.id = v.id;
  else raise exception 'Choose an answer.'; end if;

  insert into public.agent_reviews (agent_id, version, decision, checks, comments, answer, content, by) values (v.id, v.version, p_decision, coalesce(p_checks, '{}'), v_comments, v_text, v.draft, auth.uid());
  perform private.log('admin', case p_decision when 'approve' then 'agent_approved' when 'reject' then 'agent_rejected' else 'agent_sent_back' end, auth.uid(), v.builder_id, jsonb_build_object('agent', v.draft ->> 'name'));
end $$;

-- ---------- payouts ----------
-- Only a super admin gets the full bank number, because they send the money.
create function public.team_payouts() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin('reviews');
  return coalesce((select jsonb_agg(jsonb_build_object('id', y.id, 'builder', b.name, 'builder_id', y.builder_id, 'amount', y.amount, 'status', y.status, 'prepared_by', p.full_name, 'prepared_at', y.prepared_at, 'decided_by', d.full_name, 'decided_at', y.decided_at, 'answer', y.answer,
      'bank_name', y.bank_name, 'bank_code', y.bank_code, 'bank_account', case when private.has_role('super_admin') then y.bank_account else 'ending ' || right(y.bank_account, 4) end,
      'can_decide', private.has_role('super_admin') and y.prepared_by is distinct from auth.uid() and y.builder_id <> auth.uid(),
      'lines', (select jsonb_agg(jsonb_build_object('order_id', l.order_id, 'amount', l.amount) order by l.order_id) from public.payout_lines l where l.payout_id = y.id)) order by y.status = 'prepared' desc, y.id desc)
    from public.payouts y join public.builders b on b.user_id = y.builder_id left join public.profiles p on p.id = y.prepared_by left join public.profiles d on d.id = y.decided_by), '[]');
end $$;

-- p_amount is the total the admin saw.
create function public.prepare_payout(p_builder uuid, p_amount int) returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.builders;
  v_id bigint;
  v_total int;
begin
  perform private.need_admin('reviews');
  perform private.not_builder(p_builder);
  select b.* into v from public.builders b where b.user_id = p_builder for update;
  if v.user_id is null then raise exception 'This seller was not found.'; end if;
  perform private.not_blocked(p_builder);
  if not v.bank_ok then raise exception 'Check the bank details first.'; end if;
  if exists (select 1 from public.payouts y where y.builder_id = p_builder and y.status = 'prepared') then raise exception 'This seller is already on the list.'; end if;
  select coalesce(sum(s.owed), 0) into v_total from private.sales(p_builder) s;
  if v_total <= 0 then raise exception 'There is nothing to pay yet.'; end if;
  if v_total is distinct from p_amount then raise exception 'The amount changed. Reload the page.'; end if;
  insert into public.payouts (builder_id, amount, bank_name, bank_account, bank_code, prepared_by) values (p_builder, v_total, v.bank_name, v.bank_account, v.bank_code, auth.uid()) returning id into v_id;
  insert into public.payout_lines (payout_id, order_id, amount) select v_id, s.order_id, s.owed from private.sales(p_builder) s where s.owed <> 0;
  perform private.log('admin', 'payout_prepared', auth.uid(), p_builder, jsonb_build_object('payout', v_id::text, 'amount', v_total::text));
end $$;

-- Yes is pressed after the money has been sent. p_text is the bank reference, or the reason for no.
create function public.decide_payout(p_payout bigint, p_yes boolean, p_text text) returns void language plpgsql security definer set search_path = '' as $$
declare
  v public.payouts;
  b public.builders;
begin
  perform private.need('super_admin');
  if p_yes is null then raise exception 'Choose yes or no.'; end if;
  select x.* into b from public.builders x join public.payouts y on y.builder_id = x.user_id where y.id = p_payout for update of x;
  select y.* into v from public.payouts y where y.id = p_payout for update;
  if v.id is null or v.status <> 'prepared' then raise exception 'This payout is already decided.'; end if;
  perform private.not_builder(v.builder_id);
  if v.prepared_by = auth.uid() then raise exception 'You prepared this payout. Another super admin has to approve it.'; end if;
  if p_yes then
    perform private.not_blocked(v.builder_id);
    if not b.bank_ok or (b.bank_account, b.bank_code, b.bank_name) is distinct from (v.bank_account, v.bank_code, v.bank_name) then raise exception 'The bank details changed after this was prepared. Say no, so it can be prepared again.'; end if;
    if exists (select 1 from private.sales(v.builder_id) s join public.payout_lines l on l.order_id = s.order_id where l.payout_id = v.id and (s.on_hold or s.share <> s.listed)) then
      raise exception 'A refund changed this amount. Say no, so it can be prepared again.';
    end if;
  end if;
  update public.payouts y set status = case when p_yes then 'paid' else 'declined' end, answer = private.clean(p_text, 200, case when p_yes then 'Enter the bank reference number.' else 'Write why.' end), decided_by = auth.uid(), decided_at = now() where y.id = v.id;
  perform private.log('owner', case when p_yes then 'payout_paid' else 'payout_declined' end, auth.uid(), v.builder_id, jsonb_build_object('payout', v.id::text, 'amount', v.amount::text));
end $$;

-- ---------- open only what is needed ----------
grant execute on function private.my_paper(text, boolean), private.my_work(text, text) to authenticated;
grant execute on function public.my_builder(), public.save_builder(text, text, text, text, text, text, text, text, text, text, text, text, text), public.save_portfolio(text, text, text), public.start_work_file(text), public.finish_work_file(uuid), public.drop_work_file(uuid), public.send_builder(), public.change_bank(text, text, text), public.my_agents(), public.new_agents(text[]), public.save_agent(bigint, jsonb), public.send_agent(bigint),
  public.take_back_agent(bigint), public.delete_agent(bigint), public.pause_agent(bigint, boolean), public.shop_agents(), public.my_earnings(), public.team_builders(), public.decide_builder(uuid, text, text), public.check_bank(uuid, text), public.team_agents(),
  public.decide_agent(bigint, int, text, text[], jsonb, text), public.team_payouts(), public.prepare_payout(uuid, int), public.decide_payout(bigint, boolean, text) to authenticated;
