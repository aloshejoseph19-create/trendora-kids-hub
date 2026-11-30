"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminBadge } from "@/components/admin/AdminBadge";
import { OrderDetailsModal } from "@/components/admin/OrderDetailsModal";
import { ordersService } from "@/lib/services/ordersService";
import { AdminOrder } from "@/lib/services/adminData";
import { useAdminNav } from "@/components/admin/AdminNavContext";
import { formatPrice } from "@/lib/utils/format";
import {
  ShoppingBag,
  Search,
  Filter,
  Truck,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  MessageCircle,
  AlertCircle,
} from "lucide-react";

export default function AdminOrdersPage() {
  const { syncOrdersMetrics } = useAdminNav();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadOrders = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await ordersService.getAll();
      setOrders(res.data);
      syncOrdersMetrics(res.data);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load orders from Supabase.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleUpdateStatus = async (
    orderId: string,
    status: AdminOrder["status"],
    tracking?: string
  ) => {
    const res = await ordersService.updateStatus(orderId, status, tracking);
    setOrders((prev) => {
      const next = prev.map((o) => (o.id === orderId ? res.data : o));
      syncOrdersMetrics(next);
      return next;
    });
    if (selectedOrder?.id === orderId) {
      setSelectedOrder(res.data);
    }
    showToast(`Order #${res.data.orderNumber} updated to ${status.toUpperCase()}!`);
  };

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch =
        o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.customerEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.customerPhone.includes(searchQuery);

      const matchesStatus =
        statusFilter === "all" || o.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, searchQuery, statusFilter]);

  const counts = {
    all: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    processing: orders.filter((o) => o.status === "processing").length,
    shipped: orders.filter((o) => o.status === "shipped").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <AdminHeader
        title="Customer Orders"
        subtitle="Track customer shipments, fulfillment statuses, invoices and customer communication."
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-semibold animate-in slide-in-from-bottom duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {loadError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Status Filter Tabs Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3">
        {/* Scrollable Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0 text-xs font-semibold">
          {[
            { key: "all", label: "All Orders", count: counts.all },
            { key: "pending", label: "Pending", count: counts.pending, color: "text-amber-700" },
            { key: "processing", label: "Processing", count: counts.processing, color: "text-sky-700" },
            { key: "shipped", label: "Shipped", count: counts.shipped, color: "text-indigo-700" },
            { key: "delivered", label: "Delivered", count: counts.delivered, color: "text-emerald-700" },
            { key: "cancelled", label: "Cancelled", count: counts.cancelled, color: "text-rose-700" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition-all flex items-center gap-1.5 ${
                statusFilter === tab.key
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  statusFilter === tab.key
                    ? "bg-white/25 text-white"
                    : "bg-white text-slate-700"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-64 lg:w-72 flex-shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by order #, name, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-3.5 py-2 md:py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
          />
        </div>
      </div>

      {/* Orders List (Mobile Cards) + Table (Desktop) */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Mobile Orders Cards (< md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredOrders.length === 0 ? (
            <div className="py-12 px-4 text-center text-slate-400 text-xs">
              No orders match your filter criteria.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const statusColors: Record<AdminOrder["status"], any> = {
                pending: "amber",
                processing: "sky",
                shipped: "indigo",
                delivered: "emerald",
                cancelled: "rose",
              };

              return (
                <div key={order.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 font-heading text-sm">
                        #{order.orderNumber}
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(order.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}{" "}
                        •{" "}
                        {new Date(order.createdAt).toLocaleTimeString(undefined, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5 flex-shrink-0">
                      <AdminBadge
                        variant={
                          order.paymentStatus === "paid"
                            ? "emerald"
                            : order.paymentStatus === "pending"
                            ? "amber"
                            : "slate"
                        }
                        size="sm"
                      >
                        {order.paymentStatus.toUpperCase()}
                      </AdminBadge>
                      <AdminBadge
                        variant={statusColors[order.status]}
                        size="sm"
                        dot
                      >
                        {order.status.toUpperCase()}
                      </AdminBadge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {order.customerName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {order.customerPhone} • {order.shippingAddress.city}, {order.shippingAddress.state}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="font-bold text-slate-900 font-heading text-base">
                        {formatPrice(order.totalAmount)}
                      </span>
                      <p className="text-[10px] text-slate-400">{order.paymentMethod}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {order.items.slice(0, 3).map((item, i) => (
                        <img
                          key={i}
                          src={item.productImage || "/products/sunbeam-tiered-dress.jpg"}
                          alt={item.productName}
                          className="w-8 h-8 rounded-lg object-cover border border-slate-200 bg-slate-50 flex-shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/logo.png";
                          }}
                        />
                      ))}
                      {order.items.length > 3 && (
                        <span className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 font-bold text-[10px] flex items-center justify-center flex-shrink-0">
                          +{order.items.length - 3}
                        </span>
                      )}
                      {order.trackingNumber && (
                        <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-[10px] text-slate-500 font-mono truncate max-w-[115px]">
                          <Truck className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{order.trackingNumber}</span>
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors flex-shrink-0"
                    >
                      Manage Order
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Orders Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4 lg:px-6">Order</th>
                <th className="py-3.5 px-4 lg:px-6">Date</th>
                <th className="py-3.5 px-4 lg:px-6">Customer</th>
                <th className="py-3.5 px-4 lg:px-6">Items Ordered</th>
                <th className="py-3.5 px-4 lg:px-6">Total Amount</th>
                <th className="py-3.5 px-4 lg:px-6">Payment</th>
                <th className="py-3.5 px-4 lg:px-6">Status</th>
                <th className="py-3.5 px-4 lg:px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const statusColors: Record<AdminOrder["status"], any> = {
                    pending: "amber",
                    processing: "sky",
                    shipped: "indigo",
                    delivered: "emerald",
                    cancelled: "rose",
                  };

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Order Number */}
                      <td className="py-4 px-4 lg:px-6 whitespace-nowrap">
                        <span className="font-bold text-slate-900 font-heading text-sm">
                          #{order.orderNumber}
                        </span>
                        {order.trackingNumber && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono mt-0.5">
                            <Truck className="w-3 h-3 text-slate-400" />
                            <span className="truncate max-w-[120px]">{order.trackingNumber}</span>
                          </div>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-4 px-4 lg:px-6 text-slate-500 text-[11px] whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                        <div className="text-[10px] text-slate-400">
                          {new Date(order.createdAt).toLocaleTimeString(undefined, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="py-4 px-4 lg:px-6">
                        <p className="font-bold text-slate-900">{order.customerName}</p>
                        <p className="text-[11px] text-slate-500">{order.customerPhone}</p>
                        <p className="text-[10px] text-slate-400">{order.shippingAddress.city}, {order.shippingAddress.state}</p>
                      </td>

                      {/* Items */}
                      <td className="py-4 px-4 lg:px-6">
                        <div className="flex items-center gap-1.5">
                          {order.items.slice(0, 3).map((item, i) => (
                            <img
                              key={i}
                              src={item.productImage || "/products/sunbeam-tiered-dress.jpg"}
                              alt={item.productName}
                              className="w-8 h-8 rounded-lg object-cover border border-slate-200 bg-slate-50"
                              title={`${item.productName} (x${item.quantity})`}
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "/logo.png";
                              }}
                            />
                          ))}
                          {order.items.length > 3 && (
                            <span className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 font-bold text-[10px] flex items-center justify-center">
                              +{order.items.length - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Total */}
                      <td className="py-4 px-4 lg:px-6 whitespace-nowrap">
                        <span className="font-bold text-slate-900 font-heading text-sm">
                          {formatPrice(order.totalAmount)}
                        </span>
                        <div className="text-[10px] text-slate-400">
                          {order.paymentMethod}
                        </div>
                      </td>

                      {/* Payment Status */}
                      <td className="py-4 px-4 lg:px-6 whitespace-nowrap">
                        <AdminBadge
                          variant={
                            order.paymentStatus === "paid"
                              ? "emerald"
                              : order.paymentStatus === "pending"
                              ? "amber"
                              : "slate"
                          }
                          size="sm"
                        >
                          {order.paymentStatus.toUpperCase()}
                        </AdminBadge>
                      </td>

                      {/* Fulfillment Status */}
                      <td className="py-4 px-4 lg:px-6 whitespace-nowrap">
                        <AdminBadge
                          variant={statusColors[order.status]}
                          size="sm"
                          dot
                        >
                          {order.status.toUpperCase()}
                        </AdminBadge>
                      </td>

                      {/* Action */}
                      <td className="py-4 px-4 lg:px-6 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
                        >
                          Manage Order
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <OrderDetailsModal
          isOpen={Boolean(selectedOrder)}
          onClose={() => setSelectedOrder(null)}
          order={selectedOrder}
          onUpdateStatus={handleUpdateStatus}
        />
      )}
    </div>
  );
}

