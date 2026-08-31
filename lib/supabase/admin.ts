import { createClient } from "@supabase/supabase-js";

/** Server-only client using the secret key. Bypasses RLS — never expose to the browser. */
export function getSupabaseAdmin() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}
