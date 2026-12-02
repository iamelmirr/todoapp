-- Azra & Elmo — Supabase schema
-- Run once in Supabase → SQL Editor. Then enable: Authentication → Sign In / Providers → "Allow anonymous sign-ins".

create extension if not exists pgcrypto;

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  person text not null check (person in ('azra', 'elmo')),
  push_token text,
  updated_at timestamptz not null default now(),
  unique (couple_id, person)
);

create table if not exists public.prayer_logs (
  couple_id uuid not null references public.couples (id) on delete cascade,
  person text not null check (person in ('azra', 'elmo')),
  day date not null,
  prayer text not null check (prayer in ('sabah', 'podne', 'ikindija', 'aksam', 'jacija')),
  status text not null check (status in ('on_time', 'late', 'qada', 'missed')),
  jamaah boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (couple_id, person, day, prayer)
);

create table if not exists public.qada (
  couple_id uuid not null references public.couples (id) on delete cascade,
  person text not null check (person in ('azra', 'elmo')),
  remaining integer not null default 0 check (remaining >= 0),
  primary key (couple_id, person)
);

create table if not exists public.wagers (
  couple_id uuid not null references public.couples (id) on delete cascade,
  week_start date not null,
  text text not null default '',
  primary key (couple_id, week_start)
);

create table if not exists public.dhikr (
  couple_id uuid not null references public.couples (id) on delete cascade,
  person text not null check (person in ('azra', 'elmo')),
  day date not null,
  kind text not null check (kind in ('subhanallah', 'elhamdulillah', 'allahuekber', 'salavat', 'istigfar')),
  count integer not null default 0 check (count >= 0),
  primary key (couple_id, person, day, kind)
);

create table if not exists public.events (
  id text primary key,
  couple_id uuid not null references public.couples (id) on delete cascade,
  person text not null check (person in ('azra', 'elmo')),
  kind text not null check (kind in ('prayed', 'nudge', 'day_complete', 'dhikr_goal')),
  prayer text,
  status text,
  jamaah boolean,
  dhikr text,
  at timestamptz not null default now()
);
create index if not exists events_couple_at on public.events (couple_id, at desc);

-- whose couple am I in?
create or replace function public.my_couple_id() returns uuid
language sql stable security definer set search_path = public as $$
  select couple_id from public.members where user_id = auth.uid()
$$;

-- which person am I?
create or replace function public.my_person() returns text
language sql stable security definer set search_path = public as $$
  select person from public.members where user_id = auth.uid()
$$;

alter table public.couples enable row level security;
alter table public.members enable row level security;
alter table public.prayer_logs enable row level security;
alter table public.qada enable row level security;
alter table public.wagers enable row level security;
alter table public.dhikr enable row level security;
alter table public.events enable row level security;

drop policy if exists "couple read" on public.couples;
create policy "couple read" on public.couples for select using (id = public.my_couple_id());

drop policy if exists "members read" on public.members;
create policy "members read" on public.members for select using (couple_id = public.my_couple_id());
drop policy if exists "members update self" on public.members;
create policy "members update self" on public.members for update using (user_id = auth.uid());

-- Everyone in the couple can read; you can only write your own rows.
drop policy if exists "logs read" on public.prayer_logs;
create policy "logs read" on public.prayer_logs for select using (couple_id = public.my_couple_id());
drop policy if exists "logs write" on public.prayer_logs;
create policy "logs write" on public.prayer_logs for all
  using (couple_id = public.my_couple_id() and person = public.my_person())
  with check (couple_id = public.my_couple_id() and person = public.my_person());

drop policy if exists "qada read" on public.qada;
create policy "qada read" on public.qada for select using (couple_id = public.my_couple_id());
drop policy if exists "qada write" on public.qada;
create policy "qada write" on public.qada for all
  using (couple_id = public.my_couple_id() and person = public.my_person())
  with check (couple_id = public.my_couple_id() and person = public.my_person());

-- The wager is shared: both can edit it.
drop policy if exists "wagers rw" on public.wagers;
create policy "wagers rw" on public.wagers for all
  using (couple_id = public.my_couple_id())
  with check (couple_id = public.my_couple_id());

drop policy if exists "dhikr read" on public.dhikr;
create policy "dhikr read" on public.dhikr for select using (couple_id = public.my_couple_id());
drop policy if exists "dhikr write" on public.dhikr;
create policy "dhikr write" on public.dhikr for all
  using (couple_id = public.my_couple_id() and person = public.my_person())
  with check (couple_id = public.my_couple_id() and person = public.my_person());

drop policy if exists "events read" on public.events;
create policy "events read" on public.events for select using (couple_id = public.my_couple_id());
drop policy if exists "events insert" on public.events;
create policy "events insert" on public.events for insert
  with check (couple_id = public.my_couple_id() and person = public.my_person());

-- Create a couple and join it as `p_person`. Returns the invite code.
create or replace function public.create_couple(p_person text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  loop
    v_code := upper(substr(translate(encode(gen_random_bytes(8), 'base64'), '+/=0O1Il', ''), 1, 6));
    exit when length(v_code) = 6 and not exists (select 1 from couples where code = v_code);
  end loop;
  insert into couples (code) values (v_code) returning id into v_id;
  delete from members where user_id = auth.uid();
  insert into members (user_id, couple_id, person) values (auth.uid(), v_id, p_person);
  return v_code;
end $$;

-- Join with the invite code. Re-joining as the same person (new phone, reinstall)
-- takes over that person's seat, so history is never lost.
create or replace function public.join_couple(p_code text, p_person text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into v_id from couples where code = upper(trim(p_code));
  if v_id is null then raise exception 'invalid code'; end if;
  delete from members where user_id = auth.uid();
  delete from members where couple_id = v_id and person = p_person;
  insert into members (user_id, couple_id, person) values (auth.uid(), v_id, p_person);
  return v_id;
end $$;

grant execute on function public.create_couple(text) to authenticated;
grant execute on function public.join_couple(text, text) to authenticated;

-- Realtime
alter table public.prayer_logs replica identity full;
do $$ begin
  begin alter publication supabase_realtime add table public.prayer_logs; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.qada; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.wagers; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.dhikr; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.events; exception when duplicate_object then null; end;
end $$;
