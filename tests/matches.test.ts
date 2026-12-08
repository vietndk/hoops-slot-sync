import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { Pool, type PoolClient } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

type Entry = {
  id: string;
  status: "confirmed" | "waitlist";
  slot_start: number | null;
  slot_end: number | null;
  slot_range: string | null;
};

const databaseName = `hoops_test_${randomUUID().replaceAll("-", "")}`;
let admin: Pool | undefined;
let db: Pool;
let created = false;

describe.skipIf(!process.env.TEST_DATABASE_URL)("database integration", () => {
beforeAll(async () => {
  const connectionString = process.env.TEST_DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set TEST_DATABASE_URL to a disposable PostgreSQL instance. See README.md.");
  }

  admin = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
  const bootstrap = await admin.connect();
  try {
    // Supabase supplies these roles. Plain PostgreSQL needs them for the RLS tests.
    await bootstrap.query("begin");
    await bootstrap.query("select pg_advisory_xact_lock(1625968320)");
    await bootstrap.query(`do $$ begin
      if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
      if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
    end $$`);
    await bootstrap.query("commit");
  } finally {
    await bootstrap.query("rollback");
    bootstrap.release();
  }

  await admin.query(`create database ${databaseName} template template0`);
  created = true;
  const testUrl = new URL(connectionString);
  testUrl.pathname = `/${databaseName}`;
  db = new Pool({ connectionString: testUrl.toString(), max: 16, statement_timeout: 7000 });

  await db.query("create publication supabase_realtime");
  const migrationDir = new URL("../supabase/migrations/", import.meta.url);
  const migrations = (await readdir(migrationDir)).filter((file) => file.endsWith(".sql")).sort();
  for (const migration of migrations) {
    await db.query(await readFile(new URL(migration, migrationDir), "utf8"));
  }
}, 20_000);

afterAll(async () => {
  try {
    await db?.end();
    if (created) await admin?.query(`drop database ${databaseName}`);
  } finally {
    await admin?.end();
  }
});

async function roster(capacity: number): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    "insert into matches (slug, title, mode, max_slots) values ($1, 'Sunday hoops', 'roster', $2) returning id",
    [`m-${randomUUID().replaceAll("-", "").slice(0, 12)}`, capacity],
  );
  return rows[0].id;
}

async function claim(
  matchId: string, count: number, token = randomUUID(), client: Pool | PoolClient = db,
): Promise<Entry> {
  const { rows } = await client.query<Entry>(
    "select * from claim_slots($1, 'Hải', $2, $3)", [matchId, count, token],
  );
  return rows[0];
}

async function cancel(matchId: string, entryId: string, token: string): Promise<boolean> {
  const { rows } = await db.query<{ cancelled: boolean }>(
    "select cancel_slots($1, $2, $3) as cancelled", [matchId, entryId, token],
  );
  return rows[0].cancelled;
}

async function entries(matchId: string): Promise<Entry[]> {
  const { rows } = await db.query<Entry>(
    "select * from match_entries where match_id = $1 order by queue_order", [matchId],
  );
  return rows;
}

