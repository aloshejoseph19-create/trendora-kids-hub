"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Database, ShieldCheck, AlertCircle, ArrowUpRight } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export const SupabaseStatusBadge: React.FC = () => {
  const [showTooltip, setShowTooltip] = useState(false);
  const isConnected = isSupabaseConfigured();

  return (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setShowTooltip(!showTooltip)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all duration-200 border ${
          isConnected
            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
            : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
        }`}
      >
        <span
          className={`w-2 h-2 rounded-full ${
            isConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
          }`}
        />
        <Database className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">
          {isConnected ? "Supabase Cloud: Live" : "Sandbox Preview"}
        </span>
        <span className="sm:hidden">
          {isConnected ? "Live" : "Sandbox"}
        </span>
      </button>

      {/* Popover / Tooltip */}
      {showTooltip && (
        <>
          <div
            className="fixed inset-0 z-40 sm:hidden"
            onClick={() => setShowTooltip(false)}
          />
          <div className="fixed inset-x-3 top-14 sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-72 p-3 bg-white rounded-xl shadow-xl border border-slate-200 text-xs text-slate-700 z-50">
            <div className="flex items-start gap-2 mb-2">
              {isConnected ? (
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold text-slate-900">
                  {isConnected ? "Supabase Connected" : "Local UI Preview Mode"}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {isConnected
                    ? "Changes are securely saved to your PostgreSQL Supabase database with RLS policies enabled."
                    : "Changes are kept in memory for this session. Connect your Supabase project in Settings for permanent cloud persistence."}
                </p>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-medium">PostgreSQL & RLS</span>
              <Link
                href="/admin/settings"
                onClick={() => setShowTooltip(false)}
                className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-0.5"
              >
                Configure in Settings <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

