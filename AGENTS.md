# Project: HoopsSlot — Pickup Basketball Roster & Poll Web App

## Core Product Rules
- Mobile-first web app (375px–430px primary viewport) designed to open directly from Facebook Messenger / Zalo links.
- No mandatory account creation to join a match: users enter a display name and claim 1 or more slots; store a lightweight `player_token` in `localStorage` so they can edit/cancel only their own entry.
- Match Modes:
  1. **Slot Roster Mode** (e.g., max 24 slots, fee per person, date/time, venue, prize/note). Supports single claims (`13. Khoa`) and group block claims (`1-5. Hải`, `14-16. Đức`). Any claim exceeding `max_slots` automatically goes to a numbered **Waitlist** (`WL #1`, `WL #2`).
  2. **Quick Poll Mode** (e.g., "Sân thôi" vs "Nghỉ ngơi") with one-tap vote switching and live voter avatars/names.
- Include a one-tap **"Copy Roster for Messenger"** button that formats the current list cleanly (e.g., `1-5. Hải`, `6. Minh`...) so organizers can paste updates back into chat.

## Architecture & Concurrency Rules
- Stack: Next.js (App Router), TypeScript, Tailwind CSS, Supabase (Postgres + Realtime).
- **Concurrency Safety:** Slot claiming MUST execute via an atomic Postgres RPC function (`claim_slots`) using row-level locking (`SELECT ... FOR UPDATE` on the `matches` row) so simultaneous clicks never exceed `max_slots` or assign duplicate slot numbers.
- When a confirmed player cancels, automatically promote the earliest Waitlist entry that fits the freed capacity (or prompt/split cleanly if configured).

## Verification & Quality
- Every feature task must include unit/integration tests (Vitest) covering slot allocation, group claims, waitlist overflow, and cancellation promotion.
- Run `npm run lint`, `npm run typecheck`, and `npm test` before finishing any task.
