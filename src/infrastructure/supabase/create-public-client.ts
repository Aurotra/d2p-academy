import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Anonymous client for public pages. Ignores the visitor session so admin RLS cannot reveal drafts. */
export function createSupabasePublicClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
