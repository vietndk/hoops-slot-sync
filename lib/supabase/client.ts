import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseEnvironment } from "./env";

let client: SupabaseClient<Database> | undefined;

export function createClient(): SupabaseClient<Database> {
  if (!client) {
    const { url, anonKey } = getSupabaseEnvironment();
    client = createBrowserClient<Database>(url, anonKey);
  }
  return client;
}
