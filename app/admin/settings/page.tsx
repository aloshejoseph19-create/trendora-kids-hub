"use client";

import React, { useState, useEffect } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminBadge } from "@/components/admin/AdminBadge";
import { settingsService } from "@/lib/services/settingsService";
import { StoreSettings } from "@/lib/services/adminData";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/client";
import { useAdminAuth } from "@/context/AdminAuthContext";
import { CURRENCY_SYMBOL } from "@/lib/utils/format";
import {
  Settings,
  Store,
  Truck,
  Database,
  ShieldCheck,
  Key,
  Copy,
  Check,
  Save,
  CheckCircle2,
  ExternalLink,
  AlertCircle,
  FileCode,
  Lock,
} from "lucide-react";

export default function AdminSettingsPage() {
  const { user, logout } = useAdminAuth();
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);

  const supabaseConfig = getSupabaseConfig();
  const isConnected = isSupabaseConfigured();

  // Form Fields
  const [storeName, setStoreName] = useState("");
  const [storeTagline, setStoreTagline] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [supportPhone, setSupportPhone] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [currencySymbol, setCurrencySymbol] = useState(CURRENCY_SYMBOL);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number | string>(999);
  const [standardShippingRate, setStandardShippingRate] = useState<number | string>(99);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadSettings = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await settingsService.getSettings();
      setSettings(res.data);
      setStoreName(res.data.storeName);
      setStoreTagline(res.data.storeTagline);
      setSupportEmail(res.data.supportEmail);
      setSupportPhone(res.data.supportPhone);
      setWhatsappNumber(res.data.whatsappNumber);
      setCurrencySymbol(res.data.currencySymbol || CURRENCY_SYMBOL);
      setFreeShippingThreshold(res.data.freeShippingThreshold);
      setStandardShippingRate(res.data.standardShippingRate);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load store settings from Supabase.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSaveStoreProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadError(null);

    const trimmedName = storeName.trim();
    const trimmedEmail = supportEmail.trim();
    const numericThreshold = Number(freeShippingThreshold);
    const numericRate = Number(standardShippingRate);

    if (!trimmedName || trimmedName.length < 2) {
      setLoadError("Store name must be at least 2 characters.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setLoadError("Please enter a valid customer support email address.");
      return;
    }
    if (!Number.isFinite(numericThreshold) || numericThreshold < 0) {
      setLoadError("Free shipping threshold must be ₹0 or more.");
      return;
    }
    if (!Number.isFinite(numericRate) || numericRate < 0) {
      setLoadError("Standard shipping rate must be ₹0 or more.");
      return;
    }

    try {
      setIsSaving(true);
      await settingsService.updateSettings({
        storeName: trimmedName,
        storeTagline: storeTagline.trim(),
        supportEmail: trimmedEmail,
        supportPhone: supportPhone.trim(),
        whatsappNumber: whatsappNumber.trim(),
        currencySymbol: currencySymbol.trim() || CURRENCY_SYMBOL,
        freeShippingThreshold: numericThreshold,
        standardShippingRate: numericRate,
      });
      showToast("Store profile & preferences saved successfully!");
    } catch (err: any) {
      setLoadError(err?.message || "Failed to save store settings.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopySchema = async () => {
    try {
      const res = await fetch("/lib/supabase/schema.sql");
      const text = await res.text();
      navigator.clipboard.writeText(text);
      setCopiedSchema(true);
      showToast("Supabase PostgreSQL SQL Schema copied to clipboard!");
      setTimeout(() => setCopiedSchema(false), 2500);
    } catch {
      // Fallback
      navigator.clipboard.writeText("-- See lib/supabase/schema.sql in repository root.");
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2500);
    }
  };

  const sampleEnvText = `# Client-safe Supabase credentials
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...your-anon-key

# Server-only key (NEVER expose to frontend!)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...your-service-role-key`;

  const handleCopyEnv = () => {
    navigator.clipboard.writeText(sampleEnvText);
    setCopiedEnv(true);
    showToast("Environment variables template copied!");
    setTimeout(() => setCopiedEnv(false), 2000);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <AdminHeader
        title="Settings & Cloud Architecture"
        subtitle="Configure store information, shipping policies, and connect your Supabase database."
      />

      {/* Toast */}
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
            onClick={loadSettings}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* 1. Supabase Cloud Integration Hub (Top Highlight) */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 flex-shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                  Supabase Cloud Database & Storage
                </h3>
                <AdminBadge
                  variant={isConnected ? "emerald" : "amber"}
                  size="sm"
                  dot
                >
                  {isConnected ? "Cloud Connected" : "Local UI Preview"}
                </AdminBadge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isConnected
                  ? "Connected to active Supabase project with Row Level Security."
                  : "Currently running in local preview mode. Changes are saved in memory for this session."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleCopySchema}
              className="flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              {copiedSchema ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <FileCode className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>Copy SQL Migration</span>
            </button>
            <a
              href="https://supabase.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <span>Supabase Dashboard</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Security & Configuration Notice */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 pt-1">
          {/* Instructions Box */}
          <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs text-slate-600 space-y-2">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              How to Connect Supabase in 3 Steps:
            </h4>
            <ol className="list-decimal pl-4 space-y-1.5 text-slate-600 leading-relaxed">
              <li>
                Create a free project at <strong className="text-slate-800">supabase.com</strong>.
              </li>
              <li>
                Open the <strong className="text-slate-800">SQL Editor</strong>, click &ldquo;Copy SQL Migration&rdquo; above and paste it. Run to generate all 8 tables, indexes, and RLS security policies.
              </li>
              <li>
                Add your project keys to <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-900 font-mono">.env.local</code>.
              </li>
            </ol>
          </div>

          {/* Security Rules Box */}
          <div className="p-3.5 sm:p-4 bg-amber-50/60 border border-amber-200/70 rounded-2xl text-xs text-amber-900 space-y-2">
            <h4 className="font-bold text-amber-950 flex items-center gap-1.5 uppercase text-[11px] tracking-wider">
              <Lock className="w-4 h-4 text-amber-700 flex-shrink-0" />
              Production Security Rules Enforced:
            </h4>
            <ul className="list-disc pl-4 space-y-1.5 text-amber-800 leading-relaxed">
              <li>
                <strong>Row Level Security (RLS)</strong> is strictly enabled on all tables.
              </li>
              <li>
                Only the safe public anon key is read in client code.
              </li>
              <li>
                <strong>SUPABASE_SERVICE_ROLE_KEY</strong> is kept strictly server-side and never exposed to browser bundles.
              </li>
            </ul>
          </div>
        </div>

        {/* Env Variables Preview */}
        <div className="p-3.5 bg-slate-900 text-slate-200 rounded-2xl text-xs font-mono min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-sans font-semibold">
              .env.local Template
            </span>
            <button
              type="button"
              onClick={handleCopyEnv}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-[10px] text-slate-300 flex items-center gap-1 flex-shrink-0"
            >
              {copiedEnv ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>Copy Template</span>
            </button>
          </div>
          <pre className="overflow-x-auto text-[11px] sm:text-xs">{sampleEnvText}</pre>
        </div>
      </div>

      {/* 2. Store Profile & Contact Settings */}
      <form onSubmit={handleSaveStoreProfile} className="space-y-4 sm:space-y-6">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-4 sm:space-y-5">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
            <Store className="w-5 h-5 text-brand-blue flex-shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                Store Profile & Brand Information
              </h3>
              <p className="text-xs text-slate-500">
                General brand identity, support contact details and currency settings.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Store Name
              </label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Tagline
              </label>
              <input
                type="text"
                value={storeTagline}
                onChange={(e) => setStoreTagline(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Customer Support Email
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Owner WhatsApp Number (for floating button & orders)
              </label>
              <input
                type="text"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Currency Symbol
              </label>
              <input
                type="text"
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* 3. Shipping & Delivery Preferences */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-4 sm:space-y-5">
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
            <Truck className="w-5 h-5 text-brand-coral flex-shrink-0" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                Shipping & Fulfillment Policies
              </h3>
              <p className="text-xs text-slate-500">
                Thresholds for free customer shipping and default domestic shipping rates.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Free Shipping Threshold (₹)
              </label>
              <input
                type="number"
                min="0"
                value={freeShippingThreshold}
                onChange={(e) => setFreeShippingThreshold(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Cart amounts above this qualify automatically for free standard shipping.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Standard Shipping Rate (₹)
              </label>
              <input
                type="number"
                min="0"
                value={standardShippingRate}
                onChange={(e) => setStandardShippingRate(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Charged when total order value is below the free shipping threshold.
              </p>
            </div>
          </div>
        </div>

        {/* 4. Active Admin Account */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 font-bold font-heading flex-shrink-0">
              {user?.name?.[0] || "T"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                Logged in as {user?.email || "admin@trendora.com"}
              </p>
              <p className="text-[11px] text-slate-500">
                Role: <span className="font-semibold text-slate-700 capitalize">{user?.role || "Store Owner"}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full sm:w-auto justify-center px-4 py-2 border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
          >
            Sign Out of Admin Hub
          </button>
        </div>

        {/* Save Bar */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="w-full sm:w-auto justify-center px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm hover:shadow flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>Save Store Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}

