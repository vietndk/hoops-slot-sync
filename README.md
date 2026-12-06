# HoopsSlot

Next.js App Router, TypeScript, and Tailwind CSS scaffold for pickup basketball rosters and quick polls. The app currently serves a landing page. The roster and poll workflows are implemented as Supabase RPCs.

## Develop

Use Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Run `npm run lint`, `npm run typecheck`, and `npm run build` to check the app.

## Database

Apply the files in `supabase/migrations/` in order. To use the Supabase CLI locally, run `supabase init` once, then `supabase start`. For a linked Supabase project, use `supabase db push` when you're ready to apply the migrations there.

Create matches from a trusted database connection. A roster match has `mode = 'roster'` and a positive `max_slots`. A poll has `mode = 'poll'` and two distinct option labels, `poll_option_one` and `poll_option_two`. Match details can include `fee_text`, `location`, `start_time`, and `notes`.

- `claim_slots(p_match_id, p_display_name, p_slot_count, p_player_token)` returns the entry with `status` and `slot_range`. It assigns the first contiguous block that fits the entire group. Otherwise the whole group joins the waitlist. An identical retry returns the existing entry. Each token can have one active entry per match.
- `cancel_slots(p_match_id, p_entry_id, p_player_token)` returns `true` on successful cancellation. If a confirmed group cancels, the RPC checks the waitlist in arrival order and promotes each group that fits an available contiguous block. Existing confirmed ranges keep their numbers. To display `WL #1`, `WL #2`, and so on, filter the match's entries to `waitlist`, sort by `queue_order`, and number those rows from one.
- `cast_poll_vote(p_match_id, p_display_name, p_option_number, p_player_token)` creates a vote for option `1` or `2`. Calling it again with the same token updates that vote in place.

Use a random UUID from `crypto.randomUUID()` as the player token and keep it in the player's browser. Match details, roster names, and votes are publicly readable. Tokens are stored in a private schema and are omitted from public queries, RPC responses, and Realtime changes.

## Integration tests

The Vitest suite runs the actual migrations against PostgreSQL and uses separate database connections to test concurrent claims. Use a disposable server with an administrative test role. The suite creates and drops a uniquely named database and adds the `anon` and `authenticated` roles if they're absent.

```sh
docker run --rm -d --name hoops-slot-sync-test \
  -e POSTGRES_PASSWORD=hoops_local_test \
  -p 127.0.0.1:54329:5432 postgres:17-alpine -c wal_level=logical
docker exec hoops-slot-sync-test pg_isready -h 127.0.0.1 -U postgres
TEST_DATABASE_URL=postgresql://postgres:hoops_local_test@127.0.0.1:54329/postgres npm test
docker stop hoops-slot-sync-test
```

Wait for `pg_isready` to report that the server is accepting connections before running the tests.
