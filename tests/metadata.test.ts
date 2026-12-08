import { describe, expect, it } from "vitest";
import { buildMatchMetadata, matchDescription } from "../lib/match-metadata";
import type { MatchRow } from "../lib/supabase/database.types";

const baseMatch: MatchRow = {
  created_at: "2026-12-06T00:00:00.000Z",
  fee_text: "45k",
  id: "90ec1f5b-f5dc-4b25-9427-f842be91afad",
  location: "Sân Hồ Kỳ Hoà",
  max_slots: 24,
  mode: "roster",
  notes: null,
  poll_option_one: null,
  poll_option_two: null,
  slug: "m-roster-2345",
  start_time: "2026-12-12T12:00:00.000Z",
  title: "Pickup 5v5 T7",
};

describe("OpenGraph match metadata", () => {
  it("includes roster time, venue, slot count and canonical URL", () => {
    const metadata = buildMatchMetadata(baseMatch, "https://hoops.example");
    expect(matchDescription(baseMatch)).toContain("Sân Hồ Kỳ Hoà · 24 slot");
    expect(metadata).toMatchObject({
      description: expect.stringContaining("24 slot"),
      openGraph: {
        description: expect.stringContaining("Sân Hồ Kỳ Hoà"),
        title: "Pickup 5v5 T7 | HoopsSlot",
        url: "https://hoops.example/m/m-roster-2345",
      },
      title: { absolute: "Pickup 5v5 T7 | HoopsSlot" },
    });
  });

  it("lists both schema-backed poll options", () => {
    const poll = {
      ...baseMatch,
      fee_text: null,
      location: null,
      max_slots: null,
      mode: "poll" as const,
      poll_option_one: "Sân thôi",
      poll_option_two: "Nghỉ ngơi",
      start_time: null,
      title: "Tối CN 7h30-9h",
    };
    expect(buildMatchMetadata(poll).openGraph).toMatchObject({
      description: "Bình chọn: Sân thôi · Nghỉ ngơi",
    });
  });

  it("returns no-index metadata for a missing match", () => {
    expect(buildMatchMetadata(null)).toMatchObject({
      robots: { follow: false, index: false },
      title: { absolute: "Không tìm thấy kèo | HoopsSlot" },
    });
  });
});
