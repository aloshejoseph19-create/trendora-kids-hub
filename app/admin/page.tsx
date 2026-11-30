"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import { AdminBadge } from "@/components/admin/AdminBadge";
import { OrderDetailsModal } from "@/components/admin/OrderDetailsModal";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { useAdminNav } from "@/components/admin/AdminNavContext";
import { productsService } from "@/lib/services/productsService";
import { ordersService } from "@/lib/services/ordersService";
import { offersService } from "@/lib/services/offersService";
import { categoriesService } from "@/lib/services/categoriesService";
import { AdminProduct, AdminOrder, AdminOffer, AdminCategory } from "@/lib/services/adminData";
import { formatPrice, formatCompactPrice } from "@/lib/utils/format";
import {
  IndianRupee,
  ShoppingBag,
  Package,
  Percent,
  ArrowUpRight,
  AlertTriangle,
  AlertCircle,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

const CATEGORY_COLORS = [
  "bg-rose-500",
  "bg-amber-500",
  "bg-emerald-500",
  "bg-sky-500",
  "bg-indigo-500",
];

function toDateKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function AdminOverviewPage() {
  const { syncOrdersMetrics, syncProductsMetrics } = useAdminNav();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [offers, setOffers] = useState<AdminOffer[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [chartView, setChartView] = useState<"week" | "month">("week");
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(6);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const [prodRes, ordRes, offRes, catRes] = await Promise.all([
        productsService.getAll(),
        ordersService.getAll(),
        offersService.getAll(),
        categoriesService.getAll(),
      ]);
      setProducts(prodRes.data);
      setOrders(ordRes.data);
      setOffers(offRes.data);
      setCategories(catRes.data);
      syncProductsMetrics(prodRes.data);
      syncOrdersMetrics(ordRes.data);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load dashboard data from Supabase.");
    } finally {
      setIsLoading(false);
    }
  }, [syncOrdersMetrics, syncProductsMetrics]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Genuine KPI computations directly from database records
  const validOrders = useMemo(
    () => orders.filter((o) => o.status !== "cancelled"),
    [orders]
  );
  const paidOrders = useMemo(
    () => validOrders.filter((o) => o.paymentStatus === "paid"),
    [validOrders]
  );

  const totalSales = useMemo(
    () => paidOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    [paidOrders]
  );
  const totalOrderVolume = useMemo(
    () => validOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    [validOrders]
  );
  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === "pending" || o.status === "processing").length,
    [orders]
  );
  const deliveredOrders = useMemo(
    () => orders.filter((o) => o.status === "delivered").length,
    [orders]
  );
  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= 5 || !p.inStock),
    [products]
  );

  const todayIso = toDateKey(new Date());
  const activeOffers = useMemo(
    () => offers.filter((o) => o.isActive && (!o.endDate || o.endDate >= todayIso)),
    [offers, todayIso]
  );
  const totalRedemptions = useMemo(
    () => offers.reduce((sum, o) => sum + (o.usedCount || 0), 0),
    [offers]
  );

  // Genuine 7-day & 30-day sales chart buckets aggregated from live orders
  const chartStats = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const buckets: { day: string; fullDay: string; sales: number; orders: number }[] = [];

    if (chartView === "week") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = toDateKey(d);
        const dayLabel = d.toLocaleDateString("en-IN", { weekday: "short" });
        const fullLabel = d.toLocaleDateString("en-IN", {
          weekday: "short",
          month: "short",
          day: "numeric",
        });

        const matchingOrders = validOrders.filter((o) => {
          const ordDate = new Date(o.createdAt);
          return !isNaN(ordDate.getTime()) && toDateKey(ordDate) === key;
        });

        buckets.push({
          day: dayLabel,
          fullDay: fullLabel,
          sales: matchingOrders.reduce((sum, o) => sum + o.totalAmount, 0),
          orders: matchingOrders.length,
        });
      }
    } else {
      // Last 30 days grouped into 7 sequential calendar intervals for clean 375px fit
      const totalDays = 30;
      const numBuckets = 7;
      for (let b = 0; b < numBuckets; b++) {
        const daysAgoStart = Math.round(totalDays - 1 - (b * totalDays) / numBuckets);
        const daysAgoEnd = Math.max(
          0,
          Math.round(totalDays - 1 - ((b + 1) * totalDays) / numBuckets) + (b < numBuckets - 1 ? 1 : 0)
        );

        const startD = new Date(now);
        startD.setDate(now.getDate() - daysAgoStart);
        startD.setHours(0, 0, 0, 0);

        const endD = new Date(now);
        endD.setDate(now.getDate() - (b === numBuckets - 1 ? 0 : daysAgoEnd));
        endD.setHours(23, 59, 59, 999);

        const matchingOrders = validOrders.filter((o) => {
          const ordDate = new Date(o.createdAt);
          return !isNaN(ordDate.getTime()) && ordDate >= startD && ordDate <= endD;
        });

        const shortLabel = startD.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        });
        const fullLabel = `${startD.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        })} – ${endD.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
        })}`;

        buckets.push({
          day: shortLabel,
          fullDay: fullLabel,
          sales: matchingOrders.reduce((sum, o) => sum + o.totalAmount, 0),
          orders: matchingOrders.length,
        });
      }
    }

    const periodSales = buckets.reduce((sum, b) => sum + b.sales, 0);
    const periodOrders = buckets.reduce((sum, b) => sum + b.orders, 0);
    const maxBucketSales = Math.max(...buckets.map((b) => b.sales), 0);
    let peakIndex = -1;
    if (maxBucketSales > 0) {
      peakIndex = buckets.findIndex((b) => b.sales === maxBucketSales);
    }

    // Prior period comparison for genuine growth delta
    const windowDays = chartView === "week" ? 7 : 30;
    const prevEnd = new Date(now);
    prevEnd.setDate(now.getDate() - windowDays);
    prevEnd.setHours(23, 59, 59, 999);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevEnd.getDate() - windowDays + 1);
    prevStart.setHours(0, 0, 0, 0);

    const prevPeriodSales = validOrders
      .filter((o) => {
        const ordDate = new Date(o.createdAt);
        return !isNaN(ordDate.getTime()) && ordDate >= prevStart && ordDate <= prevEnd;
      })
      .reduce((sum, o) => sum + o.totalAmount, 0);

    let growthPercent: number | null = null;
    if (prevPeriodSales > 0) {
      growthPercent = ((periodSales - prevPeriodSales) / prevPeriodSales) * 100;
    }

    const avgOrderValue =
      validOrders.length > 0 ? totalOrderVolume / validOrders.length : 0;

    return {
      buckets,
      periodSales,
      periodOrders,
      maxBucketSales,
      peakIndex,
      peakBucket: peakIndex >= 0 ? buckets[peakIndex] : null,
      growthPercent,
      avgOrderValue,
    };
  }, [validOrders, chartView, totalOrderVolume]);

  // Genuine Sales by Category computed from ordered line items & live categories
  const categoryBreakdown = useMemo(() => {
    const productCategoryById = new Map<string, string>();
    const productCategoryByName = new Map<string, string>();
    products.forEach((p) => {
      productCategoryById.set(p.id, p.category);
      productCategoryByName.set(p.name.toLowerCase(), p.category);
    });

    const revenueByCategory = new Map<string, number>();
    let totalCatRevenue = 0;

    validOrders.forEach((order) => {
      order.items.forEach((item) => {
        const catName =
          productCategoryById.get(item.productId) ||
          productCategoryByName.get(item.productName.toLowerCase()) ||
          "Other";
        const amount = Number(item.totalPrice || 0);
        revenueByCategory.set(catName, (revenueByCategory.get(catName) || 0) + amount);
        totalCatRevenue += amount;
      });
    });

    const categoryNames = Array.from(
      new Set([
        ...categories.map((c) => c.name),
        ...Array.from(revenueByCategory.keys()),
      ])
    );

    const items = categoryNames.map((name, idx) => {
      const catMeta = categories.find((c) => c.name === name);
      const rev = revenueByCategory.get(name) || 0;
      const percent =
        totalCatRevenue > 0 ? Math.round((rev / totalCatRevenue) * 100) : 0;
      return {
        name,
        revenue: rev,
        percent,
        productCount: catMeta?.productCount ?? products.filter((p) => p.category === name).length,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      };
    });

    return items
      .sort((a, b) => b.revenue - a.revenue || b.productCount - a.productCount)
      .slice(0, 5);
  }, [validOrders, products, categories]);

  const handleUpdateOrderStatus = async (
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
  };

  const handleSaveProduct = async (productData: any) => {
    const res = await productsService.create(productData);
    const next = [res.data, ...products];
    setProducts(next);
    syncProductsMetrics(next);
  };

  const chartData = chartStats.buckets;
  const effectiveMaxSales = chartStats.maxBucketSales > 0 ? chartStats.maxBucketSales : 1;
  const selectedDay = chartData[selectedDayIdx] ?? chartData[chartData.length - 1];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Header */}
      <AdminHeader
        title="Store Overview"
        subtitle="Welcome back, Store Owner! Here is what's happening at Trendora today."
        onOpenAddProduct={() => setIsAddProductOpen(true)}
      />

      {loadError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-800">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-900">Unable to load live Supabase dashboard metrics</p>
              <p className="text-rose-700 mt-0.5">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold flex items-center gap-1.5 flex-shrink-0 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* KPI Stat Cards Grid (Vertically stacked on mobile, 2x2 on tablet, 4x1 on desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AdminStatCard
          title="Paid Revenue"
          value={isLoading ? "..." : formatPrice(totalSales)}
          subtitle={
            isLoading
              ? "Loading revenue..."
              : `${paidOrders.length} paid • Total volume ${formatCompactPrice(totalOrderVolume)}`
          }
          icon={IndianRupee}
          accent="emerald"
        />

        <AdminStatCard
          title="Total Orders"
          value={isLoading ? "..." : orders.length}
          subtitle={`${pendingOrders} pending • ${deliveredOrders} delivered`}
          icon={ShoppingBag}
          accent="sky"
        />

        <AdminStatCard
          title="Active Products"
          value={isLoading ? "..." : products.length}
          change={
            !isLoading && lowStockProducts.length > 0
              ? { value: `${lowStockProducts.length} Low Stock`, isPositive: false, period: "needs attention" }
              : undefined
          }
          subtitle={!isLoading && lowStockProducts.length === 0 ? "All inventory levels healthy" : undefined}
          icon={Package}
          accent="amber"
        />

        <AdminStatCard
          title="Active Promotions"
          value={isLoading ? "..." : `${activeOffers.length} Active`}
          subtitle={`${totalRedemptions} redemptions across ${offers.length} offers`}
          icon={Percent}
          accent="rose"
        />
      </div>

      {/* Main Charts & Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Sales Performance Chart (2 cols on desktop) */}
        <div className="lg:col-span-2 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between min-w-0 overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 sm:mb-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                  {chartView === "week" ? "Weekly Sales Volume & Trends" : "30-Day Sales Volume & Trends"}
                </h3>
                {chartStats.growthPercent !== null ? (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      chartStats.growthPercent >= 0
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    {chartStats.growthPercent >= 0 ? "+" : ""}
                    {chartStats.growthPercent.toFixed(1)}% vs prior {chartView === "week" ? "7d" : "30d"}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {chartStats.periodOrders} {chartStats.periodOrders === 1 ? "order" : "orders"} in period
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Live order revenue ({formatPrice(chartStats.periodSales)}) excluding cancelled orders
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold w-full sm:w-auto">
              <button
                onClick={() => setChartView("week")}
                className={`flex-1 sm:flex-initial px-3 py-1 rounded-lg transition-all ${
                  chartView === "week"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                7 Days
              </button>
              <button
                onClick={() => setChartView("month")}
                className={`flex-1 sm:flex-initial px-3 py-1 rounded-lg transition-all ${
                  chartView === "month"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                30 Days
              </button>
            </div>
          </div>

          {/* Mobile Interactive Selected-Day Readout */}
          {selectedDay && (
            <div className="sm:hidden mb-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">{selectedDay.fullDay}</span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-emerald-700 font-heading">
                  {formatPrice(selectedDay.sales)}
                </span>
                <span className="text-[11px] text-slate-500">
                  ({selectedDay.orders} {selectedDay.orders === 1 ? "order" : "orders"})
                </span>
              </div>
            </div>
          )}

          {/* Responsive 7-Column Bar Chart (fits cleanly within 375px / 390px / 430px with zero overflow) */}
          <div className="pt-2 sm:pt-4 pb-1 sm:pb-2 w-full">
            <div className="grid grid-cols-7 gap-1.5 sm:gap-3 lg:gap-5 items-end pt-3 sm:pt-7 w-full">
              {chartData.map((d, idx) => {
                const heightPercent =
                  d.sales > 0
                    ? Math.max(6, Math.round((d.sales / effectiveMaxSales) * 100))
                    : 0;
                const isPeak = idx === chartStats.peakIndex;
                const isSelected = idx === selectedDayIdx;

                return (
                  <button
                    key={`${chartView}-${d.day}-${idx}`}
                    type="button"
                    onClick={() => setSelectedDayIdx(idx)}
                    className="relative flex flex-col items-center gap-1.5 sm:gap-2 min-w-0 w-full group focus:outline-none"
                    aria-label={`${d.fullDay}: ${formatPrice(d.sales)}, ${d.orders} orders`}
                  >
                    {/* Desktop Hover tooltip (absolute so it never expands column width) */}
                    <div className="hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 left-1/2 -translate-x-1/2 z-10 bg-slate-900 text-white text-[10px] py-1 px-2 rounded-lg font-semibold shadow-lg whitespace-nowrap">
                      {formatPrice(d.sales)} ({d.orders} {d.orders === 1 ? "order" : "orders"})
                    </div>

                    {/* Compact value label on mobile */}
                    <span
                      className={`sm:hidden text-[9px] font-bold tabular-nums leading-none truncate max-w-full ${
                        isSelected
                          ? "text-emerald-700"
                          : "text-slate-500"
                      }`}
                    >
                      {d.sales >= 1000
                        ? `₹${(d.sales / 1000).toFixed(1)}k`
                        : formatCompactPrice(d.sales)}
                    </span>

                    {/* Bar Track */}
                    <div
                      className={`w-full bg-slate-100 rounded-t-lg sm:rounded-t-xl h-36 sm:h-44 flex items-end p-0.5 sm:p-1 relative overflow-hidden transition-all ${
                        isSelected ? "ring-1 sm:ring-0 ring-emerald-400/70 bg-emerald-50/40 sm:bg-slate-100" : ""
                      }`}
                    >
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full rounded-t-md sm:rounded-t-lg transition-all duration-500 ${
                          isPeak || isSelected
                            ? "bg-gradient-to-t from-emerald-500 to-teal-400 shadow-sm sm:shadow-md"
                            : "bg-gradient-to-t from-slate-800 to-slate-600 group-hover:from-emerald-400 group-hover:to-teal-300"
                        }`}
                      />
                    </div>

                    {/* Day / Date Label */}
                    <span
                      className={`text-[10px] sm:text-xs font-semibold leading-none truncate max-w-full ${
                        isSelected
                          ? "text-slate-900 font-bold"
                          : "text-slate-500 group-hover:text-slate-900"
                      }`}
                    >
                      {d.day}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3.5 sm:pt-4 mt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0" />
              <span>
                {chartStats.peakBucket
                  ? `Highest Peak: ${chartStats.peakBucket.fullDay} (${formatPrice(chartStats.peakBucket.sales)})`
                  : "No orders recorded in this period"}
              </span>
            </div>
            <span className="font-semibold text-slate-700">
              Average Order Value: {formatPrice(chartStats.avgOrderValue)}
            </span>
          </div>
        </div>

        {/* Category Share & Low Stock Card (1 col) */}
        <div className="space-y-4 sm:space-y-6">
          {/* Category Distribution */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-sm">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading mb-1">
              Sales by Category
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 mb-3.5 sm:mb-4">
              Live revenue share across store categories
            </p>

            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">
                No categories configured yet.
              </p>
            ) : (
              <div className="space-y-3 sm:space-y-3.5">
                {categoryBreakdown.map((c) => (
                  <div key={c.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold gap-2">
                      <span className="text-slate-700 truncate">{c.name}</span>
                      <span className="text-slate-900 flex-shrink-0">
                        {c.percent}%
                        <span className="text-[10px] text-slate-400 font-normal ml-1">
                          ({formatCompactPrice(c.revenue)})
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${c.color}`}
                        style={{ width: `${c.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low Stock Alert Box */}
          <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800 flex-shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                  Inventory Attention
                </h4>
                <p className="text-xs text-amber-800 mt-1">
                  {lowStockProducts.length} items are running low or out of stock.
                </p>
                <Link
                  href="/admin/products"
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 hover:text-amber-950 mt-2.5 underline"
                >
                  Manage inventory <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
              Recent Customer Orders
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
              Live orders placed on Trendora Kids Hub
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-colors"
          >
            <span>View All Orders</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {orders.length === 0 && !isLoading ? (
          <div className="py-10 px-4 text-center text-xs text-slate-400">
            No customer orders have been placed yet.
          </div>
        ) : (
          <>
            {/* Mobile Compact Order Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {orders.slice(0, 5).map((order) => (
                <div key={order.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-slate-900 font-heading text-sm">
                        #{order.orderNumber}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        • {order.items.length} {order.items.length === 1 ? "item" : "items"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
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
                        variant={
                          order.status === "delivered"
                            ? "emerald"
                            : order.status === "shipped"
                            ? "indigo"
                            : order.status === "processing"
                            ? "sky"
                            : order.status === "cancelled"
                            ? "rose"
                            : "amber"
                        }
                        size="sm"
                        dot
                      >
                        {order.status.toUpperCase()}
                      </AdminBadge>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {order.customerName}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {order.customerEmail}
                      </p>
                    </div>
                    <span className="font-bold text-slate-900 font-heading text-base flex-shrink-0">
                      {formatPrice(order.totalAmount)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold transition-colors"
                  >
                    View Details
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop Orders Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                  <tr>
                    <th className="py-3.5 px-4 lg:px-6">Order ID</th>
                    <th className="py-3.5 px-4 lg:px-6">Customer</th>
                    <th className="py-3.5 px-4 lg:px-6">Items</th>
                    <th className="py-3.5 px-4 lg:px-6">Total Amount</th>
                    <th className="py-3.5 px-4 lg:px-6">Payment</th>
                    <th className="py-3.5 px-4 lg:px-6">Fulfillment</th>
                    <th className="py-3.5 px-4 lg:px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {orders.slice(0, 5).map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-4 lg:px-6 font-bold text-slate-900 font-heading whitespace-nowrap">
                        #{order.orderNumber}
                      </td>
                      <td className="py-4 px-4 lg:px-6">
                        <p className="font-semibold text-slate-900">{order.customerName}</p>
                        <p className="text-[11px] text-slate-400">{order.customerEmail}</p>
                      </td>
                      <td className="py-4 px-4 lg:px-6 whitespace-nowrap">
                        <span className="text-slate-600">
                          {order.items.length} {order.items.length === 1 ? "item" : "items"}
                        </span>
                      </td>
                      <td className="py-4 px-4 lg:px-6 font-bold text-slate-900 font-heading text-sm whitespace-nowrap">
                        {formatPrice(order.totalAmount)}
                      </td>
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
                      <td className="py-4 px-4 lg:px-6 whitespace-nowrap">
                        <AdminBadge
                          variant={
                            order.status === "delivered"
                              ? "emerald"
                              : order.status === "shipped"
                              ? "indigo"
                              : order.status === "processing"
                              ? "sky"
                              : order.status === "cancelled"
                              ? "rose"
                              : "amber"
                          }
                          size="sm"
                          dot
                        >
                          {order.status.toUpperCase()}
                        </AdminBadge>
                      </td>
                      <td className="py-4 px-4 lg:px-6 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition-colors"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Order Details Drawer / Modal */}
      {selectedOrder && (
        <OrderDetailsModal
          isOpen={Boolean(selectedOrder)}
          onClose={() => setSelectedOrder(null)}
          order={selectedOrder}
          onUpdateStatus={handleUpdateOrderStatus}
        />
      )}

      {/* Add Product Modal */}
      <ProductFormModal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        onSave={handleSaveProduct}
      />
    </div>
  );
}

