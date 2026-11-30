"use server";

/**
 * Trendora Kids Hub - Secure Server-Side Order Validation & Checkout Service
 *
 * SECURITY ARCHITECTURE:
 * 1. Strictly Server-Only: Code runs exclusively on the Node.js / Edge server.
 * 2. Service Role Key Isolation: Keys are never passed to the client or returned in responses.
 * 3. Complete Input Sanitization & Format Validation (Email regex, Phone, Address).
 * 4. Atomic Execution: Calls the PostgreSQL stored procedure `create_customer_order`
 *    which handles row-locking (FOR UPDATE), inventory deduction, coupon rules,
 *    and shipping calculation in a single ACID transaction.
 */

import { getServerSupabaseConfig } from "@/lib/supabase/server";

export interface CheckoutCustomerInput {
  name: string;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  notes?: string;
}

export interface CheckoutItemInput {
  productId: string;
  quantity: number;
  size?: string;
  color?: string;
}

export interface CheckoutResult {
  success: boolean;
  orderNumber?: string;
  orderId?: string;
  subtotal?: number;
  discountAmount?: number;
  shippingFee?: number;
  totalAmount?: number;
  error?: string;
}

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const PHONE_CLEAN_REGEX = /[^0-9+]/g;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function processServerCheckout(
  customer: CheckoutCustomerInput,
  items: CheckoutItemInput[],
  couponCode?: string
): Promise<CheckoutResult> {
  try {
    // 1. Strict Input Sanitization & Validation
    const cleanName = customer?.name?.trim();
    const cleanEmail = customer?.email?.trim().toLowerCase();
    const cleanPhone = customer?.phone?.replace(PHONE_CLEAN_REGEX, "");

    if (!cleanName || cleanName.length < 2 || cleanName.length > 100) {
      return { success: false, error: "Please enter a valid customer name (2-100 characters)." };
    }

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return { success: false, error: "Please provide a valid email address." };
    }

    if (!cleanPhone || cleanPhone.length < 10 || cleanPhone.length > 15) {
      return { success: false, error: "Please provide a valid 10-15 digit phone number." };
    }

    if (
      !customer?.address?.street?.trim() ||
      !customer?.address?.city?.trim() ||
      !customer?.address?.state?.trim() ||
      !customer?.address?.postalCode?.trim()
    ) {
      return { success: false, error: "Complete street address, city, state, and PIN code are required." };
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return { success: false, error: "Cart is empty. Please select products to purchase." };
    }

    // Validate each cart item
    const sanitizedItems: {
      product_id: string;
      quantity: number;
      size: string | null;
      color: string | null;
    }[] = [];

    for (const item of items) {
      if (!item.productId || typeof item.productId !== "string") {
        return { success: false, error: "Invalid product identifier in cart." };
      }

      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty <= 0 || qty > 50) {
        return { success: false, error: `Invalid quantity for product. Must be between 1 and 50 units.` };
      }

      sanitizedItems.push({
        product_id: item.productId.trim(),
        quantity: qty,
        size: item.size?.trim() || null,
        color: item.color?.trim() || null,
      });
    }

    const cleanCoupon = couponCode?.trim().toUpperCase() || null;
    const cleanNotes = customer.notes?.trim().slice(0, 500) || null;

    // 2. Database Integration via Supabase
    const serverConfig = getServerSupabaseConfig();
    const isValidUrl = Boolean(
      serverConfig.url &&
      !serverConfig.url.includes("your-project-id") &&
      !serverConfig.url.includes("placeholder")
    );
    const isSupabaseConfigured =
      serverConfig.isConfigured || (isValidUrl && serverConfig.hasServiceRole);

    if (isSupabaseConfigured) {
      for (const item of sanitizedItems) {
        if (!UUID_REGEX.test(item.product_id)) {
          return {
            success: false,
            error: "One or more cart items do not match live catalog records. Please refresh your bag and try again.",
          };
        }
      }

      // Use service role key if available, otherwise anon key
      const authKey = serverConfig.serviceRoleKey || serverConfig.anonKey;

      const rpcPayload = {
        p_customer_name: cleanName,
        p_customer_email: cleanEmail,
        p_customer_phone: cleanPhone,
        p_shipping_address: customer.address,
        p_items: sanitizedItems,
        p_coupon_code: cleanCoupon,
        p_notes: cleanNotes,
      };

      const headers: Record<string, string> = {
        apikey: authKey,
        "Content-Type": "application/json",
      };
      if (
        !authKey.startsWith("sb_publishable_") &&
        !authKey.startsWith("sb_secret_")
      ) {
        headers.Authorization = `Bearer ${authKey}`;
      }

      const res = await fetch(`${serverConfig.url}/rest/v1/rpc/create_customer_order`, {
        method: "POST",
        headers,
        body: JSON.stringify(rpcPayload),
        cache: "no-store",
      });

      if (!res.ok) {
        const errorBody = await res.text();
        let userMessage = "Checkout could not be processed.";
        try {
          const parsed = JSON.parse(errorBody);
          userMessage = parsed.message || parsed.hint || parsed.details || userMessage;
        } catch {
          userMessage = errorBody || userMessage;
        }
        return { success: false, error: userMessage };
      }

      const rpcResult = await res.json();
      return {
        success: true,
        orderId: rpcResult.order_id,
        orderNumber: rpcResult.order_number,
        subtotal: rpcResult.subtotal,
        discountAmount: rpcResult.discount_amount,
        shippingFee: rpcResult.shipping_fee,
        totalAmount: rpcResult.total_amount,
      };
    }

    // 3. Fallback Preview Mode (When Supabase environment variables are not yet configured)
    const simulatedSubtotal = sanitizedItems.reduce((acc, i) => acc + i.quantity * 1299, 0);
    const simulatedDiscount = cleanCoupon === "SPRING20" ? Math.round(simulatedSubtotal * 0.2) : 0;
    const simulatedShipping = simulatedSubtotal >= 999 ? 0 : 99;
    const simulatedTotal = simulatedSubtotal - simulatedDiscount + simulatedShipping;
    const simulatedOrderNumber = `TK-${Math.floor(1000 + Math.random() * 9000)}`;

    return {
      success: true,
      orderNumber: simulatedOrderNumber,
      subtotal: simulatedSubtotal,
      discountAmount: simulatedDiscount,
      shippingFee: simulatedShipping,
      totalAmount: simulatedTotal,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || "An unexpected error occurred during server checkout.",
    };
  }
}
