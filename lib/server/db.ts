import "server-only";
import { createClient } from "@supabase/supabase-js";

// Server-only Supabase client with the service role. Never imported by client code.
let client: ReturnType<typeof createClient> | null = null;
export function db() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Exodiuspay is not configured: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing.");
  return (client ??= createClient(url, key, { auth: { persistSession: false } }));
}
export const normEmail = (e: string) => e.trim().toLowerCase();
export const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
