"use server";

import { createClient } from "@supabase/supabase-js";
import {
  createServerSupabaseClient,
  getServerAdminUser,
  getServerSupabaseConfig,
  hasVerifiedDevPreviewSession,
} from "@/lib/supabase/server";
import { Database } from "@/lib/supabase/types";
import { cookies } from "next/headers";

export interface AdminAuthResult {
  success: boolean;
  error?: string;
  user?: {
    id: string;
    email: string;
    name: string;
    role: "owner" | "admin" | "editor";
  };
}

/**
 * Server Action: Authenticates admin user securely using HTTP-only cookies
 * and verifies genuine role from public.admin_profiles in the database.
 */
export async function loginAdminAction(email: string, pass: string): Promise<AdminAuthResult> {
  const trimmedEmail = email?.trim().toLowerCase();
  const password = pass ?? "";

  if (!trimmedEmail || !password) {
    return { success: false, error: "Please provide both email and password." };
  }

  const config = getServerSupabaseConfig();

  // 1. LIVE SUPABASE AUTHENTICATION
  if (config.isConfigured) {
    // Verify credentials and admin_profiles BEFORE persisting session cookies
    // so non-admin customer tokens are never written to browser cookies.
    const ephemeralClient = createClient<Database>(config.url, config.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data: authData, error: authError } = await ephemeralClient.auth.signInWithPassword({
      email: trimmedEmail,
      password: password,
    });

    if (authError || !authData.user || !authData.session) {
      return { success: false, error: authError?.message || "Invalid email or password." };
    }

    const authedCheckClient = createClient<Database>(config.url, config.anonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${authData.session.access_token}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    // Verify role in public.admin_profiles under authenticated RLS
    const { data: profile, error: profileError } = await authedCheckClient
      .from("admin_profiles")
      .select("id, email, full_name, role")
      .eq("id", authData.user.id)
      .single();

    if (profileError || !profile) {
      await ephemeralClient.auth.signOut().catch(() => {});
      return {
        success: false,
        error: "Access Denied: Your account does not have admin permissions.",
      };
    }

    const allowedRoles = ["owner", "admin", "editor"];
    if (!allowedRoles.includes(profile.role)) {
      await ephemeralClient.auth.signOut().catch(() => {});
      return {
        success: false,
        error: "Access Denied: Insufficient privilege level.",
      };
    }

    // Only persist session cookies after admin_profiles authorization succeeds
    const supabase = createServerSupabaseClient();
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: authData.session.access_token,
      refresh_token: authData.session.refresh_token,
    });

    if (sessionError) {
      return { success: false, error: "Failed to establish secure admin session." };
    }

    // Update last_login timestamp
    await supabase
      .from("admin_profiles")
      .update({ last_login: new Date().toISOString() })
      .eq("id", profile.id);

    return {
      success: true,
      user: {
        id: profile.id,
        email: profile.email,
        name: profile.full_name,
        role: profile.role as "owner" | "admin" | "editor",
      },
    };
  }

  // 2. FAIL CLOSED IN PRODUCTION IF SUPABASE IS NOT CONFIGURED
  if (process.env.NODE_ENV === "production") {
    return {
      success: false,
      error: "Admin authentication requires configured Supabase credentials.",
    };
  }

  // 3. LOCAL DEVELOPMENT PREVIEW MODE ONLY (non-production)
  const allowedPreviewEmails = ["admin@trendora.com", "owner@trendorakidshub.com"];
  if (allowedPreviewEmails.includes(trimmedEmail) && password === "Trendora2026!") {
    const cookieStore = cookies();
    cookieStore.set("trendora_admin_preview_session", "trendora_preview_dev_verified_v1", {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return {
      success: true,
      user: {
        id: "usr-preview-owner",
        email: trimmedEmail,
        name: "Trendora Admin",
        role: "owner",
      },
    };
  }

  return {
    success: false,
    error: "Invalid preview admin credentials.",
  };
}

/**
 * Server Action: Securely signs out admin and destroys session cookies
 */
export async function logoutAdminAction() {
  const config = getServerSupabaseConfig();

  if (config.isConfigured) {
    const supabase = createServerSupabaseClient();
    await supabase.auth.signOut();
  }

  const cookieStore = cookies();
  cookieStore.delete("trendora_admin_preview_session");
  cookieStore.getAll().forEach((c) => {
    if (c.name.startsWith("sb-") && c.name.includes("-auth-token")) {
      cookieStore.delete(c.name);
    }
  });

  return { success: true };
}

/**
 * Server Action: Validates session on the server and returns verified profile
 */
export async function getAdminSessionAction(): Promise<AdminAuthResult> {
  const config = getServerSupabaseConfig();

  if (config.isConfigured) {
    const adminUser = await getServerAdminUser();
    if (!adminUser) {
      return { success: false };
    }

    return {
      success: true,
      user: {
        id: adminUser.id,
        email: adminUser.email,
        name: adminUser.fullName,
        role: adminUser.role,
      },
    };
  }

  // Strictly disallow offline preview sessions in production
  if (process.env.NODE_ENV === "production") {
    return { success: false };
  }

  if (hasVerifiedDevPreviewSession()) {
    return {
      success: true,
      user: {
        id: "usr-preview-owner",
        email: "admin@trendora.com",
        name: "Trendora Admin",
        role: "owner",
      },
    };
  }

  return { success: false };
}
