"use client";

import React, { useState, useEffect } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminBadge } from "@/components/admin/AdminBadge";
import { AdminModal } from "@/components/admin/AdminModal";
import { offersService } from "@/lib/services/offersService";
import { AdminOffer } from "@/lib/services/adminData";
import { CURRENCY_SYMBOL, formatPrice } from "@/lib/utils/format";
import {
  Percent,
  Plus,
  Edit2,
  Tag,
  Copy,
  Calendar,
  Sparkles,
  Trash2,
  CheckCircle2,
  Clock,
  Check,
  AlertCircle,
} from "lucide-react";

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<AdminOffer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<AdminOffer | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState<number | string>(15);
  const [minPurchase, setMinPurchase] = useState<number | string>(499);
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [usageLimit, setUsageLimit] = useState<number | string>(200);
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState("");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadOffers = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await offersService.getAll();
      setOffers(res.data);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load promotional offers from Supabase.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const handleCopyCode = (codeStr: string) => {
    navigator.clipboard.writeText(codeStr);
    setCopiedCode(codeStr);
    showToast(`Coupon "${codeStr}" copied to clipboard!`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const generateRandomCode = () => {
    const prefixes = ["KIDS", "ORGANIC", "TREND", "BLOOM", "TOTS"];
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomNum = Math.floor(10 + Math.random() * 80);
    setCode(`${randomPrefix}${randomNum}`);
  };

  const handleToggleActive = async (offer: AdminOffer) => {
    try {
      setLoadError(null);
      const res = await offersService.toggleActive(offer.id, !offer.isActive);
      setOffers((prev) => prev.map((o) => (o.id === offer.id ? res.data : o)));
      showToast(`Offer "${res.data.code}" ${res.data.isActive ? "activated" : "paused"}.`);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to update promotion status.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setLoadError(null);
      await offersService.delete(id);
      setOffers((prev) => prev.filter((o) => o.id !== id));
      showToast("Offer deleted successfully.");
    } catch (err: any) {
      setLoadError(err?.message || "Failed to delete promotional offer.");
    }
  };

  const openCreateModal = () => {
    setEditingOffer(null);
    setTitle("");
    setCode("SPRING20");
    setDiscountType("percentage");
    setDiscountValue(20);
    setMinPurchase(499);
    setStartDate(new Date().toISOString().split("T")[0]);
    setEndDate(
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
    );
    setUsageLimit(200);
    setIsActive(true);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (offer: AdminOffer) => {
    setEditingOffer(offer);
    setTitle(offer.title);
    setCode(offer.code);
    setDiscountType(offer.discountType);
    setDiscountValue(offer.discountValue);
    setMinPurchase(offer.minPurchase);
    setStartDate(offer.startDate);
    setEndDate(offer.endDate);
    setUsageLimit(offer.usageLimit ?? "");
    setIsActive(offer.isActive);
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const trimmedTitle = title.trim();
    const cleanCode = code.trim().toUpperCase();
    const numericDiscount = Number(discountValue);
    const numericMinPurchase = Number(minPurchase || 0);
    const hasUsageLimit = String(usageLimit).trim() !== "";
    const numericUsageLimit = hasUsageLimit ? Number(usageLimit) : undefined;

    if (!trimmedTitle || trimmedTitle.length < 2) {
      setFormError("Campaign title must be at least 2 characters.");
      return;
    }
    if (!cleanCode || cleanCode.length < 3 || !/^[A-Z0-9_-]+$/.test(cleanCode)) {
      setFormError("Coupon code must be at least 3 alphanumeric characters.");
      return;
    }
    if (!Number.isFinite(numericDiscount) || numericDiscount <= 0) {
      setFormError("Discount value must be greater than 0.");
      return;
    }
    if (discountType === "percentage" && numericDiscount > 100) {
      setFormError("Percentage discount cannot exceed 100%.");
      return;
    }
    if (!Number.isFinite(numericMinPurchase) || numericMinPurchase < 0) {
      setFormError("Minimum purchase cannot be negative.");
      return;
    }
    if (!startDate || !endDate || endDate < startDate) {
      setFormError("End / expiry date must be on or after the start date.");
      return;
    }
    if (
      hasUsageLimit &&
      (!Number.isInteger(numericUsageLimit) || numericUsageLimit! < 1)
    ) {
      setFormError("Usage limit must be a positive whole number.");
      return;
    }

    try {
      setIsSaving(true);
      if (editingOffer) {
        const res = await offersService.update(editingOffer.id, {
          title: trimmedTitle,
          code: cleanCode,
          discountType,
          discountValue: numericDiscount,
          minPurchase: numericMinPurchase,
          startDate,
          endDate,
          usageLimit: numericUsageLimit,
          isActive,
        });
        setOffers((prev) =>
          prev.map((o) => (o.id === editingOffer.id ? res.data : o))
        );
        showToast(`Updated promotion "${res.data.code}"!`);
      } else {
        const res = await offersService.create({
          title: trimmedTitle,
          code: cleanCode,
          discountType,
          discountValue: numericDiscount,
          minPurchase: numericMinPurchase,
          startDate,
          endDate,
          usageLimit: numericUsageLimit,
          isActive,
        });
        setOffers((prev) => [res.data, ...prev]);
        showToast(`Created promotion "${res.data.code}"!`);
      }
      setIsModalOpen(false);
      setEditingOffer(null);
    } catch (err: any) {
      setFormError(err.message || "Failed to save offer.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <AdminHeader
        title="Offers & Discounts"
        subtitle="Manage promotional discount codes, seasonal sale campaigns and free shipping offers."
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
            onClick={loadOffers}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-slate-900 font-heading">
            Promotional Coupons & Special Offers
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Active codes can be redeemed by customers in the checkout & cart drawer.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="w-full sm:w-auto justify-center px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Offer</span>
        </button>
      </div>

      {/* Offers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {offers.map((offer) => {
          const todayKey = new Date().toISOString().split("T")[0];
          const isExpired = Boolean(offer.endDate && offer.endDate < todayKey);

          return (
            <div
              key={offer.id}
              className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden"
            >
              {/* Top Accent Strip */}
              <div
                className={`absolute top-0 left-0 right-0 h-1.5 ${
                  !offer.isActive || isExpired
                    ? "bg-slate-300"
                    : offer.discountType === "percentage"
                    ? "bg-gradient-to-r from-rose-500 to-amber-500"
                    : "bg-gradient-to-r from-emerald-500 to-teal-500"
                }`}
              />

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <AdminBadge
                    variant={!offer.isActive ? "slate" : isExpired ? "rose" : "emerald"}
                    size="sm"
                    dot
                  >
                    {!offer.isActive ? "Paused" : isExpired ? "Expired" : "Active & Live"}
                  </AdminBadge>

                  <button
                    onClick={() => handleCopyCode(offer.code)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-mono font-bold transition-colors"
                    title="Click to copy coupon code"
                  >
                    {copiedCode === offer.code ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3 text-slate-400" />
                    )}
                    <span>{offer.code}</span>
                  </button>
                </div>

                <h4 className="text-base font-bold text-slate-900 font-heading">
                  {offer.title}
                </h4>

                <div className="my-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-xl sm:text-2xl font-black text-slate-900 font-heading">
                      {offer.discountType === "percentage"
                        ? `${offer.discountValue}% OFF`
                        : `${CURRENCY_SYMBOL}${offer.discountValue} OFF`}
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {offer.minPurchase > 0
                        ? `On orders above ${formatPrice(offer.minPurchase)}`
                        : "No minimum purchase required"}
                    </p>
                  </div>
                  <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700 shadow-2xs flex-shrink-0">
                    <Tag className="w-4 h-4 sm:w-5 sm:h-5 text-brand-coral" />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-500">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Valid through
                    </span>
                    <span className="font-semibold text-slate-700">
                      {new Date(offer.endDate).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span>Usage Count</span>
                    <span className="font-semibold text-slate-700">
                      {offer.usedCount} {offer.usageLimit ? `/ ${offer.usageLimit}` : "uses"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleToggleActive(offer)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg transition-colors ${
                    offer.isActive
                      ? "text-slate-600 hover:bg-slate-100"
                      : "text-emerald-700 hover:bg-emerald-50"
                  }`}
                >
                  {offer.isActive ? "Pause Offer" : "Activate Offer"}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEditModal(offer)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Edit Offer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(offer.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete Offer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Offer Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingOffer(null);
        }}
        title={editingOffer ? `Edit Offer: ${editingOffer.code}` : "Create Promotional Offer"}
        subtitle="Configure discount rules, promo codes and validity period."
        maxWidth="md"
      >
        <form onSubmit={handleSaveOffer} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Campaign / Offer Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Organic Cotton Spring Drop"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Coupon Code *
              </label>
              <button
                type="button"
                onClick={generateRandomCode}
                className="text-[11px] text-brand-blue hover:underline font-semibold flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                Auto-generate
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="SPRING20"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Discount Type
              </label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as any)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Discount Value *
              </label>
              <input
                type="number"
                min="1"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Minimum Order Purchase (₹)
            </label>
            <input
              type="number"
              min="0"
              value={minPurchase}
              onChange={(e) => setMinPurchase(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                End / Expiry Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded text-slate-900 focus:ring-slate-900"
              />
              <span className="text-xs font-semibold text-slate-700">
                Immediately enable this coupon code
              </span>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
            >
              {isSaving
                ? "Saving..."
                : editingOffer
                ? "Update Promotional Offer"
                : "Save Promotional Offer"}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}

