import crypto from "crypto";
import { getServerSupabaseConfig } from "@/lib/supabase/server";

export interface PaymentWebhookPayload {
  orderNumber: string;
  paymentGatewayRef: string;
  paymentStatus: "paid" | "failed";
  amountInPaisa: number;
  rawBody: string;
  receivedSignature: string;
}

/**
 * Verifies Razorpay HMAC SHA256 Webhook Signature
 */
export function verifyRazorpaySignature(rawBody: string, signature: string, secret: string): boolean {
  if (!rawBody || !signature || !secret) return false;
  try {
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature, "utf8"),
      Buffer.from(signature, "utf8")
    );
  } catch {
    return false;
  }
}

/**
 * Updates order payment status strictly after cryptographic verification
 */
export async function markOrderPaymentVerified(
  orderNumber: string,
  gatewayRef: string,
  status: "paid" | "failed"
): Promise<{ success: boolean; error?: string }> {
  const config = getServerSupabaseConfig();
  if (!config.url || !config.serviceRoleKey) {
    return { success: false, error: "Missing server credentials for payment confirmation." };
  }

  try {
    const headers: Record<string, string> = {
      apikey: config.serviceRoleKey,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    };
    if (
      !config.serviceRoleKey.startsWith("sb_publishable_") &&
      !config.serviceRoleKey.startsWith("sb_secret_")
    ) {
      headers.Authorization = `Bearer ${config.serviceRoleKey}`;
    }

    const res = await fetch(`${config.url}/rest/v1/orders?order_number=eq.${encodeURIComponent(orderNumber)}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        payment_status: status,
        status: status === "paid" ? "processing" : "pending",
        payment_gateway_ref: gatewayRef,
        payment_verified_at: new Date().toISOString(),
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      return { success: false, error: err };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

