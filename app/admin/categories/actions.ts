"use server";

import { revalidatePath } from "next/cache";
import {
  createServerSupabaseClient,
  getServerAdminUser,
  getServerSupabaseConfig,
  hasVerifiedDevPreviewSession,
} from "../../../lib/supabase/server";
import { AdminCategory, INITIAL_CATEGORIES } from "../../../lib/services/adminData";
import { ALLOWED_PRODUCT_CATEGORIES } from "../../../types";

// Server memory storage for local preview mode
let previewCategories: AdminCategory[] = [...INITIAL_CATEGORIES];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isSafeOptionalUrl(url?: string): boolean {
  if (!url || !url.trim()) return true;
  return /^(\/|https?:\/\/)/i.test(url.trim());
}

function getPreviewUnauthorizedError(): string | null {
  if (process.env.NODE_ENV === "production") {
    return "Unauthorized: Admin backend requires configured Supabase credentials.";
  }
  if (!hasVerifiedDevPreviewSession()) {
    return "Unauthorized: Admin session required.";
  }
  return null;
}

export interface SaveCategoryInput {
  id?: string;
  name?: string;
  slug?: string;
  description?: string;
  imageUrl?: string;
  accentColor?: "emerald" | "amber" | "rose" | "sky" | "indigo";
  displayOrder?: number;
  isActive?: boolean;
}

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  source?: "supabase" | "local_preview";
}

/**
 * Server Action: Fetches all categories with active product count.
 */
export async function getAdminCategoriesAction(): Promise<ActionResult<AdminCategory[]>> {
  const config = getServerSupabaseConfig();

  if (config.isConfigured) {
    const adminUser = await getServerAdminUser();
    if (!adminUser) {
      return { success: false, error: "Unauthorized. Admin session required." };
    }

    try {
      const supabase = createServerSupabaseClient();
      const { data, error } = await supabase
        .from("categories")
        .select(`
          id,
          name,
          slug,
          description,
          image_url,
          accent_color,
          display_order,
          is_active
        `)
        .order("display_order", { ascending: true });

      if (error) {
        return { success: false, error: error.message };
      }

      // Query product counts per category
      const { data: products } = await supabase
        .from("products")
        .select("category_id");

      const countMap = new Map<string, number>();
      products?.forEach((p) => {
        if (p.category_id) {
          countMap.set(p.category_id, (countMap.get(p.category_id) || 0) + 1);
        }
      });

      const mapped: AdminCategory[] = (data || []).map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description || "",
        imageUrl: row.image_url || "/products/sunbeam-tiered-dress.jpg",
        accentColor: (row.accent_color as any) || "emerald",
        displayOrder: row.display_order ?? 0,
        productCount: countMap.get(row.id) || 0,
        isActive: Boolean(row.is_active),
      }));

      return { success: true, data: mapped, source: "supabase" };
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to load categories." };
    }
  }

  const previewAuthError = getPreviewUnauthorizedError();
  if (previewAuthError) {
    return { success: false, error: previewAuthError };
  }

  return { success: true, data: [...previewCategories], source: "local_preview" };
}

/**
 * Server Action: Validates and creates or updates a product category.
 * Requires authenticated admin session.
 */
