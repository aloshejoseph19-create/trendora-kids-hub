import { AdminOffer, INITIAL_OFFERS } from "./adminData";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
  supabaseRestFetch,
} from "@/lib/supabase/client";
import { ServiceResponse } from "./productsService";

export interface CouponValidationResult {
  valid: boolean;
  offer?: AdminOffer;
  discountAmount?: number;
  error?: string;
}

let memoryOffers: AdminOffer[] = [...INITIAL_OFFERS];

/**
 * Maps raw PostgreSQL snake_case offers record into camelCase AdminOffer interface.
 */
function mapOfferFromRow(row: any): AdminOffer {
  return {
    id: row.id,
    title: row.title || "",
    code: row.code || "",
    discountType: (row.discount_type || row.discountType || "percentage") as "percentage" | "fixed",
    discountValue: Number(row.discount_value ?? row.discountValue ?? 0),
    minPurchase: Number(row.min_purchase ?? row.minPurchase ?? 0),
    startDate: row.start_date || row.startDate || new Date().toISOString().split("T")[0],
    endDate: row.end_date || row.endDate || "",
    usageLimit: row.usage_limit != null ? Number(row.usage_limit) : (row.usageLimit != null ? Number(row.usageLimit) : undefined),
    usedCount: Number(row.used_count ?? row.usedCount ?? 0),
    isActive: Boolean(row.is_active ?? row.isActive ?? true),
  };
}

