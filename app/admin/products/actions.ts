"use server";

import { revalidatePath } from "next/cache";
import {
  createServerSupabaseClient,
  getServerAdminUser,
  getServerSupabaseConfig,
  hasVerifiedDevPreviewSession,
  validateAndUploadAdminImage,
} from "../../../lib/supabase/server";
import { Database } from "../../../lib/supabase/types";
import { ALLOWED_PRODUCT_CATEGORIES } from "../../../types";
import { AdminProduct, INITIAL_PRODUCTS } from "../../../lib/services/adminData";

// Server-side memory storage for local preview mode when Supabase is not configured
let previewProducts: AdminProduct[] = [...INITIAL_PRODUCTS];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("data:image/")) return false;
  return /^(\/|https?:\/\/)/i.test(trimmed);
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

export interface SaveProductInput {
  id?: string;
  name: string;
  sku: string;
  categoryId?: string;
  categoryName?: string;
  price: number;
  originalPrice?: number;
  stock: number;
  inStock: boolean;
  badge?: string;
  images: string[];
  ageGroup: string;
  gender: string;
  description: string;
  material: string;
  careInstructions: string;
  features?: string[];
  colors?: any[];
  sizes?: string[];
}

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  source?: "supabase" | "local_preview";
}

/**
 * Server Action: Fetches all products for the admin dashboard.
 * Requires authenticated admin session.
 */
