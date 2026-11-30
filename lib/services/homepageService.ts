import { AdminBanner, INITIAL_BANNERS } from "./adminData";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
  supabaseRestFetch,
} from "@/lib/supabase/client";
import { ServiceResponse } from "./productsService";

let memoryBanners: AdminBanner[] = [...INITIAL_BANNERS];

/**
 * Maps raw PostgreSQL snake_case homepage_banners record into camelCase AdminBanner interface.
 */
function mapBannerFromRow(row: any): AdminBanner {
  return {
    id: row.id,
    title: row.title || "",
    subtitle: row.subtitle || "",
    ctaText: row.cta_text || row.ctaText || "Shop Now",
    ctaLink: row.cta_link || row.ctaLink || "#catalog-section",
    imageUrl: row.image_url || row.imageUrl || "/hero-1.jpg",
    badgeText: row.badge_text || row.badgeText || undefined,
    displayOrder: Number(row.display_order ?? row.displayOrder ?? 0),
    isActive: Boolean(row.is_active ?? row.isActive ?? true),
  };
}

export const homepageService = {
  async getBanners(): Promise<ServiceResponse<AdminBanner[]>> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>(
        "homepage_banners?select=*&order=display_order.asc"
      );

      if (error) {
        throw new Error(`Failed to load homepage banners from Supabase: ${error.message}`);
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid homepage banners response received from Supabase.");
      }

      return {
        data: data.map(mapBannerFromRow),
        source: "supabase",
        isPermanent: true,
      };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Homepage banner management is unavailable.");
    }

    return {
      data: [...memoryBanners],
      source: "local_preview",
      isPermanent: false,
    };
  },

  async updateBanner(id: string, updates: Partial<AdminBanner>): Promise<ServiceResponse<AdminBanner>> {
    if (isSupabaseConfigured()) {
      const patchBody: Record<string, any> = {};
      if (updates.title !== undefined) patchBody.title = updates.title;
      if (updates.subtitle !== undefined) patchBody.subtitle = updates.subtitle;
      if (updates.ctaText !== undefined) patchBody.cta_text = updates.ctaText;
      if (updates.ctaLink !== undefined) patchBody.cta_link = updates.ctaLink;
      if (updates.imageUrl !== undefined) patchBody.image_url = updates.imageUrl;
      if (updates.badgeText !== undefined) patchBody.badge_text = updates.badgeText || null;
      if (updates.displayOrder !== undefined) patchBody.display_order = updates.displayOrder;
      if (updates.isActive !== undefined) patchBody.is_active = updates.isActive;

      const { data, error } = await supabaseRestFetch<any[]>(
        `homepage_banners?id=eq.${encodeURIComponent(id)}&select=*`,
        {
          method: "PATCH",
          body: patchBody,
        }
      );

      if (error) {
        throw new Error(`Failed to update banner in Supabase: ${error.message}`);
      }

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Banner not found in database or insufficient admin permissions.");
      }

      return { data: mapBannerFromRow(data[0]), source: "supabase", isPermanent: true };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Updating banners is unavailable.");
    }

    const index = memoryBanners.findIndex((b) => b.id === id);
    if (index === -1) throw new Error("Banner not found");

    const updated = { ...memoryBanners[index], ...updates };
    memoryBanners[index] = updated;
    return { data: updated, source: "local_preview", isPermanent: false };
  },

  async createBanner(banner: Omit<AdminBanner, "id">): Promise<ServiceResponse<AdminBanner>> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>("homepage_banners", {
        method: "POST",
        body: {
          title: banner.title,
          subtitle: banner.subtitle,
          cta_text: banner.ctaText,
          cta_link: banner.ctaLink,
          image_url: banner.imageUrl,
          badge_text: banner.badgeText || null,
          display_order: banner.displayOrder,
          is_active: banner.isActive,
        },
      });

      if (error) {
        throw new Error(`Failed to create banner in Supabase: ${error.message}`);
      }

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Failed to create banner in Supabase: No record returned.");
      }

      return { data: mapBannerFromRow(data[0]), source: "supabase", isPermanent: true };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Creating banners is unavailable.");
    }

    const newBanner: AdminBanner = {
      ...banner,
      id: `ban-${Date.now().toString().slice(-4)}`,
    };

    memoryBanners = [...memoryBanners, newBanner];
    return { data: newBanner, source: "local_preview", isPermanent: false };
  },

  async deleteBanner(id: string): Promise<ServiceResponse<boolean>> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>(
        `homepage_banners?id=eq.${encodeURIComponent(id)}&select=id`,
        { method: "DELETE" }
      );
      if (error) {
        throw new Error(`Failed to delete banner from Supabase: ${error.message}`);
      }
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Banner not found in database or insufficient admin permissions.");
      }
      return { data: true, source: "supabase", isPermanent: true };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Deleting banners is unavailable.");
    }

    memoryBanners = memoryBanners.filter((b) => b.id !== id);
    return { data: true, source: "local_preview", isPermanent: false };
  },

  /**
   * Storefront: Fetch active homepage hero banners publicly (governed by RLS is_active = true).
   */
  async getStorefrontBanners(): Promise<AdminBanner[]> {
    if (isSupabaseConfigured()) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("homepage_banners")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) {
        throw new Error(`Failed to load homepage banners: ${error.message}`);
      }

      return Array.isArray(data) ? data.map(mapBannerFromRow) : [];
    }

    return memoryBanners.filter((b) => b.isActive).sort((a, b) => a.displayOrder - b.displayOrder);
  },
};

