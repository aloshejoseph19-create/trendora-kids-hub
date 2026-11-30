"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { AdminOrder, AdminProduct } from "@/lib/services/adminData";
import { ordersService } from "@/lib/services/ordersService";
import { productsService } from "@/lib/services/productsService";
import { formatPrice } from "@/lib/utils/format";

export interface AdminNotificationItem {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  type: "order" | "stock";
  href: string;
}

interface AdminNavContextValue {
  isMobileSidebarOpen: boolean;
  openMobileSidebar: () => void;
  closeMobileSidebar: () => void;
  toggleMobileSidebar: () => void;
  pendingOrdersCount: number;
  lowStockCount: number;
  notifications: AdminNotificationItem[];
  syncOrdersMetrics: (orders: AdminOrder[]) => void;
  syncProductsMetrics: (products: AdminProduct[]) => void;
  refreshMetrics: () => Promise<void>;
  resetMetrics: () => void;
}

const AdminNavContext = createContext<AdminNavContextValue>({
  isMobileSidebarOpen: false,
  openMobileSidebar: () => {},
  closeMobileSidebar: () => {},
  toggleMobileSidebar: () => {},
  pendingOrdersCount: 0,
  lowStockCount: 0,
  notifications: [],
  syncOrdersMetrics: () => {},
  syncProductsMetrics: () => {},
  refreshMetrics: async () => {},
  resetMetrics: () => {},
});

function formatShortTimestamp(isoDate: string): string {
  const date = new Date(isoDate);
  if (isNaN(date.getTime())) return "Recent";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminNavProvider({ children }: { children: React.ReactNode }) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [orderAlerts, setOrderAlerts] = useState<AdminNotificationItem[]>([]);
  const [stockAlerts, setStockAlerts] = useState<AdminNotificationItem[]>([]);

  const openMobileSidebar = useCallback(() => setIsMobileSidebarOpen(true), []);
  const closeMobileSidebar = useCallback(() => setIsMobileSidebarOpen(false), []);
  const toggleMobileSidebar = useCallback(
    () => setIsMobileSidebarOpen((prev) => !prev),
    []
  );

  const syncOrdersMetrics = useCallback((orders: AdminOrder[]) => {
    const pending = orders.filter(
      (o) => o.status === "pending" || o.status === "processing"
    );
    setPendingOrdersCount(pending.length);

    const recentAlerts: AdminNotificationItem[] = pending.slice(0, 3).map((o) => ({
      id: `ord-${o.id}`,
      title: `Order #${o.orderNumber} (${o.status.toUpperCase()})`,
      subtitle: `${o.customerName} • ${o.items.length} ${o.items.length === 1 ? "item" : "items"} (${formatPrice(o.totalAmount)})`,
      time: formatShortTimestamp(o.createdAt),
      type: "order",
      href: "/admin/orders",
    }));
    setOrderAlerts(recentAlerts);
  }, []);

  const syncProductsMetrics = useCallback((products: AdminProduct[]) => {
    const lowStock = products.filter((p) => p.stock <= 5 || !p.inStock);
    setLowStockCount(lowStock.length);

    const lowAlerts: AdminNotificationItem[] = lowStock.slice(0, 2).map((p) => ({
      id: `stk-${p.id}`,
      title:
        p.stock === 0 || !p.inStock
          ? `Out of Stock: ${p.name}`
          : `Low Stock: ${p.name}`,
      subtitle:
        p.stock === 0 || !p.inStock
          ? `0 units remaining • ${p.sku}`
          : `Only ${p.stock} units remaining in inventory`,
      time: `SKU: ${p.sku}`,
      type: "stock",
      href: "/admin/products",
    }));
    setStockAlerts(lowAlerts);
  }, []);

  const refreshMetrics = useCallback(async () => {
    const [ordersResult, productsResult] = await Promise.allSettled([
      ordersService.getAll(),
      productsService.getAll(),
    ]);

    if (ordersResult.status === "fulfilled") {
      syncOrdersMetrics(ordersResult.value.data);
    }
    if (productsResult.status === "fulfilled") {
      syncProductsMetrics(productsResult.value.data);
    }
  }, [syncOrdersMetrics, syncProductsMetrics]);

  const resetMetrics = useCallback(() => {
    setPendingOrdersCount(0);
    setLowStockCount(0);
    setOrderAlerts([]);
    setStockAlerts([]);
  }, []);

  const notifications = [...orderAlerts, ...stockAlerts];

  return (
    <AdminNavContext.Provider
      value={{
        isMobileSidebarOpen,
        openMobileSidebar,
        closeMobileSidebar,
        toggleMobileSidebar,
        pendingOrdersCount,
        lowStockCount,
        notifications,
        syncOrdersMetrics,
        syncProductsMetrics,
        refreshMetrics,
        resetMetrics,
      }}
    >
      {children}
    </AdminNavContext.Provider>
  );
}

export function useAdminNav() {
  return useContext(AdminNavContext);
}
