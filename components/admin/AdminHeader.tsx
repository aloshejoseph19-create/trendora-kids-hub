"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Menu,
  Search,
  Bell,
  ExternalLink,
  Plus,
  Check,
  ShoppingBag,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { SupabaseStatusBadge } from "./SupabaseStatusBadge";
import { useAdminNav } from "./AdminNavContext";

interface AdminHeaderProps {
  onOpenMobileSidebar?: () => void;
  onOpenAddProduct?: () => void;
  title: string;
  subtitle?: string;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  onOpenMobileSidebar,
  onOpenAddProduct,
  title,
  subtitle,
}) => {
  const { openMobileSidebar, notifications } = useAdminNav();
  const [showNotifications, setShowNotifications] = useState(false);
  const [dismissedCount, setDismissedCount] = useState(false);

  const unreadNotifications = dismissedCount ? 0 : notifications.length;

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 -mx-3 -mt-3 sm:-mx-6 sm:-mt-6 lg:mx-0 lg:mt-0 px-3 sm:px-6 py-2.5 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
      {/* Left: Mobile hamburger & Page Title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => {
            openMobileSidebar();
            onOpenMobileSidebar?.();
          }}
          className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors flex-shrink-0"
          aria-label="Open navigation sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-sm sm:text-lg font-bold text-slate-900 font-heading leading-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden sm:block text-xs text-slate-500 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
        {/* Supabase Connection Status Pill */}
        <SupabaseStatusBadge />

        {/* Live Storefront Button */}
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
        >
          <span>Storefront</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
        </Link>

        {/* Quick Add Product Button */}
        {onOpenAddProduct && (
          <button
            type="button"
            onClick={onOpenAddProduct}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
            aria-label="Add Product"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add Product</span>
          </button>
        )}

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setDismissedCount(true);
            }}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors relative"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            )}
          </button>

          {showNotifications && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowNotifications(false)}
              />
              <div className="fixed inset-x-3 top-14 sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">
                    Store Notifications
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    Live store alerts
                  </span>
                </div>

                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-slate-400">
                      No active pending orders or low-stock alerts.
                    </div>
                  ) : (
                    notifications.map((n) => {
                      const NIcon = n.type === "order" ? ShoppingBag : AlertTriangle;
                      const iconColor =
                        n.type === "order"
                          ? "text-emerald-600 bg-emerald-50"
                          : "text-amber-600 bg-amber-50";
                      return (
                        <Link
                          key={n.id}
                          href={n.href}
                          onClick={() => setShowNotifications(false)}
                          className="px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 cursor-pointer"
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${iconColor}`}
                          >
                            <NIcon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-800 leading-tight">
                              {n.title}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {n.subtitle}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1">
                              {n.time}
                            </p>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>

                <div className="px-4 pt-2 pb-1 border-t border-slate-100 text-center">
                  <Link
                    href="/admin/orders"
                    onClick={() => setShowNotifications(false)}
                    className="text-[11px] font-semibold text-brand-blue hover:underline"
                  >
                    View all customer orders
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

