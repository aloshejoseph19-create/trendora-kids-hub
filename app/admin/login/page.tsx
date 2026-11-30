"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  KeyRound,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, isSupabaseAuth } = useAdminAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [redirectTo, setRedirectTo] = useState("/admin");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errParam = params.get("error");
    const nextRedirect = params.get("redirect");

    if (errParam === "unauthorized") {
      setError("Access Denied: Your account does not have admin privileges in Trendora Admin Hub.");
    } else if (errParam === "unconfigured") {
      setError("Admin authentication requires configured Supabase credentials.");
    }

    if (
      nextRedirect &&
      nextRedirect.startsWith("/admin") &&
      !nextRedirect.startsWith("//") &&
      nextRedirect !== "/admin/login"
    ) {
      setRedirectTo(nextRedirect);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    const result = await login(email, password);

    if (result.success) {
      router.replace(redirectTo);
    } else {
      setError(result.error || "Authentication failed.");
      setIsSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail("admin@trendora.com");
    setPassword("Trendora2026!");
    setError("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-white to-amber-50/30">
      <div className="w-full max-w-md">
        {/* Brand Card */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-10 shadow-xl shadow-slate-200/50 border border-slate-200/80">
          {/* Logo & Heading */}
          <div className="text-center mb-6 sm:mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 mb-4 group transition-transform hover:scale-105"
            >
              <img
                src="/logo.png"
                alt="Trendora"
                className="h-10 w-auto object-contain mx-auto"
                onError={(e) => {
                  (e.target as any).src = "/logo-icon.png";
                }}
              />
              <div className="flex flex-col text-left select-none">
                <span className="font-logo font-black text-lg tracking-[0.04em] leading-none">
                  <span className="text-[#DB0416]">TREND</span>
                  <span className="text-[#FABD1B]">O</span>
                  <span className="text-[#DB0416]">RA</span>
                </span>
                <span className="text-[9px] font-heading font-extrabold uppercase tracking-[0.2em] text-slate-800 mt-[1.5px] leading-none">
                  kids hub
                </span>
              </div>
            </Link>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-2">
              <KeyRound className="w-3.5 h-3.5" />
              <span>Admin Management Hub</span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 font-heading">
              Store Owner Sign In
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Secure access for inventory, orders, discounts & homepage.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-2.5 text-xs text-rose-700 animate-in fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="admin@trendora.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Helper Button (Only shown in non-Supabase local preview mode) */}
          {!isSupabaseAuth && (
            <div className="mt-6 pt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="w-full py-2 px-3 bg-amber-50 hover:bg-amber-100/80 border border-amber-200 text-amber-900 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Fill Demo Credentials (1-Click)</span>
              </button>
            </div>
          )}

          {/* Security & Architecture Badge */}
          <div className="mt-6 p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>
              {isSupabaseAuth
                ? "Secured via Supabase Auth with PostgreSQL Row-Level Security policies."
                : "Protected route. Architecture ready for Supabase Auth & PostgreSQL RLS."}
            </span>
          </div>

          <div className="mt-4 text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-400 hover:text-slate-700 transition-colors"
            >
              ← Back to customer storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

