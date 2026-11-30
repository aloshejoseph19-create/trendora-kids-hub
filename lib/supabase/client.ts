import { createBrowserClient } from "@supabase/ssr";
import { Database } from "./types";

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

export function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  return {
    url,
    anonKey,
    isConfigured: Boolean(
      url &&
      anonKey &&
      !url.includes("your-project-id") &&
      !url.includes("placeholder") &&
      !anonKey.includes("your-anon-key") &&
      !anonKey.includes("placeholder")
    ),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().isConfigured;
}

// Singleton browser client instance
let browserClient: ReturnType<typeof createBrowserClient<Database>> | null = null;

/**
 * Creates or retrieves the singleton Supabase browser client with HTTP-only cookie support
 */
export function createBrowserSupabaseClient() {
  if (browserClient) return browserClient;

  const config = getSupabaseConfig();
  if (!config.isConfigured) {
    // Return placeholder client for unconfigured development
    return createBrowserClient<Database>(
      "https://placeholder-project.supabase.co",
      "placeholder-anon-key"
    );
  }

  browserClient = createBrowserClient<Database>(config.url, config.anonKey);
  return browserClient;
}

/**
 * Universal safe API caller for Supabase PostgREST endpoints.
 * Automatically injects the user's active session JWT token into the Authorization header
 * so that Row-Level Security (RLS) can verify auth.uid() and public.is_admin().
 */
export async function supabaseRestFetch<T>(
  endpoint: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: any;
    headers?: Record<string, string>;
    requireAuth?: boolean;
  } = {}
): Promise<{ data: T | null; error: Error | null }> {
  const config = getSupabaseConfig();
  if (!config.isConfigured) {
    return {
      data: null,
      error: new Error("Supabase is not configured. Missing valid NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY."),
    };
  }

  const requireAuth = options.requireAuth ?? true;

  try {
    const supabase = createBrowserSupabaseClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (requireAuth && !session?.access_token) {
      return {
        data: null,
        error: new Error("Unauthorized: Active authenticated session is required."),
      };
    }

    const headers: Record<string, string> = {
      apikey: config.anonKey,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...options.headers,
    };

    const isNewApiKey =
      config.anonKey.startsWith("sb_publishable_") ||
      config.anonKey.startsWith("sb_secret_");

    // Only attach Authorization Bearer header with a real user JWT or legacy JWT anon key
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    } else if (!isNewApiKey) {
      headers.Authorization = `Bearer ${config.anonKey}`;
    }

    const url = `${config.url}/rest/v1/${endpoint.replace(/^\//, "")}`;
    const res = await fetch(url, {
      method: options.method || "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    if (!res.ok) {
      const errText = await res.text();
      let errMessage = errText || `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(errText);
        errMessage = parsed.message || parsed.hint || parsed.details || errMessage;
      } catch {
        // Keep raw response text if not JSON
      }
      return { data: null, error: new Error(`Supabase API error (${res.status}): ${errMessage}`) };
    }

    const text = await res.text();
    const data = text ? (JSON.parse(text) as T) : (null as unknown as T);
    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err };
  }
}
