import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let clienteSingleton: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (typeof window === "undefined") return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  if (!clienteSingleton) {
    clienteSingleton = createClient(url, anonKey);
  }

  return clienteSingleton;
}