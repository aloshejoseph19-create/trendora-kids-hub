"use client";

import React, { useState, useEffect } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminBadge } from "@/components/admin/AdminBadge";
import { AdminModal } from "@/components/admin/AdminModal";
import { categoriesService } from "@/lib/services/categoriesService";
import { AdminCategory } from "@/lib/services/adminData";
import { ALLOWED_PRODUCT_CATEGORIES } from "@/types";
import {
  FolderTree,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Layers,
  Sparkles,
} from "lucide-react";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<AdminCategory | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [accentColor, setAccentColor] = useState<AdminCategory["accentColor"]>("emerald");
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadCategories = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await categoriesService.getAll();
      setCategories(res.data);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load categories from Supabase.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openAddModal = () => {
    setEditingCategory(null);
    const existingNames = new Set(categories.map((c) => c.name));
    const nextCategory =
      ALLOWED_PRODUCT_CATEGORIES.find((c) => !existingNames.has(c)) ||
      ALLOWED_PRODUCT_CATEGORIES[0];
    setName(nextCategory);
    setSlug(
      nextCategory
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "")
    );
    setDescription("");
    setImageUrl("/products/sunbeam-tiered-dress.jpg");
    setAccentColor("emerald");
    setDisplayOrder(categories.length + 1);
    setIsActive(true);
    setErrorMessage(null);
    setIsModalOpen(true);
  };

  const openEditModal = (cat: AdminCategory) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description);
    setImageUrl(cat.imageUrl);
    setAccentColor(cat.accentColor);
    setDisplayOrder(cat.displayOrder);
    setIsActive(cat.isActive);
    setErrorMessage(null);
    setIsModalOpen(true);
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "")
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setErrorMessage("Category name must be at least 2 characters.");
      return;
    }

    if (
      trimmedName.toLowerCase() === "all" ||
      !ALLOWED_PRODUCT_CATEGORIES.includes(trimmedName as any)
    ) {
      setErrorMessage(
        `Only the three canonical product categories are allowed: ${ALLOWED_PRODUCT_CATEGORIES.join(", ")}. "All" is reserved for storefront filtering.`
      );
      return;
    }

    const trimmedImg = imageUrl.trim();
    if (trimmedImg && !/^(\/|https?:\/\/)/i.test(trimmedImg)) {
      setErrorMessage("Banner image URL must start with https://, http://, or a relative / path.");
      return;
    }

    try {
      setIsSaving(true);
      if (editingCategory) {
        const res = await categoriesService.update(editingCategory.id, {
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim(),
          imageUrl: trimmedImg,
          accentColor,
          displayOrder,
          isActive,
        });
        setCategories((prev) =>
          prev.map((c) => (c.id === editingCategory.id ? res.data : c))
        );
        showToast(`Updated "${res.data.name}" successfully!`);
      } else {
        const res = await categoriesService.create({
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim(),
          imageUrl: trimmedImg,
          accentColor,
          displayOrder,
          isActive,
        });
        setCategories((prev) => [...prev, res.data]);
        showToast(`Created category "${res.data.name}"!`);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to save category.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingCategory) return;
    try {
      setLoadError(null);
      await categoriesService.delete(deletingCategory.id);
      setCategories((prev) => prev.filter((c) => c.id !== deletingCategory.id));
      showToast(`Category "${deletingCategory.name}" deleted.`);
      setDeletingCategory(null);
    } catch (err: any) {
      setLoadError(err?.message || "Cannot delete category with products assigned.");
      setDeletingCategory(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <AdminHeader
        title="Product Categories"
        subtitle="Organize your shop navigation, collections and storefront filters."
      />

      {/* Toast Notification */}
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
            onClick={loadCategories}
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
            Storefront Catalog Taxonomy ({categories.length} Categories)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Controls the main categories displayed on the homepage, navbar and filters.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="w-full sm:w-auto justify-center px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Category</span>
        </button>
      </div>

      {/* Category Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs animate-pulse space-y-3">
              <div className="aspect-video rounded-2xl bg-slate-200 w-full" />
              <div className="h-4 bg-slate-200 rounded w-1/3" />
              <div className="h-5 bg-slate-200 rounded w-2/3" />
              <div className="h-3 bg-slate-200 rounded w-full" />
              <div className="pt-3 border-t border-slate-100 flex justify-between">
                <div className="h-3 bg-slate-200 rounded w-16" />
                <div className="h-4 bg-slate-200 rounded w-12" />
              </div>
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-xs text-center space-y-3">
          <FolderTree className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">No categories found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Get started by adding your first product category for shop navigation.
          </p>
          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Category</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {categories.map((cat) => (
          <div
            key={cat.id}
            className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-100 mb-3.5 sm:mb-4 border border-slate-100">
                <img
                  src={cat.imageUrl || "/products/sunbeam-tiered-dress.jpg"}
                  alt={cat.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/logo.png";
                  }}
                />
                <div className="absolute top-2 right-2">
                  <AdminBadge
                    variant={cat.isActive ? "emerald" : "slate"}
                    size="sm"
                    dot
                  >
                    {cat.isActive ? "Active" : "Hidden"}
                  </AdminBadge>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                  Order #{cat.displayOrder}
                </span>
                <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">
                  {cat.productCount} Products
                </span>
              </div>

              <h4 className="text-base font-bold text-slate-900 font-heading mt-1">
                {cat.name}
              </h4>
              <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                {cat.description || "Collection of curated organic kids products."}
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs gap-2">
              <span className="font-mono text-[10px] text-slate-400 truncate">/{cat.slug}</span>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={() => openEditModal(cat)}
                  className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Edit Category"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setDeletingCategory(cat)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Delete Category"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Add / Edit Category Modal */}
      <AdminModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? `Edit Category: ${editingCategory.name}` : "Create New Category"}
        subtitle="Manage category metadata, storefront placement, and imagery."
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Category Name *
            </label>
            <select
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            >
              {ALLOWED_PRODUCT_CATEGORIES.map((catName) => (
                <option key={catName} value={catName}>
                  {catName}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              Storefront uses &ldquo;All&rdquo; only as a filter. Database categories are restricted to the 3 options above.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              URL Slug *
            </label>
            <input
              type="text"
              required
              placeholder="wooden-toys"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Banner / Featured Image URL
            </label>
            <input
              type="text"
              placeholder="/products/wooden-rainbow-stacker.jpg"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Category Description
            </label>
            <textarea
              rows={2}
              placeholder="Brief summary displayed in category headers..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Pastel Accent Theme
              </label>
              <select
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value as any)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:bg-white"
              >
                <option value="emerald">Mint Green</option>
                <option value="rose">Soft Coral</option>
                <option value="amber">Warm Yellow</option>
                <option value="sky">Pastel Blue</option>
                <option value="indigo">Lavender</option>
              </select>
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

          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded text-slate-900 focus:ring-slate-900"
              />
              <span className="text-xs font-semibold text-slate-700">
                Visible in Storefront & Navigation Menus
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
              {isSaving ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Delete Guard Modal */}
      {deletingCategory && (
        <AdminModal
          isOpen={Boolean(deletingCategory)}
          onClose={() => setDeletingCategory(null)}
          title="Delete Category"
          maxWidth="sm"
        >
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-sm font-bold text-slate-900">
                Delete &ldquo;{deletingCategory.name}&rdquo;?
              </h3>
              {deletingCategory.productCount > 0 ? (
                <p className="text-xs text-rose-600 mt-1 font-medium">
                  Warning: This category currently has {deletingCategory.productCount} products assigned. You must reassign or remove those products first.
                </p>
              ) : (
                <p className="text-xs text-slate-500 mt-1">
                  This category will be permanently removed from your navigation.
                </p>
              )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingCategory(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingCategory.productCount > 0}
                onClick={handleDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-xl text-xs font-semibold transition-colors flex-1"
              >
                Delete
              </button>
            </div>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

