import React from "react";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

export type PastelAccent = "emerald" | "amber" | "rose" | "sky" | "indigo" | "purple";

interface AdminStatCardProps {
  title: string;
  value: string | number;
  change?: {
    value: string;
    isPositive: boolean;
    period?: string;
  };
  subtitle?: string;
  icon: LucideIcon;
  accent: PastelAccent;
}

const ACCENT_STYLES: Record<
  PastelAccent,
  {
    bgBadge: string;
    textBadge: string;
    border: string;
    lightBg: string;
    iconColor: string;
  }
> = {
  emerald: {
    bgBadge: "bg-emerald-50",
    textBadge: "text-emerald-700",
    border: "border-emerald-100",
    lightBg: "bg-emerald-50/50",
    iconColor: "text-emerald-600",
  },
  amber: {
    bgBadge: "bg-amber-50",
    textBadge: "text-amber-800",
    border: "border-amber-100",
    lightBg: "bg-amber-50/50",
    iconColor: "text-amber-600",
  },
  rose: {
    bgBadge: "bg-rose-50",
    textBadge: "text-rose-700",
    border: "border-rose-100",
    lightBg: "bg-rose-50/50",
    iconColor: "text-rose-600",
  },
  sky: {
    bgBadge: "bg-sky-50",
    textBadge: "text-sky-700",
    border: "border-sky-100",
    lightBg: "bg-sky-50/50",
    iconColor: "text-sky-600",
  },
  indigo: {
    bgBadge: "bg-indigo-50",
    textBadge: "text-indigo-700",
    border: "border-indigo-100",
    lightBg: "bg-indigo-50/50",
    iconColor: "text-indigo-600",
  },
  purple: {
    bgBadge: "bg-purple-50",
    textBadge: "text-purple-700",
    border: "border-purple-100",
    lightBg: "bg-purple-50/50",
    iconColor: "text-purple-600",
  },
};

export const AdminStatCard: React.FC<AdminStatCardProps> = ({
  title,
  value,
  change,
  subtitle,
  icon: Icon,
  accent,
}) => {
  const styles = ACCENT_STYLES[accent];

  return (
    <div className="bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500 truncate">
            {title}
          </p>
          <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 mt-1 font-heading truncate">
            {value}
          </h3>
        </div>
        <div
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${styles.bgBadge} ${styles.border} border`}
        >
          <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${styles.iconColor}`} />
        </div>
      </div>

      <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] sm:text-xs">
        {change ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full font-semibold ${
                change.isPositive
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-rose-50 text-rose-700 border border-rose-200"
              }`}
            >
              {change.isPositive ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {change.value}
            </span>
            <span className="text-slate-400">
              {change.period || "vs last month"}
            </span>
          </div>
        ) : (
          <span className="text-slate-400">{subtitle || ""}</span>
        )}
      </div>
    </div>
  );
};

