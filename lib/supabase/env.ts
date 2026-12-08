const FALLBACK_URL = "https://placeholder.supabase.co";
const FALLBACK_ANON_KEY = "placeholder-anon-key";

function isUsableUrl(value: string | undefined): value is string {
  if (!value || /^(dummy|placeholder|test)$/i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isUsableKey(value: string | undefined): value is string {
  return Boolean(value && value.trim() && !/^(dummy|placeholder|test)$/i.test(value.trim()));
}

export function hasSupabaseEnvironment(): boolean {
  return isUsableUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
    && isUsableKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function getSupabaseEnvironment() {
  return {
    anonKey: isUsableKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
      ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      : FALLBACK_ANON_KEY,
    url: isUsableUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)
      ? process.env.NEXT_PUBLIC_SUPABASE_URL
      : FALLBACK_URL,
  };
}