export async function getAdminProductsAction(): Promise<ActionResult<AdminProduct[]>> {
  const config = getServerSupabaseConfig();

  if (config.isConfigured) {
    const adminUser = await getServerAdminUser();
    if (!adminUser) {
      return { success: false, error: "Unauthorized. Admin session required." };
    }

    try {
      const supabase = createServerSupabaseClient();
      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
          created_at,
          updated_at,
          name,
          sku,
          category_id,
          description,
          price,
          original_price,
          stock,
          in_stock,
          badge,
          images,
          colors,
          sizes,
          age_group,
          gender,
          material,
          care_instructions,
          is_active
        `)
        .order("created_at", { ascending: false });

      if (error) {
        return { success: false, error: error.message };
      }

      // Fetch categories to map category names
      const { data: categories } = await supabase
        .from("categories")
        .select("id, name");

      const categoryMap = new Map<string, string>();
      categories?.forEach((c) => categoryMap.set(c.id, c.name));

      const mapped: AdminProduct[] = (data || []).map((row) => ({
        id: row.id,
        name: row.name,
        sku: row.sku,
        categoryId: row.category_id || undefined,
        category: (row.category_id && categoryMap.get(row.category_id)) || "Uncategorized",
        price: Number(row.price),
        originalPrice: row.original_price ? Number(row.original_price) : undefined,
        stock: Number(row.stock || 0),
        inStock: Boolean(row.in_stock),
        badge: (row.badge as any) || undefined,
        images: Array.isArray(row.images) ? row.images : [],
        ageGroup: row.age_group || "Toddler (2-4Y)",
        gender: row.gender || "Gender Neutral",
        description: row.description || "",
        material: row.material || "",
        careInstructions: row.care_instructions || "",
        features: ["100% Organic Fabric", "Machine Washable"],
        colors: Array.isArray(row.colors) ? (row.colors as any[]) : [],
        sizes: Array.isArray(row.sizes) ? row.sizes : [],
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      return { success: true, data: mapped, source: "supabase" };
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to query products from Supabase." };
    }
  }

  // Local preview fallback (blocked in production and requires verified preview session)
  const previewAuthError = getPreviewUnauthorizedError();
  if (previewAuthError) {
    return { success: false, error: previewAuthError };
  }

  return { success: true, data: [...previewProducts], source: "local_preview" };
}

/**
 * Server Action: Validates and creates or updates a product.
 * Strictly verifies admin role and enforces price, stock, and image URL integrity.
 */
export async function saveProductAction(input: SaveProductInput): Promise<ActionResult<AdminProduct>> {
  const config = getServerSupabaseConfig();

  // 1. Rigorous Server-Side Input Validation
  const trimmedName = input.name?.trim();
  if (!trimmedName || trimmedName.length < 2) {
    return { success: false, error: "Validation Error: Product title must be at least 2 characters." };
  }

  const priceNum = Number(input.price);
  if (!Number.isFinite(priceNum) || priceNum <= 0) {
    return { success: false, error: "Validation Error: Selling price must be greater than ₹0." };
  }

  let originalPriceNum: number | null = null;
  if (
    input.originalPrice !== undefined &&
    input.originalPrice !== null &&
    String(input.originalPrice).trim() !== ""
  ) {
    originalPriceNum = Number(input.originalPrice);
    if (!Number.isFinite(originalPriceNum) || originalPriceNum < priceNum) {
      return {
        success: false,
        error: "Validation Error: Original price must be greater than or equal to current price.",
      };
    }
  }

  const stockNum = Number(input.stock ?? 0);
  if (!Number.isInteger(stockNum) || stockNum < 0) {
    return { success: false, error: "Validation Error: Stock must be a non-negative whole number." };
  }

  // Stock consistency rule: if stock is 0, product cannot be inStock
  const effectiveInStock = stockNum > 0 && Boolean(input.inStock);

  // Validate images: ensure array of safe URLs, explicitly forbid base64 & unsafe schemes
  if (!Array.isArray(input.images) || input.images.length === 0) {
    return { success: false, error: "Validation Error: At least one product image URL is required." };
  }

  for (const img of input.images) {
    if (typeof img !== "string" || img.startsWith("data:image/")) {
      return {
        success: false,
        error: "Security Error: Base64 image data is prohibited. Upload image to Supabase Storage first.",
      };
    }
    if (!isSafeImageUrl(img)) {
      return {
        success: false,
        error: "Security Error: Product image URLs must use https://, http://, or a relative / path.",
      };
    }
  }

  const sku = input.sku?.trim() || `TK-${Math.floor(100 + Math.random() * 900)}`;

  // 2. LIVE SUPABASE DATABASE WRITE
  if (config.isConfigured) {
    const adminUser = await getServerAdminUser();
    if (!adminUser) {
      return { success: false, error: "Unauthorized: Only verified admins can create or edit products." };
    }

    if (input.id && !UUID_REGEX.test(input.id)) {
      return { success: false, error: "Validation Error: Invalid product identifier." };
    }

    if (input.categoryId && !UUID_REGEX.test(input.categoryId)) {
      return { success: false, error: "Validation Error: Invalid category selection." };
    }

    try {
      const supabase = createServerSupabaseClient();
      const now = new Date().toISOString();

      let resolvedCategoryId: string | null = input.categoryId || null;
      let resolvedCategoryName: string = input.categoryName || "";

      if (!resolvedCategoryId && input.categoryName) {
        const { data: matchedCat } = await supabase
          .from("categories")
          .select("id, name")
          .eq("name", input.categoryName)
          .limit(1)
          .maybeSingle();
        if (matchedCat) {
          resolvedCategoryId = matchedCat.id;
          resolvedCategoryName = matchedCat.name;
        }
      } else if (resolvedCategoryId) {
        const { data: matchedCat } = await supabase
          .from("categories")
          .select("id, name")
          .eq("id", resolvedCategoryId)
          .limit(1)
          .maybeSingle();
        if (!matchedCat) {
          return { success: false, error: "Validation Error: Selected category does not exist." };
        }
        resolvedCategoryName = matchedCat.name;
      }

      if (!resolvedCategoryId || !resolvedCategoryName) {
        return {
          success: false,
          error: `Validation Error: Please select a valid category (${ALLOWED_PRODUCT_CATEGORIES.join(", ")}).`,
        };
      }

      if (!ALLOWED_PRODUCT_CATEGORIES.includes(resolvedCategoryName as any)) {
        return {
          success: false,
          error: `Validation Error: Category "${resolvedCategoryName}" is not permitted. Allowed categories: ${ALLOWED_PRODUCT_CATEGORIES.join(", ")}.`,
        };
      }

      if (input.id) {
        // Update existing product (preserve colors/sizes if omitted from edit payload)
        const updatePayload: Database["public"]["Tables"]["products"]["Update"] = {
          name: trimmedName,
          sku,
          category_id: resolvedCategoryId,
          description: input.description?.trim() || "",
          price: priceNum,
          original_price: originalPriceNum,
          stock: stockNum,
          in_stock: effectiveInStock,
          badge: input.badge || null,
          images: input.images,
          age_group: input.ageGroup || "Toddler (2-4Y)",
          gender: input.gender || "Gender Neutral",
          material: input.material?.trim() || "100% Organic Cotton",
          care_instructions: input.careInstructions?.trim() || "Machine wash cold",
          updated_at: now,
        };
        if (input.colors !== undefined) {
          updatePayload.colors = input.colors;
        }
        if (input.sizes !== undefined) {
          updatePayload.sizes = input.sizes;
        }

        const { data, error } = await supabase
          .from("products")
          .update(updatePayload)
          .eq("id", input.id)
          .select()
          .single();

        if (error || !data) {
          if (error?.code === "23505") {
            return { success: false, error: `Validation Error: SKU "${sku}" is already used by another product.` };
          }
          return { success: false, error: error?.message || "Failed to update product." };
        }

        const updated: AdminProduct = {
          id: data.id,
          name: data.name,
          sku: data.sku,
          categoryId: data.category_id || undefined,
          category: resolvedCategoryName,
          price: Number(data.price),
          originalPrice: data.original_price ? Number(data.original_price) : undefined,
          stock: Number(data.stock),
          inStock: Boolean(data.in_stock),
          badge: data.badge || undefined,
          images: data.images || [],
          colors: Array.isArray(data.colors) ? (data.colors as any[]) : [],
          sizes: Array.isArray(data.sizes) ? data.sizes : [],
          ageGroup: data.age_group || "Toddler (2-4Y)",
          gender: data.gender || "Gender Neutral",
          description: data.description || "",
          material: data.material || "",
          careInstructions: data.care_instructions || "",
          features: input.features || [],
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };

        revalidatePath("/");
        revalidatePath("/admin/products");
        return { success: true, data: updated, source: "supabase" };
      } else {
        // Insert new product
        const { data, error } = await supabase
          .from("products")
          .insert({
            name: trimmedName,
            sku,
            category_id: resolvedCategoryId,
            description: input.description?.trim() || "",
            price: priceNum,
            original_price: originalPriceNum,
            stock: stockNum,
            in_stock: effectiveInStock,
            badge: input.badge || null,
            images: input.images,
            colors: input.colors || [],
            sizes: input.sizes ?? ["2T", "3T", "4T", "5-6Y"],
            age_group: input.ageGroup || "Toddler (2-4Y)",
            gender: input.gender || "Gender Neutral",
            material: input.material?.trim() || "100% Organic Cotton",
            care_instructions: input.careInstructions?.trim() || "Machine wash cold",
            is_active: true,
          })
          .select()
          .single();

        if (error || !data) {
          if (error?.code === "23505") {
            return { success: false, error: `Validation Error: SKU "${sku}" already exists.` };
          }
          return { success: false, error: error?.message || "Failed to insert product." };
        }

        const created: AdminProduct = {
          id: data.id,
          name: data.name,
          sku: data.sku,
          categoryId: data.category_id || undefined,
          category: resolvedCategoryName,
          price: Number(data.price),
          originalPrice: data.original_price ? Number(data.original_price) : undefined,
          stock: Number(data.stock),
          inStock: Boolean(data.in_stock),
          badge: data.badge || undefined,
          images: data.images || [],
          colors: Array.isArray(data.colors) ? (data.colors as any[]) : [],
          sizes: Array.isArray(data.sizes) ? data.sizes : [],
          ageGroup: data.age_group || "Toddler (2-4Y)",
          gender: data.gender || "Gender Neutral",
          description: data.description || "",
          material: data.material || "",
          careInstructions: data.care_instructions || "",
          features: input.features || [],
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };

        revalidatePath("/");
        revalidatePath("/admin/products");
        return { success: true, data: created, source: "supabase" };
      }
    } catch (err: any) {
      return { success: false, error: err.message || "Database operation failed." };
    }
  }

  // 3. LOCAL PREVIEW FALLBACK (blocked in production and requires verified preview session)
  const previewAuthError = getPreviewUnauthorizedError();
  if (previewAuthError) {
    return { success: false, error: previewAuthError };
  }

  const now = new Date().toISOString();
  if (input.id) {
    const idx = previewProducts.findIndex((p) => p.id === input.id);
    if (idx === -1) return { success: false, error: "Product not found." };

    const updated: AdminProduct = {
      ...previewProducts[idx],
      name: trimmedName,
      sku,
      categoryId: input.categoryId,
      category: input.categoryName || previewProducts[idx].category,
      price: priceNum,
      originalPrice: originalPriceNum || undefined,
      stock: stockNum,
      inStock: effectiveInStock,
      badge: input.badge,
      images: input.images,
      ageGroup: input.ageGroup,
      gender: input.gender,
      description: input.description,
      material: input.material,
      careInstructions: input.careInstructions,
      features: input.features || previewProducts[idx].features,
      updatedAt: now,
    };

    previewProducts[idx] = updated;
    return { success: true, data: updated, source: "local_preview" };
  } else {
    const newId = `prod-${Date.now().toString().slice(-6)}`;
    const created: AdminProduct = {
      id: newId,
      name: trimmedName,
      sku,
      categoryId: input.categoryId,
      category: input.categoryName || "Dresses & Outfits",
      price: priceNum,
      originalPrice: originalPriceNum || undefined,
      stock: stockNum,
      inStock: effectiveInStock,
      badge: input.badge,
      images: input.images,
      ageGroup: input.ageGroup,
      gender: input.gender,
      description: input.description,
      material: input.material,
      careInstructions: input.careInstructions,
      features: input.features || ["100% Organic Fabric"],
      createdAt: now,
      updatedAt: now,
    };

    previewProducts = [created, ...previewProducts];
    return { success: true, data: created, source: "local_preview" };
  }
}

/**
 * Server Action: Deletes a product. Requires authenticated admin.
 */
export async function deleteProductAction(productId: string): Promise<ActionResult<boolean>> {
  const config = getServerSupabaseConfig();

  if (config.isConfigured) {
    const adminUser = await getServerAdminUser();
    if (!adminUser) {
      return { success: false, error: "Unauthorized: Only verified admins can delete products." };
    }

    if (!UUID_REGEX.test(productId)) {
      return { success: false, error: "Validation Error: Invalid product identifier." };
    }

    try {
      const supabase = createServerSupabaseClient();
      const { error } = await supabase.from("products").delete().eq("id", productId);
      if (error) {
        if (error.code === "23503") {
          return {
            success: false,
            error: "Cannot delete product because it appears in existing customer orders. Pause stock availability instead.",
          };
        }
        return { success: false, error: error.message };
      }
      revalidatePath("/");
      revalidatePath("/admin/products");
      return { success: true, data: true, source: "supabase" };
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to delete product." };
    }
  }

  const previewAuthError = getPreviewUnauthorizedError();
  if (previewAuthError) {
    return { success: false, error: previewAuthError };
  }

  previewProducts = previewProducts.filter((p) => p.id !== productId);
  return { success: true, data: true, source: "local_preview" };
}

/**
 * Server Action: Uploads a product image directly to Supabase Storage bucket 'product-images'.
 * Enforces admin authorization, validates mime type & size, and returns public URL.
 * NEVER stores base64 strings in database rows.
 */
export async function uploadProductImageAction(formData: FormData): Promise<ActionResult<{ url: string }>> {
  return validateAndUploadAdminImage(formData, "product-images", "products");
}
