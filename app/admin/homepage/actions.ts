"use server";

import { revalidatePath } from "next/cache";
import { validateAndUploadAdminImage } from "@/lib/supabase/server";

/**
 * Server Action: Uploads a homepage hero banner image to Supabase Storage bucket 'banners'.
 * Enforces verified admin session, MIME type allowlist, and 5MB size limit.
 */
export async function uploadBannerImageAction(formData: FormData) {
  const result = await validateAndUploadAdminImage(formData, "banners", "banners");
  if (result.success) {
    revalidatePath("/");
  }
  return result;
}