export async function saveCategoryAction(input: SaveCategoryInput): Promise<ActionResult<AdminCategory>> {
  if (!input.id && (!input.name || input.name.trim().length < 2)) {
    return { success: false, error: "Validation Error: Category name must be at least 2 characters." };
  }

  if (!isSafeOptionalUrl(input.imageUrl)) {
    return {
      success: false,
      error: "Security Error: Category image URL must use https://, http://, or a relative / path.",
    };
  }

  const trimmedName = input.name?.trim();
  if (trimmedName) {
    if (trimmedName.toLowerCase() === "all") {
      return {
        success: false,
        error: "Validation Error: \"All\" is reserved for storefront filtering only and cannot be saved as a database category.",
      };
    }
    if (!ALLOWED_PRODUCT_CATEGORIES.includes(trimmedName as any)) {
      return {
        success: false,
        error: `Validation Error: Category must be one of: ${ALLOWED_PRODUCT_CATEGORIES.join(", ")}.`,
      };
    }
  }

  const slug =
    input.slug?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "") ||
    (trimmedName ? trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "") : undefined);

  if (slug === "all") {
    return {
      success: false,
      error: "Validation Error: Slug \"all\" is reserved for storefront filtering.",
    };
  }

  if (!input.id && (!slug || slug.length < 2)) {
    return { success: false, error: "Validation Error: Category slug must contain at least 2 alphanumeric characters." };
  }
  if (input.slug !== undefined && (!slug || slug.length < 2)) {
    return { success: false, error: "Validation Error: Category slug must contain at least 2 alphanumeric characters." };
  }

  const normalizedDisplayOrder =
    input.displayOrder !== undefined && Number.isFinite(Number(input.displayOrder))
      ? Math.max(0, Math.trunc(Number(input.displayOrder)))
      : undefined;

  const config = getServerSupabaseConfig();

  if (config.isConfigured) {
    const adminUser = await getServerAdminUser();
    if (!adminUser) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    if (input.id && !UUID_REGEX.test(input.id)) {
      return { success: false, error: "Validation Error: Invalid category identifier." };
    }

    try {
      const supabase = createServerSupabaseClient();

      if (input.id) {
        // Update
        const updatePayload: any = {};
        if (trimmedName) updatePayload.name = trimmedName;
        if (slug) updatePayload.slug = slug;
        if (input.description !== undefined) updatePayload.description = input.description?.trim() || null;
        if (input.imageUrl !== undefined) updatePayload.image_url = input.imageUrl?.trim() || null;
        if (input.accentColor !== undefined) updatePayload.accent_color = input.accentColor;
        if (normalizedDisplayOrder !== undefined) updatePayload.display_order = normalizedDisplayOrder;
        if (input.isActive !== undefined) updatePayload.is_active = input.isActive;

        const { data, error } = await supabase
          .from("categories")
          .update(updatePayload)
          .eq("id", input.id)
          .select()
          .single();

        if (error || !data) {
          if (error?.code === "23505") {
            return { success: false, error: "A category with this name or URL slug already exists." };
          }
          return { success: false, error: error?.message || "Failed to update category." };
        }

        const { count: assignedCount } = await supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .eq("category_id", data.id);

        const updated: AdminCategory = {
          id: data.id,
          name: data.name,
          slug: data.slug,
          description: data.description || "",
          imageUrl: data.image_url || "",
          accentColor: (data.accent_color as any) || "emerald",
          displayOrder: data.display_order ?? 0,
          productCount: assignedCount ?? 0,
          isActive: Boolean(data.is_active),
        };

        revalidatePath("/");
        revalidatePath("/admin/categories");
        revalidatePath("/admin/products");
        return { success: true, data: updated, source: "supabase" };
      } else {
        // Insert
        const { data, error } = await supabase
          .from("categories")
          .insert({
            name: trimmedName!,
            slug: slug!,
            description: input.description?.trim() || null,
            image_url: input.imageUrl?.trim() || null,
            accent_color: input.accentColor || "emerald",
            display_order: normalizedDisplayOrder ?? 0,
            is_active: input.isActive ?? true,
          })
          .select()
          .single();

        if (error || !data) {
          if (error?.code === "23505") {
            return { success: false, error: "A category with this name or URL slug already exists." };
          }
          return { success: false, error: error?.message || "Failed to create category." };
        }

        const created: AdminCategory = {
          id: data.id,
          name: data.name,
          slug: data.slug,
          description: data.description || "",
          imageUrl: data.image_url || "",
          accentColor: (data.accent_color as any) || "emerald",
          displayOrder: data.display_order ?? 0,
          productCount: 0,
          isActive: Boolean(data.is_active),
        };

        revalidatePath("/");
        revalidatePath("/admin/categories");
        revalidatePath("/admin/products");
        return { success: true, data: created, source: "supabase" };
      }
    } catch (err: any) {
      return { success: false, error: err.message || "Database category operation failed." };
    }
  }

  // Preview mode
  const previewAuthError = getPreviewUnauthorizedError();
  if (previewAuthError) {
    return { success: false, error: previewAuthError };
  }

  if (input.id) {
    const idx = previewCategories.findIndex((c) => c.id === input.id);
    if (idx === -1) return { success: false, error: "Category not found." };

    const updated: AdminCategory = {
      ...previewCategories[idx],
      name: trimmedName || previewCategories[idx].name,
      slug: slug || previewCategories[idx].slug,
      description: input.description || previewCategories[idx].description,
      imageUrl: input.imageUrl || previewCategories[idx].imageUrl,
      accentColor: input.accentColor || previewCategories[idx].accentColor,
      displayOrder: input.displayOrder ?? previewCategories[idx].displayOrder,
      isActive: input.isActive ?? previewCategories[idx].isActive,
    };
    previewCategories[idx] = updated;
    return { success: true, data: updated, source: "local_preview" };
  } else {
    const created: AdminCategory = {
      id: `cat-${Date.now().toString().slice(-4)}`,
      name: trimmedName!,
      slug: slug!,
      description: input.description || "",
      imageUrl: input.imageUrl || "/products/sunbeam-tiered-dress.jpg",
      accentColor: input.accentColor || "emerald",
      displayOrder: input.displayOrder ?? previewCategories.length + 1,
      productCount: 0,
      isActive: input.isActive ?? true,
    };
    previewCategories = [...previewCategories, created];
    return { success: true, data: created, source: "local_preview" };
  }
}

/**
 * Server Action: Deletes a category. Prevents deletion if products are currently assigned.
 */
export async function deleteCategoryAction(categoryId: string): Promise<ActionResult<boolean>> {
  const config = getServerSupabaseConfig();

  if (config.isConfigured) {
    const adminUser = await getServerAdminUser();
    if (!adminUser) {
      return { success: false, error: "Unauthorized: Admin session required." };
    }

    if (!UUID_REGEX.test(categoryId)) {
      return { success: false, error: "Validation Error: Invalid category identifier." };
    }

    try {
      const supabase = createServerSupabaseClient();

      // Check if products are assigned
      const { data: linkedProducts } = await supabase
        .from("products")
        .select("id")
        .eq("category_id", categoryId);

      if (linkedProducts && linkedProducts.length > 0) {
        return {
          success: false,
          error: `Cannot delete category: ${linkedProducts.length} product(s) are currently assigned to it. Please reassign them first.`,
        };
      }

      const { error } = await supabase.from("categories").delete().eq("id", categoryId);
      if (error) {
        return { success: false, error: error.message };
      }

      revalidatePath("/");
      revalidatePath("/admin/categories");
      revalidatePath("/admin/products");
      return { success: true, data: true, source: "supabase" };
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to delete category." };
    }
  }

  const previewAuthError = getPreviewUnauthorizedError();
  if (previewAuthError) {
    return { success: false, error: previewAuthError };
  }

  const cat = previewCategories.find((c) => c.id === categoryId);
  if (cat && cat.productCount > 0) {
    return {
      success: false,
      error: `Cannot delete category "${cat.name}": ${cat.productCount} products assigned.`,
    };
  }

  previewCategories = previewCategories.filter((c) => c.id !== categoryId);
  return { success: true, data: true, source: "local_preview" };
}
