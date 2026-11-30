export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      products: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          name: string;
          sku: string;
          category_id: string | null;
          description: string;
          price: number;
          original_price: number | null;
          stock: number;
          in_stock: boolean;
          badge: string | null;
          images: string[];
          colors: Json;
          sizes: string[];
          age_group: string;
          gender: string;
          material: string;
          care_instructions: string;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name: string;
          sku: string;
          category_id?: string | null;
          description?: string;
          price: number;
          original_price?: number | null;
          stock?: number;
          in_stock?: boolean;
          badge?: string | null;
          images?: string[];
          colors?: Json;
          sizes?: string[];
          age_group?: string;
          gender?: string;
          material?: string;
          care_instructions?: string;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          name?: string;
          sku?: string;
          category_id?: string | null;
          description?: string;
          price?: number;
          original_price?: number | null;
          stock?: number;
          in_stock?: boolean;
          badge?: string | null;
          images?: string[];
          colors?: Json;
          sizes?: string[];
          age_group?: string;
          gender?: string;
          material?: string;
          care_instructions?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          created_at: string;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          accent_color: string;
          display_order: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          name: string;
          slug: string;
          description?: string | null;
          image_url?: string | null;
          accent_color?: string;
          display_order?: number;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          created_at?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          image_url?: string | null;
          accent_color?: string;
          display_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          order_number: string;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          shipping_address: Json;
          total_amount: number;
          subtotal: number;
          discount_amount: number;
          shipping_fee: number;
          status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
          payment_status: "pending" | "paid" | "failed" | "refunded";
          payment_method: string;
          tracking_number: string | null;
          notes: string | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          order_number: string;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          shipping_address: Json;
          total_amount: number;
          subtotal: number;
          discount_amount?: number;
          shipping_fee?: number;
          status?: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
          payment_status?: "pending" | "paid" | "failed" | "refunded";
          payment_method?: string;
          tracking_number?: string | null;
          notes?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          order_number?: string;
          customer_name?: string;
          customer_email?: string;
          customer_phone?: string;
          shipping_address?: Json;
          total_amount?: number;
          subtotal?: number;
          discount_amount?: number;
          shipping_fee?: number;
          status?: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
          payment_status?: "pending" | "paid" | "failed" | "refunded";
          payment_method?: string;
          tracking_number?: string | null;
          notes?: string | null;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          product_name: string;
          product_image: string | null;
          unit_price: number;
          quantity: number;
          total_price: number;
          selected_size: string | null;
          selected_color: string | null;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id: string;
          product_name: string;
          product_image?: string | null;
          unit_price: number;
          quantity: number;
          total_price: number;
          selected_size?: string | null;
          selected_color?: string | null;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string;
          product_name?: string;
          product_image?: string | null;
          unit_price?: number;
          quantity?: number;
          total_price?: number;
          selected_size?: string | null;
          selected_color?: string | null;
        };
        Relationships: [];
      };
      offers: {
        Row: {
          id: string;
          created_at: string;
          title: string;
          code: string;
          discount_type: "percentage" | "fixed";
          discount_value: number;
          min_purchase: number;
          start_date: string;
          end_date: string;
          usage_limit: number | null;
          used_count: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          title: string;
          code: string;
          discount_type: "percentage" | "fixed";
          discount_value: number;
          min_purchase?: number;
          start_date: string;
          end_date: string;
          usage_limit?: number | null;
          used_count?: number;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          created_at?: string;
          title?: string;
          code?: string;
          discount_type?: "percentage" | "fixed";
          discount_value?: number;
          min_purchase?: number;
          start_date?: string;
          end_date?: string;
          usage_limit?: number | null;
          used_count?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      homepage_banners: {
        Row: {
          id: string;
          created_at: string;
          title: string;
          subtitle: string | null;
          cta_text: string | null;
          cta_link: string | null;
          image_url: string;
          badge_text: string | null;
          display_order: number;
          is_active: boolean;
        };
        Insert: {
          id?: string;
          created_at?: string;
          title: string;
          subtitle?: string | null;
          cta_text?: string | null;
          cta_link?: string | null;
          image_url: string;
          badge_text?: string | null;
          display_order?: number;
          is_active?: boolean;
        };
        Update: {
          id?: string;
          created_at?: string;
          title?: string;
          subtitle?: string | null;
          cta_text?: string | null;
          cta_link?: string | null;
          image_url?: string;
          badge_text?: string | null;
          display_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          id: string;
          updated_at: string;
          store_name: string;
          store_tagline: string;
          support_email: string;
          support_phone: string;
          whatsapp_number: string;
          currency_code: string;
          currency_symbol: string;
          free_shipping_threshold: number;
          standard_shipping_rate: number;
          announcement_text: string;
          announcement_enabled: boolean;
        };
        Insert: {
          id?: string;
          updated_at?: string;
          store_name: string;
          store_tagline: string;
          support_email: string;
          support_phone: string;
          whatsapp_number: string;
          currency_code: string;
          currency_symbol: string;
          free_shipping_threshold: number;
          standard_shipping_rate: number;
          announcement_text: string;
          announcement_enabled: boolean;
        };
        Update: {
          id?: string;
          updated_at?: string;
          store_name?: string;
          store_tagline?: string;
          support_email?: string;
          support_phone?: string;
          whatsapp_number?: string;
          currency_code?: string;
          currency_symbol?: string;
          free_shipping_threshold?: number;
          standard_shipping_rate?: number;
          announcement_text?: string;
          announcement_enabled?: boolean;
        };
        Relationships: [];
      };
      admin_profiles: {
        Row: {
          id: string; // matches auth.users.id
          email: string;
          full_name: string;
          role: "owner" | "admin" | "editor";
          created_at: string;
          last_login: string | null;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: "owner" | "admin" | "editor";
          created_at?: string;
          last_login?: string | null;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          role?: "owner" | "admin" | "editor";
          created_at?: string;
          last_login?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