export const offersService = {
  async getAll(): Promise<ServiceResponse<AdminOffer[]>> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>(
        "offers?select=*&order=created_at.desc"
      );

      if (error) {
        throw new Error(`Failed to load offers from Supabase: ${error.message}`);
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid offers response received from Supabase.");
      }

      return {
        data: data.map(mapOfferFromRow),
        source: "supabase",
        isPermanent: true,
      };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Admin offers access is unavailable.");
    }

    return {
      data: [...memoryOffers],
      source: "local_preview",
      isPermanent: false,
    };
  },

  async create(offer: Omit<AdminOffer, "id" | "usedCount">): Promise<ServiceResponse<AdminOffer>> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>("offers", {
        method: "POST",
        body: {
          title: offer.title.trim(),
          code: offer.code.trim().toUpperCase(),
          discount_type: offer.discountType,
          discount_value: Number(offer.discountValue),
          min_purchase: Number(offer.minPurchase || 0),
          start_date: offer.startDate,
          end_date: offer.endDate,
          usage_limit: offer.usageLimit ? Number(offer.usageLimit) : null,
          is_active: offer.isActive ?? true,
        },
      });

      if (error) {
        throw new Error(`Failed to create offer in Supabase: ${error.message}`);
      }

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Failed to create offer in Supabase: No record returned.");
      }

      return { data: mapOfferFromRow(data[0]), source: "supabase", isPermanent: true };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Creating offers is unavailable.");
    }

    const newOffer: AdminOffer = {
      ...offer,
      id: `off-${Date.now().toString().slice(-4)}`,
      usedCount: 0,
    };

    memoryOffers = [newOffer, ...memoryOffers];
    return {
      data: newOffer,
      source: "local_preview",
      isPermanent: false,
      message: "Offer created in preview mode.",
    };
  },

  async update(
    id: string,
    updates: Partial<Omit<AdminOffer, "id" | "usedCount">>
  ): Promise<ServiceResponse<AdminOffer>> {
    if (isSupabaseConfigured()) {
      const patchBody: Record<string, any> = {};
      if (updates.title !== undefined) patchBody.title = updates.title.trim();
      if (updates.code !== undefined) patchBody.code = updates.code.trim().toUpperCase();
      if (updates.discountType !== undefined) patchBody.discount_type = updates.discountType;
      if (updates.discountValue !== undefined) patchBody.discount_value = Number(updates.discountValue);
      if (updates.minPurchase !== undefined) patchBody.min_purchase = Number(updates.minPurchase || 0);
      if (updates.startDate !== undefined) patchBody.start_date = updates.startDate;
      if (updates.endDate !== undefined) patchBody.end_date = updates.endDate;
      if ("usageLimit" in updates) {
        patchBody.usage_limit = updates.usageLimit ? Number(updates.usageLimit) : null;
      }
      if (updates.isActive !== undefined) patchBody.is_active = Boolean(updates.isActive);

      const { data, error } = await supabaseRestFetch<any[]>(
        `offers?id=eq.${encodeURIComponent(id)}&select=*`,
        {
          method: "PATCH",
          body: patchBody,
        }
      );

      if (error) {
        throw new Error(`Failed to update offer in Supabase: ${error.message}`);
      }

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Offer not found in database or insufficient admin permissions.");
      }

      return { data: mapOfferFromRow(data[0]), source: "supabase", isPermanent: true };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Updating offers is unavailable.");
    }

    const index = memoryOffers.findIndex((o) => o.id === id);
    if (index === -1) throw new Error("Offer not found");

    const updated = { ...memoryOffers[index], ...updates };
    memoryOffers[index] = updated;
    return { data: updated, source: "local_preview", isPermanent: false };
  },

  async toggleActive(id: string, nextIsActive?: boolean): Promise<ServiceResponse<AdminOffer>> {
    if (isSupabaseConfigured()) {
      let targetActive = nextIsActive;

      if (targetActive === undefined) {
        const { data: currentRows, error: fetchError } = await supabaseRestFetch<any[]>(
          `offers?id=eq.${encodeURIComponent(id)}&select=id,is_active&limit=1`
        );

        if (fetchError) {
          throw new Error(`Failed to load offer state from Supabase: ${fetchError.message}`);
        }

        if (!Array.isArray(currentRows) || currentRows.length === 0) {
          throw new Error("Offer not found in database.");
        }

        targetActive = !Boolean(currentRows[0].is_active);
      }

      const { data, error } = await supabaseRestFetch<any[]>(
        `offers?id=eq.${encodeURIComponent(id)}&select=*`,
        {
          method: "PATCH",
          body: { is_active: targetActive },
        }
      );

      if (error) {
        throw new Error(`Failed to update offer status in Supabase: ${error.message}`);
      }

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Offer not found in database or insufficient admin permissions.");
      }

      return { data: mapOfferFromRow(data[0]), source: "supabase", isPermanent: true };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Updating offers is unavailable.");
    }

    const index = memoryOffers.findIndex((o) => o.id === id);
    if (index === -1) throw new Error("Offer not found");

    const updated = {
      ...memoryOffers[index],
      isActive: nextIsActive !== undefined ? nextIsActive : !memoryOffers[index].isActive,
    };

    memoryOffers[index] = updated;
    return { data: updated, source: "local_preview", isPermanent: false };
  },

  async delete(id: string): Promise<ServiceResponse<boolean>> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>(
        `offers?id=eq.${encodeURIComponent(id)}&select=id`,
        {
          method: "DELETE",
        }
      );
      if (error) {
        throw new Error(`Failed to delete offer from Supabase: ${error.message}`);
      }
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Offer not found in database or insufficient admin permissions.");
      }
      return { data: true, source: "supabase", isPermanent: true };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Deleting offers is unavailable.");
    }

    memoryOffers = memoryOffers.filter((o) => o.id !== id);
    return { data: true, source: "local_preview", isPermanent: false };
  },

  /**
   * Storefront: Validate an entered coupon code against active & valid offers in Supabase.
   */
  async validateStorefrontCoupon(
    rawCode: string,
    subtotal: number
  ): Promise<CouponValidationResult> {
    const cleanCode = rawCode.trim().toUpperCase();
    if (!cleanCode) {
      return { valid: false, error: "Please enter a promo code." };
    }

    let matchedOffer: AdminOffer | null = null;

    if (isSupabaseConfigured()) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("offers")
        .select("*")
        .eq("code", cleanCode)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      if (error) {
        return { valid: false, error: `Could not verify promo code: ${error.message}` };
      }

      if (data) {
        matchedOffer = mapOfferFromRow(data);
      }
    } else {
      matchedOffer =
        memoryOffers.find(
          (o) => o.code.toUpperCase() === cleanCode && o.isActive
        ) || null;
    }

    if (!matchedOffer) {
      return { valid: false, error: `Invalid or inactive promo code "${cleanCode}".` };
    }

    const today = new Date().toISOString().split("T")[0];
    if (matchedOffer.startDate && today < matchedOffer.startDate) {
      return { valid: false, error: `Promo code "${cleanCode}" is not active yet.` };
    }
    if (matchedOffer.endDate && today > matchedOffer.endDate) {
      return { valid: false, error: `Promo code "${cleanCode}" has expired.` };
    }

    if (
      matchedOffer.usageLimit !== undefined &&
      matchedOffer.usedCount >= matchedOffer.usageLimit
    ) {
      return { valid: false, error: `Promo code "${cleanCode}" has reached its redemption limit.` };
    }

    if (subtotal < matchedOffer.minPurchase) {
      return {
        valid: false,
        error: `Minimum order of ₹${matchedOffer.minPurchase.toLocaleString("en-IN")} required for "${cleanCode}".`,
      };
    }

    const discountAmount =
      matchedOffer.discountType === "percentage"
        ? Math.round((subtotal * matchedOffer.discountValue) / 100 * 100) / 100
        : Math.min(subtotal, matchedOffer.discountValue);

    return {
      valid: true,
      offer: matchedOffer,
      discountAmount,
    };
  },
};

