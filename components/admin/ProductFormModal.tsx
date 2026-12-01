"use client";

import React, { useState, useEffect } from "react";
import { AdminModal } from "./AdminModal";
import { ImageUploadZone } from "./ImageUploadZone";
import { AdminProduct } from "@/lib/services/adminData";
import { categoriesService } from "@/lib/services/categoriesService";
import { CURRENCY_SYMBOL } from "@/lib/utils/format";
import { ALLOWED_PRODUCT_CATEGORIES } from "@/types";
import { AVAILABLE_SIZES } from "@/data/products";
import { Plus, Trash2, Tag, AlertCircle, Info } from "lucide-react";

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (productData: any) => Promise<void>;
  product?: AdminProduct | null;
}

const AGE_GROUPS = [
  "Baby (0-24M)",
  "Toddler (2-4Y)",
  "Kids (5-12Y)",
];

const GENDERS = [
  "Girls",
  "Boys",
  "Gender Neutral",
];

const BADGES = [
  "",
  "Sale",
  "Bestseller",
  "Organic",
  "New",
  "Staff Pick",
];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  product,
}) => {
  const isEditing = Boolean(product);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [categoryName, setCategoryName] = useState<string>(ALLOWED_PRODUCT_CATEGORIES[0]);
  const [availableCategories, setAvailableCategories] = useState<{ id: string; name: string }[]>([]);
  const [price, setPrice] = useState<number | string>("");
  const [originalPrice, setOriginalPrice] = useState<number | string>("");
  const [stock, setStock] = useState<number | string>(20);
  const [inStock, setInStock] = useState(true);
  const [badge, setBadge] = useState<string>("");
  const [images, setImages] = useState<string[]>([]);
  const [ageGroup, setAgeGroup] = useState("Toddler (2-4Y)");
  const [gender, setGender] = useState("Gender Neutral");
  const [sizes, setSizes] = useState<string[]>(["2T", "3T", "4T", "5-6Y"]);
  const [description, setDescription] = useState("");
  const [material, setMaterial] = useState("100% GOTS Certified Organic Cotton");
  const [careInstructions, setCareInstructions] = useState("Machine wash gentle cold, line dry in shade");
  const [features, setFeatures] = useState<string[]>(["Breathable organic fabric", "Snag-free snaps"]);
  const [newFeature, setNewFeature] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [formError, setFormError] = useState("");
  const [categoryError, setCategoryError] = useState("");

  // Load available categories dynamically from Supabase (restricted to canonical 3 categories)
  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        setIsLoadingCategories(true);
        setCategoryError("");
        const res = await categoriesService.getAll();
        if (cancelled) return;

        const allowedSet = new Set<string>(ALLOWED_PRODUCT_CATEGORIES);
        const mapped = (res.data || [])
          .filter((c) => allowedSet.has(c.name))
          .sort(
            (a, b) =>
              ALLOWED_PRODUCT_CATEGORIES.indexOf(a.name as any) -
              ALLOWED_PRODUCT_CATEGORIES.indexOf(b.name as any)
          )
          .map((c) => ({ id: c.id, name: c.name }));
        setAvailableCategories(mapped);

        if (mapped.length > 0) {
          if (product) {
            const matched =
              mapped.find((c) => c.id === product.categoryId) ||
              mapped.find((c) => c.name === product.category);
            if (matched) {
              setCategoryId(matched.id);
              setCategoryName(matched.name);
            } else {
              setCategoryId("");
              setCategoryName("");
            }
          } else {
            const preferred =
              mapped.find((c) => c.name === ALLOWED_PRODUCT_CATEGORIES[0]) || mapped[0];
            setCategoryId((prev) => (mapped.some((c) => c.id === prev) ? prev : preferred.id));
            setCategoryName((prev) =>
              mapped.some((c) => c.name === prev) ? prev : preferred.name
            );
          }
        } else {
          setCategoryId("");
          if (product && !ALLOWED_PRODUCT_CATEGORIES.includes(product.category as any)) {
            setCategoryName("");
          }
        }
      } catch (err: any) {
        if (cancelled) return;
        setAvailableCategories([]);
        setCategoryError(err?.message || "Failed to load categories from database.");
      } finally {
        if (!cancelled) {
          setIsLoadingCategories(false);
        }
      }
    }

    if (isOpen) {
      loadCategories();
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, product]);

  // Populate form if editing
  useEffect(() => {
    if (product) {
      setName(product.name);
      setSku(product.sku);
      setCategoryId(product.categoryId || "");
      setCategoryName(
        ALLOWED_PRODUCT_CATEGORIES.includes(product.category as any)
          ? product.category
          : ""
      );
      setPrice(product.price);
      setOriginalPrice(product.originalPrice || "");
      setStock(product.stock);
      setInStock(product.inStock && product.stock > 0);
      setBadge(product.badge || "");
      setImages(product.images || []);
      setAgeGroup(product.ageGroup || "Toddler (2-4Y)");
      setGender(product.gender || "Gender Neutral");
      setSizes(product.sizes && product.sizes.length > 0 ? product.sizes : []);
      setDescription(product.description || "");
      setMaterial(product.material || "100% GOTS Certified Organic Cotton");
      setCareInstructions(product.careInstructions || "Machine wash gentle cold, line dry in shade");
      setFeatures(product.features && product.features.length > 0 ? product.features : ["Breathable organic fabric"]);
    } else {
      setName("");
      setSku(`TK-${Math.floor(100 + Math.random() * 900)}`);
      setCategoryId("");
      setCategoryName(ALLOWED_PRODUCT_CATEGORIES[0]);
      setPrice("");
      setOriginalPrice("");
      setStock(25);
      setInStock(true);
      setBadge("");
      setImages(["/products/sunbeam-tiered-dress.jpg"]);
      setAgeGroup("Toddler (2-4Y)");
      setGender("Gender Neutral");
      setSizes(["2T", "3T", "4T", "5-6Y"]);
      setDescription("");
      setMaterial("100% GOTS Certified Organic Cotton");
      setCareInstructions("Machine wash gentle cold, line dry in shade");
      setFeatures(["Premium organic cotton", "Skin-friendly dyes"]);
    }
    setFormError("");
  }, [product, isOpen]);

  // Handle category selection
  const handleCategoryChange = (selectedId: string) => {
    setCategoryId(selectedId);
    const matched = availableCategories.find((c) => c.id === selectedId);
    if (matched) {
      setCategoryName(matched.name);
    } else {
      setCategoryName("");
    }
  };

  const handleToggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  // Discount % calculation
  const discountPercent =
    Number(price) > 0 && Number(originalPrice) > Number(price)
      ? Math.round(((Number(originalPrice) - Number(price)) / Number(originalPrice)) * 100)
      : null;

  const handleAddFeature = () => {
    if (!newFeature.trim()) return;
    setFeatures([...features, newFeature.trim()]);
    setNewFeature("");
  };

  const handleRemoveFeature = (idx: number) => {
    setFeatures(features.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim() || name.trim().length < 2) {
      setFormError("Please enter a product title (at least 2 characters).");
      return;
    }

    const matchedCategory =
      availableCategories.find((c) => c.id === categoryId) ||
      availableCategories.find((c) => c.name === categoryName);
    const resolvedCategoryId = matchedCategory?.id || "";
    const resolvedCategoryName = matchedCategory?.name || "";

    if (!resolvedCategoryId || !ALLOWED_PRODUCT_CATEGORIES.includes(resolvedCategoryName as any)) {
      setFormError(
        availableCategories.length === 0
          ? "No categories found in Supabase categories table yet. Seed Dresses & Outfits, Toys & Games, and Accessories before saving."
          : "Please select one of the three valid categories (Dresses & Outfits, Toys & Games, or Accessories)."
      );
      return;
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError("Please enter a valid price greater than ₹0.");
      return;
    }
    const hasOriginalPrice =
      originalPrice !== "" && originalPrice !== null && originalPrice !== undefined;
    const numericOriginalPrice = hasOriginalPrice ? Number(originalPrice) : undefined;
    if (
      hasOriginalPrice &&
      (!Number.isFinite(numericOriginalPrice) || numericOriginalPrice! < numericPrice)
    ) {
      setFormError("Original price must be greater than or equal to current selling price.");
      return;
    }

    const stockStr = String(stock).trim();
    const numericStock = stockStr === "" ? NaN : Number(stockStr);
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      setFormError("Stock must be a valid whole number (0 or more).");
      return;
    }
    if (images.length === 0) {
      setFormError("Please upload or provide at least one product image.");
      return;
    }

    try {
      setIsSubmitting(true);
      await onSave({
        name: name.trim(),
        sku: sku.trim() || `TK-${Date.now().toString().slice(-4)}`,
        categoryId: resolvedCategoryId,
        categoryName: resolvedCategoryName,
        category: resolvedCategoryName,
        price: numericPrice,
        originalPrice: numericOriginalPrice,
        stock: numericStock,
        inStock: numericStock > 0 && inStock,
        badge: badge || undefined,
        images,
        ageGroup,
        gender,
        sizes,
        description: description.trim(),
        material: material.trim(),
        careInstructions: careInstructions.trim(),
        features,
        ...(product?.colors !== undefined ? { colors: product.colors } : {}),
      });
      onClose();
    } catch (err: any) {
      setFormError(err.message || "Failed to save product. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Product: ${product?.name}` : "Add New Trendora Product"}
      subtitle={
        isEditing
          ? `SKU: ${product?.sku} • Update details, pricing, and stock.`
          : "Fill in the details below to add a new product to your inventory."
      }
      maxWidth="3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {formError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* 1. Image Upload Zone (Supabase Storage) */}
        <div className="bg-slate-50/60 p-4 rounded-2xl border border-slate-100">
          <ImageUploadZone images={images} onChange={setImages} />
        </div>

        {/* 2. Basic Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Product Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Denim Peter Pan Collar Dress"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Category (UUID Linked) *
            </label>
            <select
              required
              disabled={isLoadingCategories}
              value={categoryId || availableCategories.find((c) => c.name === categoryName)?.id || ""}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue disabled:bg-slate-50 disabled:text-slate-400"
            >
              <option value="">
                {isLoadingCategories ? "Loading categories..." : "Select Category..."}
              </option>
              {availableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {categoryError && (
              <p className="text-[11px] text-rose-600 mt-1">{categoryError}</p>
            )}
            {!isLoadingCategories && !categoryError && availableCategories.length === 0 && (
              <p className="text-[11px] text-amber-600 mt-1">
                No categories found in Supabase yet. Seed Dresses &amp; Outfits, Toys &amp; Games, and Accessories first.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              SKU (Stock Keeping Unit)
            </label>
            <input
              type="text"
              placeholder="TK-101"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
            />
          </div>
        </div>

        {/* 3. Pricing & Discounts (INR Standardized) */}
        <div className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-2xl">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-brand-coral" />
              Pricing & Discounts (INR)
            </h4>
            {discountPercent && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200">
                {discountPercent}% OFF Special
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Selling Price ({CURRENCY_SYMBOL}) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold">
                  {CURRENCY_SYMBOL}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  placeholder="1499.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full pl-8 pr-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Original / Strike-through Price ({CURRENCY_SYMBOL})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                  {CURRENCY_SYMBOL}
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="1999.00"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="w-full pl-8 pr-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Inventory & Stock Availability Management */}
        <div className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-2xl space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Inventory & Availability
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Units in Stock *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={stock}
                onChange={(e) => {
                  const raw = e.target.value;
                  setStock(raw);
                  if (raw !== "") {
                    const val = Number(raw);
                    if (Number.isFinite(val)) {
                      if (val <= 0) setInStock(false);
                      else if (Number(stock) <= 0) setInStock(true);
                    }
                  }
                }}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Stock Status
              </label>
              <button
                type="button"
                onClick={() => Number(stock) > 0 && setInStock(!inStock)}
                disabled={Number(stock) === 0}
                className={`w-full py-2 px-3.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                  Number(stock) === 0
                    ? "bg-rose-50 text-rose-700 border-rose-200 cursor-not-allowed opacity-90"
                    : inStock
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                    : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    Number(stock) === 0
                      ? "bg-rose-500"
                      : inStock
                      ? "bg-emerald-500"
                      : "bg-amber-500"
                  }`}
                />
                {Number(stock) === 0
                  ? "Out of Stock (0 units)"
                  : inStock
                  ? Number(stock) <= 5
                    ? `Low Stock (${stock} left)`
                    : "Available for Purchase"
                  : "Paused from Storefront"}
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Highlight Badge
              </label>
              <select
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
              >
                <option value="">None (Standard)</option>
                {BADGES.filter(Boolean).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Products with 0 units in stock are automatically marked as Out of Stock and disabled on the storefront.</span>
          </div>
        </div>

        {/* 5. Classification & Target Audience */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Age Group
            </label>
            <select
              value={ageGroup}
              onChange={(e) => setAgeGroup(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
            >
              {AGE_GROUPS.map((age) => (
                <option key={age} value={age}>
                  {age}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Gender Category
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Available Sizes (separate product attribute) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Available Sizes
            </label>
            <span className="text-[11px] text-slate-400">
              {sizes.length > 0 ? `${sizes.length} selected` : "Optional (e.g. for Toys/Accessories)"}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from(new Set([...AVAILABLE_SIZES, ...sizes])).map((size) => {
              const selected = sizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => handleToggleSize(size)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    selected
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>

        {/* 6. Descriptions & Product Copy */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Description & Story
            </label>
            <textarea
              rows={3}
              placeholder="Tell parents why this piece is perfect for their little one..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Fabric & Material
              </label>
              <input
                type="text"
                placeholder="100% GOTS Organic Cotton"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Care Instructions
              </label>
              <input
                type="text"
                placeholder="Machine wash cold, line dry"
                value={careInstructions}
                onChange={(e) => setCareInstructions(e.target.value)}
                className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
              />
            </div>
          </div>
        </div>

        {/* 7. Key Features / Bullets */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
            Key Features ({features.length})
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. Hypoallergenic nickel-free snaps"
              value={newFeature}
              onChange={(e) => setNewFeature(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddFeature();
                }
              }}
              className="flex-1 min-w-0 px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue"
            />
            <button
              type="button"
              onClick={handleAddFeature}
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {features.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {features.map((feat, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 border border-slate-200 text-slate-800 text-xs rounded-lg font-medium"
                >
                  <span>{feat}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFeature(idx)}
                    className="text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors text-center"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : isEditing ? (
              "Save Changes"
            ) : (
              "Publish Product"
            )}
          </button>
        </div>
      </form>
    </AdminModal>
  );
};
