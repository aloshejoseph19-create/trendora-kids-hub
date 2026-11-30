/**
 * Trendora Kids Hub - Supabase Admin (Service Role) Client
 *
 * STRICT SECURITY CONSTRAINTS:
 * 1. This client must ONLY be used on the server (Server Actions, Route Handlers, Background Jobs).
 * 2. It bypasses Row Level Security (RLS) using SUPABASE_SERVICE_ROLE_KEY.
 * 3. NEVER import or call this file from any Client Component ('use client').
 * 4. NEVER return the service-role key or client instance to the browser.
 */

import { createClient } from "@supabase/supabase-js";
import { Database } from "./types";
import { getServerSupabaseConfig } from "./server";

export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: createAdminClient cannot be executed in the browser.");
  }

  const config = getServerSupabaseConfig();
  if (!config.url || !config.serviceRoleKey) {
    throw new Error(
      "Missing Supabase server credentials. SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL are required."
    );
  }

  return createClient<Database>(config.url, config.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
