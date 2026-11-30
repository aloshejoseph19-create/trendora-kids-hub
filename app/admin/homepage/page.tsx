"use client";

import React, { useState, useEffect, useRef } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminBadge } from "@/components/admin/AdminBadge";
import { AdminModal } from "@/components/admin/AdminModal";
import { homepageService } from "@/lib/services/homepageService";
import { settingsService } from "@/lib/services/settingsService";
import { AdminBanner, StoreSettings } from "@/lib/services/adminData";
import { uploadBannerImageAction } from "@/app/admin/homepage/actions";
import {
  LayoutTemplate,
  Plus,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  Sparkles,
  Smartphone,
  Monitor,
  Megaphone,
  ArrowRight,
  Save,
  AlertCircle,
  UploadCloud,
  Loader2,
} from "lucide-react";

export default function AdminHomepagePage() {
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [activePreviewSlide, setActivePreviewSlide] = useState(0);

  // Modals & Banners state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<AdminBanner | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const bannerFileInputRef = useRef<HTMLInputElement>(null);

  // Banner Form
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ctaText, setCtaText] = useState("Shop Collection");
  const [ctaLink, setCtaLink] = useState("#catalog-section");
  const [imageUrl, setImageUrl] = useState("/hero-1.jpg");
  const [badgeText, setBadgeText] = useState("New Autumn Drop");
  const [displayOrder, setDisplayOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);

  // Announcement Bar Form
  const [announcementText, setAnnouncementText] = useState("");
  const [announcementEnabled, setAnnouncementEnabled] = useState(true);
  const [isSavingAnnouncement, setIsSavingAnnouncement] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const [banRes, setRes] = await Promise.all([
        homepageService.getBanners(),
        settingsService.getSettings(),
      ]);
      setBanners(banRes.data);
      setSettings(setRes.data);
      setAnnouncementText(setRes.data.announcementText);
      setAnnouncementEnabled(setRes.data.announcementEnabled);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load homepage content from Supabase.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingBanner(null);
    setTitle("Pure Cotton Comfort for Little Explorers");
    setSubtitle("GOTS-certified heirloom apparel crafted with zero toxic chemicals.");
    setCtaText("Shop Collection");
    setCtaLink("#catalog-section");
    setImageUrl("/hero-1.jpg");
    setBadgeText("New Autumn Drop");
    setDisplayOrder(banners.length + 1);
    setIsActive(true);
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (banner: AdminBanner) => {
    setEditingBanner(banner);
    setTitle(banner.title);
    setSubtitle(banner.subtitle);
    setCtaText(banner.ctaText);
    setCtaLink(banner.ctaLink);
    setImageUrl(banner.imageUrl);
    setBadgeText(banner.badgeText || "");
    setDisplayOrder(banner.displayOrder);
    setIsActive(banner.isActive);
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleBannerFileUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setModalError(null);

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      setModalError("Invalid format. Allowed banner formats: JPG, PNG, WEBP, AVIF, GIF.");
      return;
    }
    if (file.size <= 0) {
      setModalError("Selected image file is empty.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setModalError("Banner image exceeds 5MB upload limit.");
      return;
    }

    try {
      setIsUploadingBanner(true);
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadBannerImageAction(formData);
      if (res.success && res.data?.url) {
        setImageUrl(res.data.url);
        showToast("Banner image uploaded to storage!");
      } else {
        setModalError(res.error || "Failed to upload banner image.");
      }
    } catch (err: any) {
      setModalError(err?.message || "Failed to upload banner image.");
    } finally {
      setIsUploadingBanner(false);
      if (bannerFileInputRef.current) {
        bannerFileInputRef.current.value = "";
      }
    }
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const trimmedTitle = title.trim();
    const trimmedImage = imageUrl.trim();
    const trimmedCta = ctaText.trim();
    const trimmedLink = ctaLink.trim();

    if (!trimmedTitle || trimmedTitle.length < 2) {
      setModalError("Headline title must be at least 2 characters.");
      return;
    }
    if (!trimmedImage || trimmedImage.startsWith("data:image/")) {
      setModalError("Please upload a banner image or provide a public image URL (base64 is not allowed).");
      return;
    }
    if (!/^(\/|https?:\/\/)/i.test(trimmedImage)) {
      setModalError("Banner image URL must start with https://, http://, or /.");
      return;
    }
    if (trimmedLink && !/^(\/|#|https?:\/\/)/i.test(trimmedLink)) {
      setModalError("CTA target URL must start with #, /, http://, or https://.");
      return;
    }

    try {
      setIsSavingBanner(true);
      setLoadError(null);
      if (editingBanner) {
        const res = await homepageService.updateBanner(editingBanner.id, {
          title: trimmedTitle,
          subtitle: subtitle.trim(),
          ctaText: trimmedCta || "Shop Collection",
          ctaLink: trimmedLink || "#catalog-section",
          imageUrl: trimmedImage,
          badgeText: badgeText.trim() || undefined,
          displayOrder,
          isActive,
        });
        setBanners((prev) =>
          prev.map((b) => (b.id === editingBanner.id ? res.data : b))
        );
        showToast(`Updated slide "${res.data.title}"!`);
      } else {
        const res = await homepageService.createBanner({
          title: trimmedTitle,
          subtitle: subtitle.trim(),
          ctaText: trimmedCta || "Shop Collection",
          ctaLink: trimmedLink || "#catalog-section",
          imageUrl: trimmedImage,
          badgeText: badgeText.trim() || undefined,
          displayOrder,
          isActive,
        });
        setBanners((prev) => [...prev, res.data]);
        showToast("Created new hero carousel slide!");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setModalError(err?.message || "Failed to save hero banner slide.");
    } finally {
      setIsSavingBanner(false);
    }
  };

  const handleDeleteBanner = async (id: string) => {
    try {
      setLoadError(null);
      await homepageService.deleteBanner(id);
      setBanners((prev) => {
        const next = prev.filter((b) => b.id !== id);
        if (activePreviewSlide >= next.length) {
          setActivePreviewSlide(Math.max(0, next.length - 1));
        }
        return next;
      });
      showToast("Slide removed from homepage.");
    } catch (err: any) {
      setLoadError(err?.message || "Failed to delete banner slide.");
    }
  };

  const handleSaveAnnouncement = async () => {
    try {
      setLoadError(null);
      setIsSavingAnnouncement(true);
      await settingsService.updateSettings({
        announcementText,
        announcementEnabled,
      });
      showToast("Storefront announcement banner updated!");
    } catch (err: any) {
      setLoadError(err?.message || "Failed to update announcement banner.");
    } finally {
      setIsSavingAnnouncement(false);
    }
  };

  const activeBanners = banners.filter((b) => b.isActive);
  const currentPreviewBanner = activeBanners[activePreviewSlide] || banners[0];

  return (
    <div className="space-y-4 sm:space-y-6">
      <AdminHeader
        title="Homepage & Visual Content"
        subtitle="Manage hero carousel slides, top promotional ticker, and curated collections."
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
            onClick={loadData}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* 1. Announcement Bar Manager */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 flex-shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 font-heading">
                Top Announcement Bar
              </h3>
              <p className="text-xs text-slate-500">
                Pinned at the very top of all customer storefront pages.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer flex-shrink-0">
            <input
              type="checkbox"
              checked={announcementEnabled}
              onChange={(e) => setAnnouncementEnabled(e.target.checked)}
              className="w-4 h-4 rounded text-slate-900"
            />
            <span className="text-slate-700">Display Announcement</span>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <input
            type="text"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            placeholder="🎉 FREE SHIPPING ON ALL ORDERS OVER ₹999! USE CODE FREESHIP"
            className="flex-1 min-w-0 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
          />
          <button
            onClick={handleSaveAnnouncement}
            disabled={isSavingAnnouncement}
            className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center justify-center gap-1.5 transition-colors flex-shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Ticker</span>
          </button>
        </div>
      </div>

      {/* 2. Hero Carousel Banners Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        {/* Left: Slides List (5 cols) */}
        <div className="lg:col-span-5 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900 font-heading">
              Hero Carousel Slides ({banners.length})
            </h3>
            <button
              onClick={openAddModal}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1 transition-colors flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Slide</span>
            </button>
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            {banners.map((banner, idx) => (
              <div
                key={banner.id}
                onClick={() => setActivePreviewSlide(idx)}
                className={`p-3 sm:p-3.5 bg-white rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                  activePreviewSlide === idx
                    ? "border-slate-900 shadow-md ring-1 ring-slate-900"
                    : "border-slate-200/80 hover:border-slate-300"
                }`}
              >
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="w-14 h-11 sm:w-16 sm:h-12 rounded-xl object-cover border border-slate-200 bg-slate-100 flex-shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/logo.png";
                  }}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-slate-400">
                      #{banner.displayOrder}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 truncate">
                      {banner.title}
                    </h4>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {banner.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditModal(banner);
                    }}
                    className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Edit Slide"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteBanner(banner.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Delete Slide"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Real-time Live Preview (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <Eye className="w-4 h-4 text-brand-blue flex-shrink-0" />
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider truncate">
                Storefront Live Simulator
              </span>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs flex-shrink-0">
              <button
                onClick={() => setPreviewDevice("desktop")}
                className={`p-1.5 rounded-lg transition-colors ${
                  previewDevice === "desktop"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-400 hover:text-slate-700"
                }`}
                title="Desktop View"
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPreviewDevice("mobile")}
                className={`p-1.5 rounded-lg transition-colors ${
                  previewDevice === "mobile"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-400 hover:text-slate-700"
                }`}
                title="Mobile View"
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Device Mockup Container */}
          <div className="py-4 flex justify-center w-full">
            <div
              className={`transition-all duration-300 rounded-2xl overflow-hidden border border-slate-200 shadow-lg relative bg-slate-950 ${
                previewDevice === "mobile" ? "w-full max-w-[320px] aspect-[9/16]" : "w-full aspect-[16/9]"
              }`}
            >
              {/* Simulated Announcement */}
              {announcementEnabled && (
                <div className="bg-[#0F172A] text-amber-300 text-[9px] py-1 px-3 text-center truncate font-bold">
                  {announcementText}
                </div>
              )}

              {/* Simulated Hero Banner */}
              {currentPreviewBanner && (
                <div className="relative w-full h-full">
                  <img
                    src={currentPreviewBanner.imageUrl}
                    alt={currentPreviewBanner.title}
                    className="w-full h-full object-cover opacity-80"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/hero-1.jpg";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-4 sm:p-6 text-white">
                    {currentPreviewBanner.badgeText && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-extrabold uppercase tracking-wider mb-2 w-max">
                        {currentPreviewBanner.badgeText}
                      </span>
                    )}
                    <h3 className="text-base sm:text-2xl font-bold font-heading leading-tight drop-shadow">
                      {currentPreviewBanner.title}
                    </h3>
                    <p className="text-xs text-slate-200 line-clamp-2 mt-1 drop-shadow-sm">
                      {currentPreviewBanner.subtitle}
                    </p>
                    <div className="mt-3">
                      <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-amber-400 text-slate-900 rounded-full font-bold text-xs shadow-md">
                        {currentPreviewBanner.ctaText}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <p className="text-center text-[11px] text-slate-400 italic">
            This simulator displays exact typography, badge styling, and hero aspect ratios used in Trendora customer storefront.
          </p>
        </div>
      </div>

      {/* Add / Edit Slide Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBanner ? "Edit Hero Slide" : "Create New Hero Slide"}
        subtitle="Configure headline, promotional badges, background and CTA links."
        maxWidth="md"
      >
        <form onSubmit={handleSaveBanner} className="space-y-4">
          {modalError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Headline Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Pure Cotton Comfort for Little Explorers"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Subtitle / Supporting Text
            </label>
            <textarea
              rows={2}
              placeholder="GOTS-certified heirloom apparel crafted with zero toxic chemicals."
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Hero Background Image *
              </label>
              <button
                type="button"
                disabled={isUploadingBanner}
                onClick={() => bannerFileInputRef.current?.click()}
                className="text-xs font-semibold text-brand-blue hover:underline flex items-center gap-1 disabled:opacity-50"
              >
                {isUploadingBanner ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="w-3.5 h-3.5" />
                )}
                <span>{isUploadingBanner ? "Uploading..." : "Upload Banner Image"}</span>
              </button>
              <input
                ref={bannerFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                className="hidden"
                disabled={isUploadingBanner}
                onChange={(e) => handleBannerFileUpload(e.target.files)}
              />
            </div>
            <input
              type="text"
              required
              placeholder="/hero-1.jpg or https://..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            />
            {imageUrl && (
              <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 h-24 bg-slate-100">
                <img
                  src={imageUrl}
                  alt="Banner preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/hero-1.jpg";
                  }}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Badge Tag Text
              </label>
              <input
                type="text"
                placeholder="New Autumn Drop"
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Display Order
              </label>
              <input
                type="number"
                min="1"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                CTA Button Text
              </label>
              <input
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                CTA Target URL
              </label>
              <input
                type="text"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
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
                Active in Homepage Carousel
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
              disabled={isSavingBanner || isUploadingBanner}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors disabled:opacity-50"
            >
              {isSavingBanner
                ? "Saving..."
                : editingBanner
                ? "Update Slide"
                : "Add Slide"}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}

