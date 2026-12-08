import { cache } from "react";
import { createClient } from "./supabase/server";
import { hasSupabaseEnvironment } from "./supabase/env";
import type { MatchRow } from "./supabase/database.types";

export const getMatchBySlug = cache(async (slug: string): Promise<MatchRow | null> => {
  if (!hasSupabaseEnvironment()) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .select("id, slug, title, mode, max_slots, fee_text, location, start_time, notes, poll_option_one, poll_option_two, created_at")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Unable to load match", error.message);
    return null;
  }

  return data;
});
