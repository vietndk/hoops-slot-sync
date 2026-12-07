begin;

alter table public.matches add column slug text;

update public.matches
set slug = left(replace(id::text, '-', ''), 12)
where slug is null;

alter table public.matches
  alter column slug set not null,
  add constraint matches_slug_format check (slug ~ '^[a-z0-9][a-z0-9-]{5,31}$'),
  add constraint matches_slug_key unique (slug);

create function public.create_match(
  p_slug text,
  p_title text,
  p_mode text,
  p_max_slots integer default null,
  p_fee_text text default null,
  p_location text default null,
  p_start_time timestamptz default null,
  p_notes text default null,
  p_poll_option_one text default null,
  p_poll_option_two text default null
)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.matches;
begin
  if p_slug is null or p_slug !~ '^[a-z0-9][a-z0-9-]{5,31}$'
     or p_title is null or btrim(p_title) = ''
     or p_mode is null or p_mode not in ('roster', 'poll') then
    raise exception using errcode = '22023', message = 'Invalid match details';
  end if;

  insert into public.matches (
    slug,
    title,
    mode,
    max_slots,
    fee_text,
    location,
    start_time,
    notes,
    poll_option_one,
    poll_option_two
  ) values (
    p_slug,
    btrim(p_title),
    p_mode,
    p_max_slots,
    nullif(btrim(p_fee_text), ''),
    nullif(btrim(p_location), ''),
    p_start_time,
    nullif(btrim(p_notes), ''),
    nullif(btrim(p_poll_option_one), ''),
    nullif(btrim(p_poll_option_two), '')
  ) returning * into v_match;

  return v_match;
end;
$$;

revoke execute on function public.create_match(
  text, text, text, integer, text, text, timestamptz, text, text, text
) from public;
grant execute on function public.create_match(
  text, text, text, integer, text, text, timestamptz, text, text, text
) to anon, authenticated;

commit;
