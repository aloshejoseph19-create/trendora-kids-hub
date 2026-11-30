import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { Database } from "./types";

export function getServerSupabaseConfig() {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: getServerSupabaseConfig cannot be executed in the browser.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

  return {
    url,
    anonKey,
    serviceRoleKey,
    isConfigured: Boolean(
      url &&
      anonKey &&
      !url.includes("your-project-id") &&
      !url.includes("placeholder") &&
      !anonKey.includes("your-anon-key") &&
      !anonKey.includes("placeholder")
    ),
    hasServiceRole: Boolean(
      serviceRoleKey &&
      !serviceRoleKey.includes("your-service-role-key") &&
      !serviceRoleKey.includes("placeholder")
    ),
  };
}

/**
 * Creates a Supabase client for Server Components, Server Actions, and Route Handlers.
 * Automatically manages session cookies via next/headers.
 */
export function createServerSupabaseClient() {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: createServerSupabaseClient cannot be executed in the browser.");
  }

  const cookieStore = cookies();
  const config = getServerSupabaseConfig();

  if (!config.isConfigured) {
    return createServerClient<Database>(
      "https://placeholder-project.supabase.co",
      "placeholder-anon-key",
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll() {},
        },
      }
    );
  }

  return createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Can be safely ignored if called from a Server Component
        }
      },
    },
  });
}

export interface VerifiedAdminProfile {
  id: string;
  email: string;
  fullName: string;
  role: "owner" | "admin" | "editor";
}

/**
 * Server-side verified preview session check (strictly disabled in production).
 */
export function hasVerifiedDevPreviewSession(): boolean {
  if (typeof window !== "undefined" || process.env.NODE_ENV === "production") {
    return false;
  }
  const cookieStore = cookies();
  return (
    cookieStore.get("trendora_admin_preview_session")?.value ===
    "trendora_preview_dev_verified_v1"
  );
}

/**
 * Server-side verified admin check.
 * 1. Verifies the user JWT cryptographically with Supabase Auth.
 * 2. Queries public.admin_profiles to confirm authorization.
 * 3. Enforces valid role: 'owner', 'admin', or 'editor'.
 * NEVER trusts client-side storage or unverified cookies.
 */
export async function getServerAdminUser(): Promise<VerifiedAdminProfile | null> {
  const config = getServerSupabaseConfig();
  if (!config.isConfigured) return null;

  try {
    const supabase = createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    // Query admin_profiles to verify genuine database role
    const { data: profile, error: profileError } = await supabase
      .from("admin_profiles")
      .select("id, email, full_name, role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return null;
    }

    if (!["owner", "admin", "editor"].includes(profile.role)) {
      return null;
    }

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role as "owner" | "admin" | "editor",
    };
  } catch (err) {
    console.error("Error in getServerAdminUser:", err);
    return null;
  }
}

/**
 * Shared verified image uploader for admin Server Actions ('product-images' and 'banners' buckets).
 */
export async function validateAndUploadAdminImage(
  formData: FormData,
  bucket: "product-images" | "banners",
  folder: string
): Promise<{
  success: boolean;
  data?: { url: string };
  error?: string;
  source?: "supabase" | "local_preview";
}> {
  const config = getServerSupabaseConfig();

  if (config.isConfigured) {
    const adminUser = await getServerAdminUser();
    if (!adminUser) {
      return { success: false, error: "Unauthorized: Admin session required to upload media." };
    }
  } else {
    if (process.env.NODE_ENV === "production") {
      return {
        success: false,
        error: "Unauthorized: Admin backend requires configured Supabase credentials.",
      };
    }
    if (!hasVerifiedDevPreviewSession()) {
      return { success: false, error: "Unauthorized: Admin session required to upload media." };
    }
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return { success: false, error: "No image file provided." };
  }

  if (file.size <= 0) {
    return { success: false, error: "Uploaded image file is empty." };
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    return {
      success: false,
      error: `Invalid file format (${file.type || "unknown"}). Allowed: JPG, PNG, WEBP, AVIF, GIF.`,
    };
  }

  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return { success: false, error: "File exceeds 5MB limit. Please upload a smaller image." };
  }

  const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");

  if (config.isConfigured) {
    try {
      const supabase = createServerSupabaseClient();
      const filePath = `${folder}/${Date.now()}-${sanitizedName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, buffer, {
          contentType: file.type,
          upsert: false,
        });

      if (error) {
        return { success: false, error: `Supabase Storage upload failed: ${error.message}` };
      }

      const { data: publicData } = supabase.storage
        .from(bucket)
        .getPublicUrl(data.path);

      return {
        success: true,
        data: { url: publicData.publicUrl },
        source: "supabase",
      };
    } catch (err: any) {
      return { success: false, error: err.message || "Media upload failed." };
    }
  }

  const localUrl = bucket === "banners" ? `/hero/${sanitizedName}` : `/products/${sanitizedName}`;
  return {
    success: true,
    data: { url: localUrl },
    source: "local_preview",
  };
}
