import type { Metadata } from "next";
import type { MatchRow } from "./supabase/database.types";

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function matchDescription(match: MatchRow): string {
  if (match.mode === "poll") {
    return `Bình chọn: ${match.poll_option_one} · ${match.poll_option_two}`;
  }

  return [
    match.start_time ? dateFormatter.format(new Date(match.start_time)) : null,
    match.location,
    match.max_slots ? `${match.max_slots} slot` : null,
  ].filter(Boolean).join(" · ");
}

export function buildMatchMetadata(match: MatchRow | null, origin = "http://localhost:3000"): Metadata {
  if (!match) {
    return {
      description: "Kèo này không tồn tại hoặc đã được gỡ.",
      robots: { follow: false, index: false },
      title: { absolute: "Không tìm thấy kèo | HoopsSlot" },
    };
  }

  const title = `${match.title} | HoopsSlot`;
  const description = matchDescription(match);
  const url = new URL(`/m/${match.slug}`, origin).toString();

  return {
    alternates: { canonical: url },
    description,
    openGraph: {
      description,
      locale: "vi_VN",
      siteName: "HoopsSlot",
      title,
      type: "website",
      url,
    },
    title: { absolute: title },
    twitter: {
      card: "summary",
      description,
      title,
    },
  };
}
