import { AdminOrder, INITIAL_ORDERS } from "./adminData";
import { isSupabaseConfigured, supabaseRestFetch } from "@/lib/supabase/client";
import { ServiceResponse } from "./productsService";

let memoryOrders: AdminOrder[] = [...INITIAL_ORDERS];

/**
 * Maps raw PostgreSQL snake_case orders & order_items into camelCase AdminOrder interface.
 */
function mapOrderFromRow(row: any): AdminOrder {
  const rawAddress = row.shipping_address || {};
  const shippingAddress = {
    street: rawAddress.street || "",
    city: rawAddress.city || "",
    state: rawAddress.state || "",
    postalCode: rawAddress.postalCode || rawAddress.postal_code || "",
    country: rawAddress.country || "India",
  };

  const rawItems = Array.isArray(row.order_items)
    ? row.order_items
    : Array.isArray(row.items)
    ? row.items
    : [];

  const items = rawItems.map((item: any) => ({
    productId: item.product_id || item.productId || "",
    productName: item.product_name || item.productName || "",
    productImage: item.product_image || item.productImage || "/products/sunbeam-tiered-dress.jpg",
    quantity: Number(item.quantity) || 1,
    unitPrice: Number(item.unit_price ?? item.unitPrice ?? 0),
    totalPrice: Number(item.total_price ?? item.totalPrice ?? 0),
    size: item.selected_size || item.size || undefined,
    color: item.selected_color || item.color || undefined,
  }));

  return {
    id: row.id,
    orderNumber: row.order_number || row.orderNumber || "",
    customerName: row.customer_name || row.customerName || "",
    customerEmail: row.customer_email || row.customerEmail || "",
    customerPhone: row.customer_phone || row.customerPhone || "",
    shippingAddress,
    totalAmount: Number(row.total_amount ?? row.totalAmount ?? 0),
    subtotal: Number(row.subtotal ?? 0),
    discountAmount: Number(row.discount_amount ?? row.discountAmount ?? 0),
    shippingFee: Number(row.shipping_fee ?? row.shippingFee ?? 0),
    status: (row.status as AdminOrder["status"]) || "pending",
    paymentStatus: (row.payment_status || row.paymentStatus || "pending") as AdminOrder["paymentStatus"],
    paymentMethod: row.payment_method || row.paymentMethod || "Credit Card",
    trackingNumber: row.tracking_number || row.trackingNumber || undefined,
    notes: row.notes || undefined,
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
    items,
  };
}

export const ordersService = {
  async getAll(): Promise<ServiceResponse<AdminOrder[]>> {
    if (isSupabaseConfigured()) {
      const { data, error } = await supabaseRestFetch<any[]>(
        "orders?select=*,order_items(*)&order=created_at.desc"
      );

      if (error) {
        throw new Error(`Failed to load orders from Supabase: ${error.message}`);
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid orders response received from Supabase.");
      }

      return {
        data: data.map(mapOrderFromRow),
        source: "supabase",
        isPermanent: true,
      };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Admin order access is unavailable.");
    }

    return {
      data: [...memoryOrders],
      source: "local_preview",
      isPermanent: false,
    };
  },

  async updateStatus(
    id: string,
    status: AdminOrder["status"],
    trackingNumber?: string
  ): Promise<ServiceResponse<AdminOrder>> {
    const allowedStatuses: AdminOrder["status"][] = [
      "pending",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
    ];
    if (!allowedStatuses.includes(status)) {
      throw new Error("Invalid order status value.");
    }

    if (isSupabaseConfigured()) {
      const updatePayload: Record<string, any> = { status };
      if (trackingNumber !== undefined) {
        updatePayload.tracking_number = trackingNumber.trim() || null;
      }

      const { data, error } = await supabaseRestFetch<any[]>(
        `orders?id=eq.${encodeURIComponent(id)}&select=*,order_items(*)`,
        {
          method: "PATCH",
          body: updatePayload,
        }
      );

      if (error) {
        throw new Error(`Failed to update order status in Supabase: ${error.message}`);
      }

      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Order not found in database or insufficient admin permissions.");
      }

      return {
        data: mapOrderFromRow(data[0]),
        source: "supabase",
        isPermanent: true,
        message: `Order status changed to ${status}.`,
      };
    }

    if (process.env.NODE_ENV === "production") {
      throw new Error("Supabase is not configured. Order updates are unavailable.");
    }

    const index = memoryOrders.findIndex((o) => o.id === id);
    if (index === -1) {
      throw new Error("Order not found");
    }

    const updated: AdminOrder = {
      ...memoryOrders[index],
      status,
      trackingNumber: trackingNumber !== undefined ? trackingNumber : memoryOrders[index].trackingNumber,
    };

    memoryOrders[index] = updated;
    return {
      data: updated,
      source: "local_preview",
      isPermanent: false,
      message: `Order status changed to ${status}.`,
    };
  },
};

