"use client";

import React, { useState, useEffect } from "react";
import { AdminModal } from "./AdminModal";
import { AdminOrder } from "@/lib/services/adminData";
import { AdminBadge } from "./AdminBadge";
import { formatPrice } from "@/lib/utils/format";
import {
  Package,
  Truck,
  MapPin,
  Mail,
  Phone,
  MessageCircle,
  Printer,
  CheckCircle2,
  Clock,
  AlertCircle,
  CreditCard,
} from "lucide-react";

interface OrderDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: AdminOrder | null;
  onUpdateStatus: (orderId: string, status: AdminOrder["status"], tracking?: string) => Promise<void>;
}

const STATUS_VARIANTS: Record<AdminOrder["status"], any> = {
  pending: "amber",
  processing: "sky",
  shipped: "indigo",
  delivered: "emerald",
  cancelled: "rose",
};

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
  isOpen,
  onClose,
  order,
  onUpdateStatus,
}) => {
  const [currentStatus, setCurrentStatus] = useState<AdminOrder["status"]>(order?.status ?? "pending");
  const [trackingNumber, setTrackingNumber] = useState(order?.trackingNumber || "");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  useEffect(() => {
    if (order) {
      setCurrentStatus(order.status);
      setTrackingNumber(order.trackingNumber || "");
      setUpdateError(null);
      setUpdateSuccess(false);
    }
  }, [order]);

  if (!order) return null;

  const handleStatusChange = async (newStatus: AdminOrder["status"]) => {
    const previousStatus = currentStatus;
    try {
      setUpdateError(null);
      setIsUpdating(true);
      setCurrentStatus(newStatus);
      await onUpdateStatus(order.id, newStatus, trackingNumber);
      setUpdateSuccess(true);
      setTimeout(() => setUpdateSuccess(false), 2500);
    } catch (e: any) {
      setCurrentStatus(previousStatus);
      setUpdateError(e?.message || "Failed to update order status.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSaveTracking = async () => {
    try {
      setUpdateError(null);
      setIsUpdating(true);
      await onUpdateStatus(order.id, currentStatus, trackingNumber);
      setUpdateSuccess(true);
      setTimeout(() => setUpdateSuccess(false), 2500);
    } catch (e: any) {
      setUpdateError(e?.message || "Failed to update tracking number.");
    } finally {
      setIsUpdating(false);
    }
  };

  // WhatsApp Message Generator
  const cleanPhone = order.customerPhone.replace(/[^0-9]/g, "");
  const whatsappMsg = encodeURIComponent(
    `Hello ${order.customerName}! Greetings from Trendora Kids Hub ✨\n\nYour Order #${order.orderNumber} is currently: ${currentStatus.toUpperCase()}.${
      trackingNumber ? `\nTracking Number: ${trackingNumber}` : ""
    }\n\nThank you for shopping organic with us! Let us know if you need any assistance.`
  );
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${whatsappMsg}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Order #${order.orderNumber}`}
      subtitle={`Placed on ${new Date(order.createdAt).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })}`}
      maxWidth="3xl"
    >
      <div className="space-y-6">
        {updateError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{updateError}</span>
          </div>
        )}

        {updateSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>Order status updated successfully!</span>
          </div>
        )}

        {/* Top Status & Quick Actions Bar */}
        <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Fulfillment Status
              </span>
              <div className="mt-1 flex items-center gap-2 flex-wrap">
                <AdminBadge variant={STATUS_VARIANTS[currentStatus]} dot size="md">
                  {currentStatus.toUpperCase()}
                </AdminBadge>
                <select
                  disabled={isUpdating}
                  value={currentStatus}
                  onChange={(e) => handleStatusChange(e.target.value as AdminOrder["status"])}
                  className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial justify-center px-3 py-2 sm:py-1.5 bg-[#25D366] hover:bg-[#20bd5a] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp Customer
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 sm:flex-initial justify-center px-3 py-2 sm:py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              Print Slip
            </button>
          </div>
        </div>

        {/* Tracking Number Input */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 bg-white border border-slate-200 rounded-xl text-xs">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <span className="font-semibold text-slate-700 whitespace-nowrap">Shipping Tracking #</span>
          </div>
          <input
            type="text"
            placeholder="e.g. BLUE-DART-7729103 or DTDC-BLR-89211"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            className="flex-1 min-w-0 px-3 py-1.5 sm:py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
          />
          <button
            type="button"
            onClick={handleSaveTracking}
            disabled={isUpdating}
            className="px-3 py-2 sm:py-1 bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-medium flex-shrink-0"
          >
            Update Tracking
          </button>
        </div>

        {/* Grid: Customer Info & Shipping Address */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Customer Details */}
          <div className="p-4 bg-white border border-slate-200/80 rounded-2xl">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-brand-blue" />
              Customer Details
            </h4>
            <div className="space-y-1.5 text-xs text-slate-600">
              <p className="font-bold text-slate-900 text-sm">{order.customerName}</p>
              <p className="flex items-center gap-1.5 text-slate-600">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                {order.customerEmail}
              </p>
              <p className="flex items-center gap-1.5 text-slate-600">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                {order.customerPhone}
              </p>
            </div>

            {order.notes && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  Customer Notes:
                </p>
                <p className="text-xs text-slate-700 italic mt-0.5">&ldquo;{order.notes}&rdquo;</p>
              </div>
            )}
          </div>

          {/* Shipping Address */}
          <div className="p-4 bg-white border border-slate-200/80 rounded-2xl">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-brand-coral" />
              Delivery Address
            </h4>
            <div className="text-xs text-slate-600 space-y-1">
              <p>{order.shippingAddress.street}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.postalCode}
              </p>
              <p className="font-medium text-slate-800">{order.shippingAddress.country}</p>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                {order.paymentMethod}
              </span>
              <AdminBadge
                variant={order.paymentStatus === "paid" ? "emerald" : order.paymentStatus === "pending" ? "amber" : "slate"}
                size="sm"
              >
                {order.paymentStatus.toUpperCase()}
              </AdminBadge>
            </div>
          </div>
        </div>

        {/* Ordered Items Table */}
        <div className="border border-slate-200/80 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-brand-purple" />
              Ordered Items ({order.items.length})
            </h4>
          </div>

          <div className="divide-y divide-slate-100 bg-white">
            {order.items.map((item, idx) => (
              <div key={idx} className="p-3 sm:p-3.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                  <img
                    src={item.productImage || "/products/sunbeam-tiered-dress.jpg"}
                    alt={item.productName}
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover border border-slate-200 bg-slate-50 flex-shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/logo.png";
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 truncate">{item.productName}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {item.size && <span>Size: {item.size} • </span>}
                      {item.color && <span>Color: {item.color} • </span>}
                      Qty: {item.quantity}
                    </p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-slate-900">{formatPrice(item.totalPrice)}</p>
                  <p className="text-[10px] text-slate-400">
                    {formatPrice(item.unitPrice)} each
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Pricing Breakdown */}
          <div className="bg-slate-50/70 p-4 border-t border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-rose-600 font-medium">
                <span>Discount Applied</span>
                <span>-{formatPrice(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span>{order.shippingFee === 0 ? "FREE" : formatPrice(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Amount</span>
              <span className="font-heading text-base">{formatPrice(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Close Order
          </button>
        </div>
      </div>
    </AdminModal>
  );
};

