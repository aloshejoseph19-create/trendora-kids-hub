"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Percent,
  LayoutTemplate,
  Settings,
  ExternalLink,
  LogOut,
  ChevronRight,
  X,
  Menu,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { useAdminNav } from "@/components/admin/AdminNavContext";

interface AdminSidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  onMobileOpen?: () => void;
  pendingOrdersCount?: number;
  lowStockCount?: number;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeVariant?: "amber" | "rose" | "emerald";
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isMobileOpen,
  onMobileClose,
  onMobileOpen,
  pendingOrdersCount = 2,
  lowStockCount = 3,
}) => {
  const pathname = usePathname();
  const { user, logout } = useAdminAuth();
  const navCtx = useAdminNav();

  const resolvedMobileOpen = isMobileOpen ?? navCtx.isMobileSidebarOpen;
  const handleClose = onMobileClose ?? navCtx.closeMobileSidebar;
  const handleOpen = onMobileOpen ?? navCtx.openMobileSidebar;

  const navItems: NavItem[] = [
    {
      label: "Overview",
      href: "/admin",
      icon: LayoutDashboard,
    },
    {
      label: "Products",
      href: "/admin/products",
      icon: Package,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      badgeVariant: "rose",
    },
    {
      label: "Categories",
      href: "/admin/categories",
      icon: FolderTree,
    },
    {
      label: "Orders",
      href: "/admin/orders",
      icon: ShoppingBag,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      badgeVariant: "amber",
    },
    {
      label: "Offers & Deals",
      href: "/admin/offers",
      icon: Percent,
    },
    {
      label: "Homepage",
      href: "/admin/homepage",
      icon: LayoutTemplate,
    },
    {
      label: "Settings",
      href: "/admin/settings",
      icon: Settings,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <Link
          href="/admin"
          onClick={handleClose}
          className="group flex items-center gap-2.5 transition-transform duration-200 hover:scale-102"
        >
          <img
            src="/logo.png"
            alt="Trendora Admin"
            className="h-8 w-auto object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "/logo-icon.png";
            }}
          />
          <div className="flex flex-col select-none">
            <div className="flex items-center gap-1.5">
              <span className="font-logo font-black text-sm tracking-[0.04em] leading-none">
                <span className="text-[#DB0416]">TREND</span>
                <span className="text-[#FABD1B]">O</span>
                <span className="text-[#DB0416]">RA</span>
              </span>
              <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider rounded bg-amber-50 text-amber-800 border border-amber-200">
                Admin
              </span>
            </div>
            <span className="text-[8px] font-heading font-extrabold uppercase tracking-[0.2em] text-slate-500 mt-0.5 leading-none">
              Kids Hub Dashboard
            </span>
          </div>
        </Link>

        {/* Mobile close button */}
        <button
          onClick={handleClose}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Management
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={handleClose}
              className={`group flex items-center justify-between px-3 py-3 lg:py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                isActive
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive
                      ? "text-brand-yellow"
                      : "text-slate-400 group-hover:text-slate-700"
                  }`}
                />
                <span>{item.label}</span>
              </div>

              {item.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : item.badgeVariant === "rose"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-100">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Quick Links
          </p>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleClose}
            className="flex items-center justify-between px-3 py-2.5 lg:py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-brand-blue hover:bg-blue-50/50 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <ExternalLink className="w-4 h-4 text-slate-400" />
              <span>Live Storefront</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </Link>
        </div>
      </div>

      {/* Admin User Profile & Logout */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50">
        <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-rose-400 flex items-center justify-center text-white font-bold text-xs uppercase shadow-xs flex-shrink-0">
              {user?.name?.[0] || "T"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                {user?.name || "Trendora Admin"}
              </p>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                {user?.role || "Store Owner"}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign Out"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const isSecondaryRouteActive =
    pathname.startsWith("/admin/offers") ||
    pathname.startsWith("/admin/homepage") ||
    pathname.startsWith("/admin/settings");

  const mobileDockTabs = [
    {
      label: "Overview",
      href: "/admin",
      icon: LayoutDashboard,
      isActive: pathname === "/admin",
    },
    {
      label: "Orders",
      href: "/admin/orders",
      icon: ShoppingBag,
      isActive: pathname.startsWith("/admin/orders"),
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      badgeTone: "bg-amber-500",
    },
    {
      label: "Products",
      href: "/admin/products",
      icon: Package,
      isActive: pathname.startsWith("/admin/products"),
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      badgeTone: "bg-rose-500",
    },
    {
      label: "Categories",
      href: "/admin/categories",
      icon: FolderTree,
      isActive: pathname.startsWith("/admin/categories"),
    },
  ];

  return (
    <>
      {/* Desktop Sidebar (Pinned) */}
      <aside className="hidden lg:block w-64 h-screen sticky top-0 flex-shrink-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Bottom Navigation Dock (Replaces persistent sidebar on < lg viewports) */}
      <nav
        aria-label="Mobile admin navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_-4px_rgba(15,23,42,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {mobileDockTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl transition-colors min-w-0 ${
                  tab.isActive
                    ? "text-slate-900"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {tab.isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-slate-900" />
                )}
                <div className="relative">
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      tab.isActive ? "text-slate-900" : "text-slate-400"
                    }`}
                  />
                  {tab.badge !== undefined && (
                    <span
                      className={`absolute -top-1 -right-2 min-w-[14px] h-[14px] px-1 rounded-full ${tab.badgeTone} text-white text-[9px] font-bold flex items-center justify-center leading-none`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[10px] leading-none truncate max-w-full px-1 ${
                    tab.isActive ? "font-bold text-slate-900" : "font-medium"
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}

          {/* More / Full Drawer Trigger */}
          <button
            type="button"
            onClick={handleOpen}
            className={`relative flex flex-col items-center justify-center gap-1 rounded-xl transition-colors min-w-0 ${
              isSecondaryRouteActive || resolvedMobileOpen
                ? "text-slate-900"
                : "text-slate-500 hover:text-slate-800"
            }`}
            aria-label="Open full navigation menu"
          >
            {isSecondaryRouteActive && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-slate-900" />
            )}
            <Menu
              className={`w-[18px] h-[18px] ${
                isSecondaryRouteActive || resolvedMobileOpen
                  ? "text-slate-900"
                  : "text-slate-400"
              }`}
            />
            <span
              className={`text-[10px] leading-none ${
                isSecondaryRouteActive || resolvedMobileOpen
                  ? "font-bold text-slate-900"
                  : "font-medium"
              }`}
            >
              More
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile Drawer (Full Navigation Menu for Offers, Homepage, Settings & Account) */}
      {resolvedMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={handleClose}
          />
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10 animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

