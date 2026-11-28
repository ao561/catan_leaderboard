import "server-only";
import { createClient } from "@supabase/supabase-js";

/** Cookie-free client for public reads (e.g. link-preview images fetched by chat apps). */
export function createPublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
