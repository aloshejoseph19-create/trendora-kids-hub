"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AdminAuthProvider, useAdminAuth } from "@/context/AdminAuthContext";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminNavProvider, useAdminNav } from "@/components/admin/AdminNavContext";

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoading, isAuthenticated } = useAdminAuth();
  const {
    isMobileSidebarOpen,
    openMobileSidebar,
    closeMobileSidebar,
    pendingOrdersCount,
    lowStockCount,
    refreshMetrics,
    resetMetrics,
  } = useAdminNav();

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !isLoginPage) {
      resetMetrics();
      const target =
        pathname && pathname.startsWith("/admin")
          ? `/admin/login?redirect=${encodeURIComponent(pathname)}`
          : "/admin/login";
      router.replace(target);
      return;
    }

    if (isAuthenticated && !isLoginPage) {
      refreshMetrics();
    } else if (!isAuthenticated) {
      resetMetrics();
    }
  }, [isLoading, isAuthenticated, isLoginPage, pathname, refreshMetrics, resetMetrics, router]);

  // Login page gets a clean standalone canvas
  if (isLoginPage) {
    return (
      <div className="admin-root min-h-screen bg-slate-50 font-body text-slate-900 antialiased">
        <style jsx global>{`
          /* Hide customer-facing WhatsApp button in admin area */
          a[aria-label="Chat with us on WhatsApp"] {
            display: none !important;
          }
        `}</style>
        {children}
      </div>
    );
  }

  // Auth Loading Screen
  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center animate-bounce mb-3">
          <img src="/logo-icon.png" alt="Trendora" className="h-6 w-auto" onError={(e) => { (e.target as any).src = "/logo.png"; }} />
        </div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500 font-heading">
          Loading Trendora Admin Hub...
        </p>
      </div>
    );
  }

  // Not authenticated yet (redirecting)
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="admin-root min-h-screen bg-[#F8FAFC] font-body text-slate-900 antialiased flex flex-col lg:flex-row overflow-x-clip">
      <style jsx global>{`
        /* Hide customer-facing WhatsApp floating button on admin dashboard */
        a[aria-label="Chat with us on WhatsApp"] {
          display: none !important;
        }
      `}</style>

      {/* Sidebar & Mobile Navigation System */}
      <AdminSidebar
        isMobileOpen={isMobileSidebarOpen}
        onMobileClose={closeMobileSidebar}
        onMobileOpen={openMobileSidebar}
        pendingOrdersCount={pendingOrdersCount}
        lowStockCount={lowStockCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Admin Footer */}
        <footer className="py-4 px-4 sm:px-6 border-t border-slate-200/60 bg-white/50 text-center text-xs text-slate-400">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>Trendora Kids Hub • Admin Control Center</span>
            <span>Architecture ready for PostgreSQL & Supabase</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminAuthProvider>
      <AdminNavProvider>
        <AdminLayoutInner>{children}</AdminLayoutInner>
      </AdminNavProvider>
    </AdminAuthProvider>
  );
}

