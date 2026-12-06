begin;

-- The caller must hold the match row lock before reading or changing its roster.
create function hoops_private.first_open_slot(p_match_id uuid, p_capacity integer, p_count integer)
returns integer
language sql
volatile
set search_path = ''
as $$
  with occupied as (
    select 0 as slot_start, 0 as slot_end
    union all
    select slot_start, slot_end from public.match_entries
    where match_id = p_match_id and status = 'confirmed'
  ), gaps as (
    select slot_end::bigint + 1 as first_slot,
           lead(slot_start::bigint, 1, p_capacity::bigint + 1)
             over (order by slot_start) as next_occupied
    from occupied
  )
  select min(first_slot)::integer from gaps where next_occupied - first_slot >= p_count;
$$;

create function public.claim_slots(
  p_match_id uuid, p_display_name text, p_slot_count integer, p_player_token uuid
)
returns public.match_entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_capacity integer;
  v_first_slot integer;
  v_entry public.match_entries;
begin
  if p_slot_count is null or p_slot_count < 1 or p_player_token is null
     or p_display_name is null or char_length(btrim(p_display_name)) not between 1 and 80 then
    raise exception using errcode = '22023', message = 'Invalid slot count, display name, or player token';
  end if;

  select max_slots into v_capacity from public.matches
    where id = p_match_id and mode = 'roster' for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Roster match not found';
  end if;

  select e.* into v_entry from public.match_entries e
    join hoops_private.roster_owners o on o.entry_id = e.id
    where o.match_id = p_match_id and o.player_token = p_player_token;
  if found then
    if v_entry.slot_count = p_slot_count and v_entry.display_name = btrim(p_display_name) then
      return v_entry;
    end if;
    raise exception using errcode = '23505', message = 'Player already has an active claim for this match';
  end if;

  v_first_slot := hoops_private.first_open_slot(p_match_id, v_capacity, p_slot_count);
  insert into public.match_entries (match_id, display_name, slot_count, status, slot_start, slot_end)
    values (p_match_id, btrim(p_display_name), p_slot_count,
            case when v_first_slot is null then 'waitlist' else 'confirmed' end,
            v_first_slot, (v_first_slot::bigint + p_slot_count - 1)::integer)
    returning * into v_entry;

  insert into hoops_private.roster_owners (match_id, player_token, entry_id)
    values (p_match_id, p_player_token, v_entry.id);
  return v_entry;
end;
$$;

create function public.cancel_slots(p_match_id uuid, p_entry_id uuid, p_player_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_capacity integer;
  v_status text;
  v_waiting record;
  v_first_slot integer;
begin
  select max_slots into v_capacity from public.matches
    where id = p_match_id and mode = 'roster' for update;
  if not found then
    return false;
  end if;

  delete from public.match_entries e using hoops_private.roster_owners o
    where e.id = p_entry_id and e.match_id = p_match_id
      and o.entry_id = e.id and o.match_id = p_match_id and o.player_token = p_player_token
    returning e.status into v_status;
  if not found then
    return false;
  end if;
  if v_status = 'waitlist' then
    return true;
  end if;

  for v_waiting in
    select id, slot_count from public.match_entries
      where match_id = p_match_id and status = 'waitlist' order by queue_order
  loop
    v_first_slot := hoops_private.first_open_slot(p_match_id, v_capacity, v_waiting.slot_count);
    if v_first_slot is not null then
      update public.match_entries set status = 'confirmed', slot_start = v_first_slot,
        slot_end = (v_first_slot::bigint + v_waiting.slot_count - 1)::integer
      where id = v_waiting.id;
    end if;
  end loop;
  return true;
end;
$$;

create function public.cast_poll_vote(
  p_match_id uuid, p_display_name text, p_option_number integer, p_player_token uuid
)
returns public.poll_votes
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_vote_id uuid;
  v_vote public.poll_votes;
begin
  if p_option_number is null or p_option_number not in (1, 2) or p_player_token is null
     or p_display_name is null or char_length(btrim(p_display_name)) not between 1 and 80 then
    raise exception using errcode = '22023', message = 'Invalid poll option, display name, or player token';
  end if;

  perform 1 from public.matches where id = p_match_id and mode = 'poll' for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Poll match not found';
  end if;

  select vote_id into v_vote_id from hoops_private.poll_owners
    where match_id = p_match_id and player_token = p_player_token;
  if found then
    update public.poll_votes set display_name = btrim(p_display_name),
      option_number = p_option_number, updated_at = now()
      where id = v_vote_id returning * into v_vote;
  else
    insert into public.poll_votes (match_id, display_name, option_number)
      values (p_match_id, btrim(p_display_name), p_option_number) returning * into v_vote;
    insert into hoops_private.poll_owners (match_id, player_token, vote_id)
      values (p_match_id, p_player_token, v_vote.id);
  end if;
  return v_vote;
end;
$$;

revoke execute on function hoops_private.first_open_slot(uuid, integer, integer) from public;
revoke execute on function public.claim_slots(uuid, text, integer, uuid) from public;
revoke execute on function public.cancel_slots(uuid, uuid, uuid) from public;
revoke execute on function public.cast_poll_vote(uuid, text, integer, uuid) from public;
grant execute on function public.claim_slots(uuid, text, integer, uuid) to anon, authenticated;
grant execute on function public.cancel_slots(uuid, uuid, uuid) to anon, authenticated;
grant execute on function public.cast_poll_vote(uuid, text, integer, uuid) to anon, authenticated;

commit;
