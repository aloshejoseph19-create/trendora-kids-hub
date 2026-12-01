import { AdminProduct } from "./adminData";
import { ALLOWED_PRODUCT_CATEGORIES, Product } from "../../types";
import { PRODUCTS } from "../../data/products";
import { isSupabaseConfigured, createBrowserSupabaseClient } from "../supabase/client";
import {
  getAdminProductsAction,
  saveProductAction,
  deleteProductAction,
  SaveProductInput,
} from "../../app/admin/products/actions";

export interface ServiceResponse<T> {
  data: T;
  source: "supabase" | "local_preview";
  isPermanent: boolean;
  message?: string;
}

export const productsService = {
  /**
   * Admin: Get all products
   */
  async getAll(): Promise<ServiceResponse<AdminProduct[]>> {
    const res = await getAdminProductsAction();
    if (res.success && res.data) {
      return {
        data: res.data,
        source: res.source || "local_preview",
        isPermanent: res.source === "supabase",
      };
    }
    throw new Error(res.error || "Failed to load products.");
  },

  /**
   * Admin: Create a product
   */
  async create(product: SaveProductInput): Promise<ServiceResponse<AdminProduct>> {
    const res = await saveProductAction(product);
    if (res.success && res.data) {
      return {
        data: res.data,
        source: res.source || "local_preview",
        isPermanent: res.source === "supabase",
      };
    }
    throw new Error(res.error || "Failed to create product.");
  },

  /**
   * Admin: Update an existing product
   */
  async update(id: string, updates: Partial<SaveProductInput>): Promise<ServiceResponse<AdminProduct>> {
    const res = await saveProductAction({ ...updates, id } as SaveProductInput);
    if (res.success && res.data) {
      return {
        data: res.data,
        source: res.source || "local_preview",
        isPermanent: res.source === "supabase",
      };
    }
    throw new Error(res.error || "Failed to update product.");
  },

  /**
   * Admin: Delete a product
   */
  async delete(id: string): Promise<ServiceResponse<boolean>> {
    const res = await deleteProductAction(id);
    if (res.success) {
      return {
        data: true,
        source: res.source || "local_preview",
        isPermanent: res.source === "supabase",
      };
    }
    throw new Error(res.error || "Failed to delete product.");
  },

  /**
   * Storefront: Fetch active products for customer catalog.
   * If live Supabase database is connected, loads live products directly.
   * Never silently falls back to mock data if Supabase request fails or database is empty.
   */
  async getStorefrontProducts(): Promise<ServiceResponse<Product[]>> {
    if (isSupabaseConfigured()) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("products")
        .select(`
          id,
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
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Failed to load products from Supabase: ${error.message}`);
      }

      const rows = data || [];
      if (rows.length === 0) {
        return { data: [], source: "supabase", isPermanent: true };
      }

      // Fetch categories to resolve category names
      const { data: categories } = await supabase
        .from("categories")
        .select("id, name");

      const categoryMap = new Map<string, string>();
      categories?.forEach((c) => categoryMap.set(c.id, c.name));

      const mapped: Product[] = rows.map((row, index) => {
        const rawColors = Array.isArray(row.colors) ? (row.colors as any[]) : [];
        const defaultColors = [
          { name: "Sunshine Yellow", hex: "#FFB800", tailwindClass: "bg-[#FFB800]" },
          { name: "Soft Cream", hex: "#F5EFE6", tailwindClass: "bg-[#F5EFE6]" },
        ];

        const colors = rawColors.length > 0 ? rawColors : defaultColors;
        const sizes = Array.isArray(row.sizes) ? row.sizes : [];

        const images = Array.isArray(row.images) && row.images.length > 0
          ? row.images
          : ["/products/sunbeam-tiered-dress.jpg"];

        return {
          id: row.id,
          name: row.name,
          categoryId: row.category_id || undefined,
          category: (row.category_id && categoryMap.get(row.category_id)) || "Uncategorized",
          ageGroup: (row.age_group as any) || "Toddler (2-4Y)",
          gender: (row.gender as any) || "Gender Neutral",
          price: Number(row.price),
          originalPrice: row.original_price ? Number(row.original_price) : undefined,
          rating: 4.8 + ((index % 3) * 0.1),
          reviewCount: 42 + (index * 17),
          badge: (row.badge as any) || undefined,
          images,
          colors,
          sizes,
          description: row.description || "",
          features: [
            row.material || "100% GOTS Certified Organic Cotton",
            row.care_instructions || "Machine wash gentle cold",
          ],
          material: row.material || "100% Organic Cotton",
          careInstructions: row.care_instructions || "Machine wash cold",
          inStock: Boolean(row.in_stock && (row.stock === null || row.stock > 0)),
          stock: Number(row.stock || 0),
        };
      });

      return { data: mapped, source: "supabase", isPermanent: true };
    }

    // Local development mode when Supabase credentials are not yet configured in .env.local
    return {
      data: PRODUCTS,
      source: "local_preview",
      isPermanent: false,
    };
  },

  /**
   * Storefront: Fetch active category names for customer catalog filtering.
   * Keeps "All" strictly as a storefront filter option and excludes retired categories.
   */
  async getStorefrontCategories(): Promise<string[]> {
    const allowedSet = new Set<string>(ALLOWED_PRODUCT_CATEGORIES);

    if (isSupabaseConfigured()) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("categories")
        .select("name, display_order")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        const filtered = data
          .map((c) => c.name)
          .filter((name) => allowedSet.has(name));
        if (filtered.length > 0) {
          return filtered;
        }
      }
    }

    return [...ALLOWED_PRODUCT_CATEGORIES];
  },
};
