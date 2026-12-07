import { describe, expect, it } from "vitest";
import {
  generateMatchSlug,
  mapMatchPayload,
  normalizeMatchSlug,
  validateMatchForm,
  type PollFormValues,
  type RosterFormValues,
} from "../lib/matches";

const roster: RosterFormValues = {
  feeText: " 45k ",
  hostPasscode: "secret",
  location: " Sân Hồ Kỳ Hoà ",
  maxSlots: "24",
  mode: "roster",
  notes: " +1 lốc revive ",
  startTime: "2026-12-12T12:00:00.000Z",
  title: " Pickup 5v5 T7 ",
};

const poll: PollFormValues = {
  hostPasscode: "",
  mode: "poll",
  options: [" Sân thôi ", " Nghỉ ngơi "],
  question: " Tối CN 7h30-9h ",
};

describe("match form validation", () => {
  it("accepts complete roster and poll forms", () => {
    expect(validateMatchForm(roster)).toEqual({});
    expect(validateMatchForm(poll)).toEqual({});
  });

  it("rejects missing roster fields and invalid slot capacity", () => {
    expect(validateMatchForm({ ...roster, title: " ", startTime: "", location: "", maxSlots: "2.5" }))
      .toEqual(expect.objectContaining({
        location: expect.any(String),
        maxSlots: expect.any(String),
        startTime: expect.any(String),
        title: expect.any(String),
      }));
  });

  it("requires exactly two distinct, non-empty poll options", () => {
    expect(validateMatchForm({ ...poll, options: ["Sân thôi"] }).options).toBeTruthy();
    expect(validateMatchForm({ ...poll, options: ["Sân thôi", " sân thôi "] }).options).toBeTruthy();
  });
});

describe("slug generation", () => {
  it("creates stable URL-safe slugs with deterministic entropy", () => {
    const slug = generateMatchSlug(1_765_000_000_000, new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]));
    expect(slug).toMatch(/^m-[a-z0-9]+-[a-z0-9]{10}$/);
    expect(slug).toBe(generateMatchSlug(1_765_000_000_000, new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])));
  });

  it("extracts a match code from either a raw code or shared URL", () => {
    expect(normalizeMatchSlug("m-abc-2345")).toBe("m-abc-2345");
    expect(normalizeMatchSlug("https://example.com/m/m-abc-2345?ref=chat")).toBe("m-abc-2345");
  });
});

describe("match RPC payload mapping", () => {
  it("maps the roster form to exact create_match argument names", () => {
    expect(mapMatchPayload(roster, "m-roster-2345")).toEqual({
      p_fee_text: "45k",
      p_location: "Sân Hồ Kỳ Hoà",
      p_max_slots: 24,
      p_mode: "roster",
      p_notes: "+1 lốc revive",
      p_poll_option_one: null,
      p_poll_option_two: null,
      p_slug: "m-roster-2345",
      p_start_time: "2026-12-12T12:00:00.000Z",
      p_title: "Pickup 5v5 T7",
    });
  });

  it("maps the poll options to the two schema columns", () => {
    expect(mapMatchPayload(poll, "m-poll-234567")).toEqual({
      p_fee_text: null,
      p_location: null,
      p_max_slots: null,
      p_mode: "poll",
      p_notes: null,
      p_poll_option_one: "Sân thôi",
      p_poll_option_two: "Nghỉ ngơi",
      p_slug: "m-poll-234567",
      p_start_time: null,
      p_title: "Tối CN 7h30-9h",
    });
  });
});