describe("roster RPCs", () => {
  it("allocates single slots and whole groups, then queues overflow and makes retries idempotent", async () => {
    const matchId = await roster(6);
    const token = randomUUID();
    const group = await claim(matchId, 5, token);
    expect(group).toMatchObject({ status: "confirmed", slot_range: "1-5" });
    expect((await claim(matchId, 5, token)).id).toBe(group.id);
    expect(await claim(matchId, 2)).toMatchObject({ status: "waitlist", slot_range: null });
    expect(await claim(matchId, 1)).toMatchObject({ status: "confirmed", slot_range: "6" });
    expect(await entries(matchId)).toHaveLength(3);
  });

  it("blocks a competing transaction on the match row and reevaluates capacity after commit", async () => {
    const matchId = await roster(2);
    const first = await db.connect();
    const second = await db.connect();
    let pending: Promise<Entry> | undefined;
    try {
      const { rows: [{ pid: firstPid }] } = await first.query<{ pid: number }>("select pg_backend_pid() as pid");
      const { rows: [{ pid: secondPid }] } = await second.query<{ pid: number }>("select pg_backend_pid() as pid");
      await first.query("begin");
      expect(await claim(matchId, 2, randomUUID(), first)).toMatchObject({ slot_range: "1-2" });
      pending = claim(matchId, 2, randomUUID(), second);
      void pending.catch(() => {});
      await expect.poll(async () => {
        const { rows } = await db.query<{ blockers: number[] }>(
          "select pg_blocking_pids($1) as blockers", [secondPid],
        );
        return rows[0].blockers;
      }).toContain(firstPid);
      const { rows } = await first.query<{ relation_lock: boolean }>(`select exists (
        select 1 from pg_locks where pid = pg_backend_pid()
        and relation = 'matches'::regclass and mode = 'RowShareLock' and granted
      ) as relation_lock`);
      expect(rows[0].relation_lock).toBe(true);
      await first.query("commit");
      await expect(pending).resolves.toMatchObject({ status: "waitlist", slot_range: null });
    } finally {
      await first.query("rollback");
      await pending?.catch(() => {});
      first.release();
      second.release();
    }
  });

  it("keeps all concurrent claims within capacity and produces disjoint slot ranges", async () => {
    const matchId = await roster(8);
    const results = await Promise.all(Array.from({ length: 12 }, () => claim(matchId, 2)));
    expect(results.filter((entry) => entry.status === "confirmed").map((entry) => entry.slot_range).sort())
      .toEqual(["1-2", "3-4", "5-6", "7-8"]);
    expect(results.filter((entry) => entry.status === "waitlist")).toHaveLength(8);
    expect(await entries(matchId)).toHaveLength(12);
  });

  it("promotes the earliest fitting groups after an authorized cancellation without renumbering existing claims", async () => {
    const matchId = await roster(5);
    const token = randomUUID();
    const departing = await claim(matchId, 3, token);
    const staying = await claim(matchId, 2);
    const tooBig = await claim(matchId, 4);
    const firstFit = await claim(matchId, 2);
    const secondFit = await claim(matchId, 1);
    const later = await claim(matchId, 1);

    expect(await cancel(matchId, departing.id, randomUUID())).toBe(false);
    expect((await entries(matchId)).filter((entry) => entry.status === "waitlist")).toHaveLength(4);
    expect(await cancel(matchId, departing.id, token)).toBe(true);
    expect(await cancel(matchId, departing.id, token)).toBe(false);
    expect(await entries(matchId)).toMatchObject([
      { id: staying.id, status: "confirmed", slot_range: "4-5" },
      { id: tooBig.id, status: "waitlist", slot_range: null },
      { id: firstFit.id, status: "confirmed", slot_range: "1-2" },
      { id: secondFit.id, status: "confirmed", slot_range: "3" },
      { id: later.id, status: "waitlist", slot_range: null },
    ]);
  });

  it("does not split a group across isolated free slots and can cancel a waitlisted entry", async () => {
    const matchId = await roster(3);
    const leftToken = randomUUID();
    const rightToken = randomUUID();
    const waitingToken = randomUUID();
    const left = await claim(matchId, 1, leftToken);
    const middle = await claim(matchId, 1);
    const right = await claim(matchId, 1, rightToken);
    const waiting = await claim(matchId, 2, waitingToken);
    expect(await cancel(matchId, left.id, leftToken)).toBe(true);
    expect(await cancel(matchId, right.id, rightToken)).toBe(true);
    expect(await entries(matchId)).toMatchObject([
      { id: middle.id, slot_range: "2" },
      { id: waiting.id, status: "waitlist", slot_range: null },
    ]);
    expect(await cancel(matchId, waiting.id, waitingToken)).toBe(true);
    expect(await entries(matchId)).toMatchObject([{ id: middle.id, slot_range: "2" }]);
  });
});

it("switches a poll vote in place and rejects roster claims on polls", async () => {
  const { rows: [{ id }] } = await db.query<{ id: string }>(`insert into matches
    (slug, title, mode, poll_option_one, poll_option_two)
    values ($1, 'Sunday plans', 'poll', 'Sân thôi', 'Nghỉ ngơi') returning id`,
    [`m-${randomUUID().replaceAll("-", "").slice(0, 12)}`]);
  const token = randomUUID();
  const first = await db.query("select * from cast_poll_vote($1, 'Khoa', 1, $2)", [id, token]);
  const switched = await db.query("select * from cast_poll_vote($1, 'Khoa', 2, $2)", [id, token]);
  expect(switched.rows[0]).toMatchObject({ id: first.rows[0].id, option_number: 2 });
  expect((await db.query("select * from poll_votes where match_id = $1", [id])).rowCount).toBe(1);
  await expect(claim(id, 1, token)).rejects.toMatchObject({ code: "P0002" });
});

it("allows anonymous RPC calls and reads while blocking direct writes and token access", async () => {
  const matchId = await roster(1);
  const client = await db.connect();
  try {
    await client.query("set role anon");
    const entry = await claim(matchId, 1, randomUUID(), client);
    expect(entry).not.toHaveProperty("player_token");
    expect((await client.query("select * from match_entries where id = $1", [entry.id])).rowCount).toBe(1);
    await expect(client.query("delete from match_entries where id = $1", [entry.id]))
      .rejects.toMatchObject({ code: "42501" });
    await expect(client.query("select player_token from hoops_private.roster_owners"))
      .rejects.toMatchObject({ code: "42501" });
  } finally {
    await client.query("reset role");
    client.release();
  }
  const publication = await db.query<{ tablename: string }>(
    "select tablename from pg_publication_tables where pubname = 'supabase_realtime' order by tablename",
  );
  expect(publication.rows.map((row) => row.tablename)).toEqual(["match_entries", "poll_votes"]);
});
});
