import { StoreSettings, INITIAL_SETTINGS } from "./adminData";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
  supabaseRestFetch,
} from "@/lib/supabase/client";
import { ServiceResponse } from "./productsService";

const DEFAULT_SETTINGS_SINGLETON_ID = "00000000-0000-0000-0000-000000000001";
let activeSettingsId: string = DEFAULT_SETTINGS_SINGLETON_ID;
let memorySettings: StoreSettings = { ...INITIAL_SETTINGS };

function mapSettingsRow(s: any): StoreSettings {
  return {
    storeName: s.store_name || "Trendora Kids Hub",
    storeTagline: s.store_tagline || "Trend That Speaks",
    supportEmail: s.support_email || "support@trendorakidshub.com",
    supportPhone: s.support_phone || "+91 9747476002",
    whatsappNumber: s.whatsapp_number || "919747476002",
    currencyCode: s.currency_code || "INR",
    currencySymbol: s.currency_symbol || "₹",
    freeShippingThreshold: Number(s.free_shipping_threshold ?? 999),
    standardShippingRate: Number(s.standard_shipping_rate ?? 99),
    announcementText: s.announcement_text || "",
    announcementEnabled: Boolean(s.announcement_enabled ?? true),
    themeAccent: "emerald",
  };
}

export const settingsService = {
  async getSettings(): Promise<ServiceResponse<StoreSettings>> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>("store_settings?select=*&limit=1");

      if (error) {
        throw new Error(`Failed to load store settings from Supabase: ${error.message}`);
      }

      if (Array.isArray(data) && data.length > 0) {
        const s = data[0];
        if (s.id) {
          activeSettingsId = s.id;
        }
        const mapped = mapSettingsRow(s);
        memorySettings = mapped;
        return { data: mapped, source: "supabase", isPermanent: true };
      }

      // store_settings table exists but no singleton row was seeded yet
      return {
        data: { ...memorySettings },
        source: "supabase",
        isPermanent: true,
      };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Admin settings access is unavailable.");
    }

    return {
      data: { ...memorySettings },
      source: "local_preview",
      isPermanent: false,
    };
  },

  async updateSettings(updates: Partial<StoreSettings>): Promise<ServiceResponse<StoreSettings>> {
    const updated = { ...memorySettings, ...updates };

    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>(
        `store_settings?id=eq.${encodeURIComponent(activeSettingsId)}&select=*`,
        {
          method: "PATCH",
          body: {
            store_name: updated.storeName,
            store_tagline: updated.storeTagline,
            support_email: updated.supportEmail,
            support_phone: updated.supportPhone,
            whatsapp_number: updated.whatsappNumber,
            currency_code: updated.currencyCode,
            currency_symbol: updated.currencySymbol,
            free_shipping_threshold: Number(updated.freeShippingThreshold),
            standard_shipping_rate: Number(updated.standardShippingRate),
            announcement_text: updated.announcementText,
            announcement_enabled: updated.announcementEnabled,
          },
        }
      );

      if (error) {
        throw new Error(`Failed to update store settings: ${error.message}`);
      }

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error(
          `Failed to update store settings: Settings row (${activeSettingsId}) was not found (ensure schema.sql singleton seed ran) or insufficient admin permissions.`
        );
      }

      const refreshed = mapSettingsRow(data[0]);
      memorySettings = refreshed;
      return { data: refreshed, source: "supabase", isPermanent: true };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Updating settings is unavailable.");
    }

    memorySettings = updated;
    return {
      data: updated,
      source: "local_preview",
      isPermanent: false,
      message: "Settings updated in preview mode.",
    };
  },

  /**
   * Storefront: Public read-only fetch of store_settings (shipping thresholds, announcement, contact info).
   */
  async getStorefrontSettings(): Promise<StoreSettings> {
    if (isSupabaseConfigured()) {
      const supabase = createBrowserSupabaseClient();
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (error) {
        throw new Error(`Failed to load store settings: ${error.message}`);
      }

      if (data) {
        if (data.id) {
          activeSettingsId = data.id;
        }
        const mapped = mapSettingsRow(data);
        memorySettings = mapped;
        return mapped;
      }
    }

    return { ...memorySettings };
  },
};

