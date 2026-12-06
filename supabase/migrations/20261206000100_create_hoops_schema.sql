begin;

create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;
create schema hoops_private;

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  title text not null check (btrim(title) <> ''),
  mode text not null check (mode in ('roster', 'poll')),
  max_slots integer,
  fee_text text,
  location text,
  start_time timestamptz,
  notes text,
  poll_option_one text,
  poll_option_two text,
  created_at timestamptz not null default now(),
  check (
    (mode = 'roster' and max_slots is not null and max_slots > 0
      and poll_option_one is null and poll_option_two is null)
    or
    (mode = 'poll' and max_slots is null
      and poll_option_one is not null and btrim(poll_option_one) <> ''
      and poll_option_two is not null and btrim(poll_option_two) <> ''
      and btrim(poll_option_one) <> btrim(poll_option_two))
  )
);

create table public.match_entries (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  slot_count integer not null check (slot_count > 0),
  status text not null check (status in ('confirmed', 'waitlist')),
  slot_start integer,
  slot_end integer,
  slot_range text generated always as (
    case when slot_start = slot_end then slot_start::text
         else slot_start::text || '-' || slot_end::text end
  ) stored,
  queue_order bigint generated always as identity,
  check (
    (status = 'confirmed' and slot_start is not null and slot_end is not null
      and slot_start > 0 and slot_end::bigint = slot_start::bigint + slot_count - 1)
    or (status = 'waitlist' and slot_start is null and slot_end is null)
  ),
  exclude using gist (
    match_id with =,
    int8range(slot_start::bigint, slot_end::bigint + 1) with &&
  ) where (status = 'confirmed')
);

create index match_entries_roster_idx on public.match_entries (match_id, slot_start)
  where status = 'confirmed';
create index match_entries_waitlist_idx on public.match_entries (match_id, queue_order)
  where status = 'waitlist';

create table public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  option_number integer not null check (option_number in (1, 2)),
  updated_at timestamptz not null default now()
);

create index poll_votes_match_idx on public.poll_votes (match_id);

create table hoops_private.roster_owners (
  match_id uuid not null,
  player_token uuid not null,
  entry_id uuid not null unique references public.match_entries(id) on delete cascade,
  primary key (match_id, player_token)
);

create table hoops_private.poll_owners (
  match_id uuid not null,
  player_token uuid not null,
  vote_id uuid not null unique references public.poll_votes(id) on delete cascade,
  primary key (match_id, player_token)
);

revoke all on schema hoops_private from public, anon, authenticated;
revoke all on public.matches, public.match_entries, public.poll_votes from public, anon, authenticated;
grant select on public.matches, public.match_entries, public.poll_votes to anon, authenticated;

alter table public.matches enable row level security;
alter table public.match_entries enable row level security;
alter table public.poll_votes enable row level security;

create policy read_matches on public.matches for select to anon, authenticated using (true);
create policy read_match_entries on public.match_entries for select to anon, authenticated using (true);
create policy read_poll_votes on public.poll_votes for select to anon, authenticated using (true);

do $$
begin
  if exists (select 1 from pg_catalog.pg_publication
             where pubname = 'supabase_realtime' and not puballtables) then
    alter publication supabase_realtime add table public.match_entries, public.poll_votes;
  end if;
end;
$$;

commit;
