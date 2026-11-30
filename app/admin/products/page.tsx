"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminBadge } from "@/components/admin/AdminBadge";
import { AdminModal } from "@/components/admin/AdminModal";
import { ProductFormModal } from "@/components/admin/ProductFormModal";
import { productsService } from "@/lib/services/productsService";
import { AdminProduct } from "@/lib/services/adminData";
import { categoriesService } from "@/lib/services/categoriesService";
import { useAdminNav } from "@/components/admin/AdminNavContext";
import { formatPrice, CURRENCY_SYMBOL } from "@/lib/utils/format";
import {
  Package,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Edit2,
  Trash2,
  Copy,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Layers,
  LayoutGrid,
  List,
  Eye,
  Info,
} from "lucide-react";

export default function AdminProductsPage() {
  const { syncProductsMetrics } = useAdminNav();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedStockStatus, setSelectedStockStatus] = useState<string>("All");
  const [sortBy, setSortBy] = useState<string>("newest");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);

  // Modals state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<AdminProduct | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const [prodRes, catRes] = await Promise.all([
        productsService.getAll(),
        categoriesService.getAll(),
      ]);
      setProducts(prodRes.data);
      syncProductsMetrics(prodRes.data);
      setAvailableCategories(catRes.data.map((c: any) => c.name));
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load products from Supabase.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        const matchesSearch =
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.description.toLowerCase().includes(searchQuery.toLowerCase());

        const matchesCategory =
          selectedCategory === "All" || p.category === selectedCategory;

        let matchesStock = true;
        if (selectedStockStatus === "in-stock") {
          matchesStock = p.stock > 5;
        } else if (selectedStockStatus === "low-stock") {
          matchesStock = p.stock > 0 && p.stock <= 5;
        } else if (selectedStockStatus === "out-of-stock") {
          matchesStock = p.stock === 0 || !p.inStock;
        }

        return matchesSearch && matchesCategory && matchesStock;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;
        if (sortBy === "stock-asc") return a.stock - b.stock;
        if (sortBy === "name-asc") return a.name.localeCompare(b.name);
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [products, searchQuery, selectedCategory, selectedStockStatus, sortBy]);

  // CRUD Handlers
  const handleSaveProduct = async (productData: any) => {
    setLoadError(null);
    if (editingProduct) {
      const res = await productsService.update(editingProduct.id, productData);
      if (res.data) {
        const next = products.map((p) => (p.id === editingProduct.id ? res.data! : p));
        setProducts(next);
        syncProductsMetrics(next);
        showToast(`Updated "${res.data.name}" successfully!`);
      }
    } else {
      const res = await productsService.create(productData);
      const next = [res.data, ...products];
      setProducts(next);
      syncProductsMetrics(next);
      showToast(`Created "${res.data.name}" successfully!`);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    try {
      setLoadError(null);
      await productsService.delete(deletingProduct.id);
      const next = products.filter((p) => p.id !== deletingProduct.id);
      setProducts(next);
      syncProductsMetrics(next);
      showToast(`Removed "${deletingProduct.name}" from catalog.`);
      setDeletingProduct(null);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to delete product from Supabase.");
      setDeletingProduct(null);
    }
  };

  const handleDuplicateProduct = async (prod: AdminProduct) => {
    try {
      setLoadError(null);
      const cloneData = {
        name: `${prod.name} (Copy)`,
        sku: `TK-${Math.floor(100 + Math.random() * 900)}`,
        categoryId: prod.categoryId,
        categoryName: prod.category,
        category: prod.category,
        price: prod.price,
        originalPrice: prod.originalPrice,
        stock: prod.stock,
        inStock: prod.inStock,
        badge: prod.badge,
        images: [...prod.images],
        colors: prod.colors ? [...prod.colors] : undefined,
        sizes: prod.sizes ? [...prod.sizes] : undefined,
        ageGroup: prod.ageGroup,
        gender: prod.gender,
        description: prod.description,
        material: prod.material,
        careInstructions: prod.careInstructions,
        features: [...prod.features],
      };
      const res = await productsService.create(cloneData);
      const next = [res.data, ...products];
      setProducts(next);
      syncProductsMetrics(next);
      showToast(`Duplicated into "${res.data.name}"!`);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to duplicate product in Supabase.");
    }
  };

  const inStockCount = products.filter((p) => p.stock > 5).length;
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStockCount = products.filter((p) => p.stock === 0 || !p.inStock).length;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <AdminHeader
        title="Product Inventory"
        subtitle="Manage, edit, publish and track stock across Trendora collections."
        onOpenAddProduct={() => {
          setEditingProduct(null);
          setIsFormModalOpen(true);
        }}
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
            onClick={loadData}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-semibold flex-shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Inventory Health Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider truncate">
              Total Products
            </p>
            <p className="text-lg sm:text-xl font-bold text-slate-900 font-heading mt-0.5">
              {products.length}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 flex-shrink-0">
            <Package className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-emerald-100 shadow-xs flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold text-emerald-700 uppercase tracking-wider truncate">
              In Stock & Healthy
            </p>
            <p className="text-lg sm:text-xl font-bold text-slate-900 font-heading mt-0.5">
              {inStockCount}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-amber-100 shadow-xs flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold text-amber-700 uppercase tracking-wider truncate">
              Low Stock (&le; 5)
            </p>
            <p className="text-lg sm:text-xl font-bold text-slate-900 font-heading mt-0.5">
              {lowStockCount}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 flex-shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-rose-100 shadow-xs flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-semibold text-rose-700 uppercase tracking-wider truncate">
              Out of Stock
            </p>
            <p className="text-lg sm:text-xl font-bold text-slate-900 font-heading mt-0.5">
              {outOfStockCount}
            </p>
          </div>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 flex-shrink-0">
            <Layers className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Filter and Search Controls Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search products by title, SKU, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue focus:bg-white transition-all"
            />
          </div>

          {/* Action: "+ New Product" & View Mode Toggle */}
          <div className="flex items-center gap-2">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center text-slate-500">
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === "table" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                }`}
                title="List / Table View"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === "grid" ? "bg-white text-slate-900 shadow-xs" : "hover:text-slate-900"
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => {
                setEditingProduct(null);
                setIsFormModalOpen(true);
              }}
              className="flex-1 md:flex-initial justify-center px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 text-xs">
          <div className="hidden sm:flex items-center gap-1.5 text-slate-500 mr-2 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter:</span>
          </div>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full sm:w-auto px-2.5 sm:px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-blue/30 min-w-0"
          >
            <option value="All">All Categories</option>
            {availableCategories.length > 0 ? (
              availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))
            ) : (
              <>
                <option value="Dresses & Outfits">Dresses & Outfits</option>
                <option value="Everyday Basics">Everyday Basics</option>
                <option value="Toys & Games">Toys & Games</option>
                <option value="Accessories">Accessories</option>
              </>
            )}
          </select>

          {/* Stock Status Dropdown */}
          <select
            value={selectedStockStatus}
            onChange={(e) => setSelectedStockStatus(e.target.value)}
            className="w-full sm:w-auto px-2.5 sm:px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-blue/30 min-w-0"
          >
            <option value="All">All Stock Levels</option>
            <option value="in-stock">In Stock (&gt;5)</option>
            <option value="low-stock">Low Stock (1-5)</option>
            <option value="out-of-stock">Out of Stock (0)</option>
          </select>

          {/* Sort By */}
          <div className="col-span-2 sm:col-span-1 sm:ml-auto flex items-center gap-1.5">
            <span className="text-slate-400 flex-shrink-0">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 sm:flex-initial px-2.5 sm:px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            >
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="stock-asc">Stock: Low to High</option>
              <option value="name-asc">Title: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Products Content: List/Table vs Grid */}
      {viewMode === "table" ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Mobile Compact Product List (< md) */}
          <div className="md:hidden divide-y divide-slate-100">
            {isLoading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="p-4 animate-pulse flex gap-3">
                  <div className="w-14 h-14 rounded-xl bg-slate-200 flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                    <div className="h-5 bg-slate-200 rounded w-24" />
                  </div>
                </div>
              ))
            ) : filteredProducts.length === 0 ? (
              <div className="py-10 px-4 text-center text-slate-400 space-y-2">
                <Package className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">No products found</p>
                <p className="text-xs text-slate-500">Try adjusting your search terms or filter criteria.</p>
              </div>
            ) : (
              filteredProducts.map((p) => {
                const isLow = p.stock > 0 && p.stock <= 5;
                const isOut = p.stock === 0 || !p.inStock;

                return (
                  <div key={p.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-start gap-3">
                      <img
                        src={p.images[0] || "/products/sunbeam-tiered-dress.jpg"}
                        alt={p.name}
                        className="w-14 h-14 rounded-xl object-cover border border-slate-200 bg-slate-50 flex-shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/logo.png";
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 line-clamp-1">
                            {p.name}
                          </p>
                          <span
                            className={`text-[10px] font-bold flex-shrink-0 ${
                              p.inStock ? "text-emerald-700" : "text-rose-600"
                            }`}
                          >
                            {p.inStock ? "Active" : "Draft"}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-400">
                          <span className="font-mono">{p.sku}</span>
                          <span>•</span>
                          <span className="truncate">{p.ageGroup}</span>
                          {p.badge && (
                            <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-amber-100 text-amber-800">
                              {p.badge}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1.5">
                          <div className="flex items-baseline gap-1.5">
                            <span className="font-bold text-slate-900 text-sm font-heading">
                              {formatPrice(p.price)}
                            </span>
                            {p.originalPrice && (
                              <span className="text-[11px] text-slate-400 line-through">
                                {formatPrice(p.originalPrice)}
                              </span>
                            )}
                          </div>
                          <AdminBadge
                            variant={isOut ? "rose" : isLow ? "amber" : "emerald"}
                            size="sm"
                            dot
                          >
                            {isOut ? "Out of Stock" : `${p.stock} units`}
                          </AdminBadge>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px] truncate max-w-[160px]">
                        {p.category}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            setEditingProduct(p);
                            setIsFormModalOpen(true);
                          }}
                          className="px-2.5 py-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDuplicateProduct(p)}
                          className="p-1.5 text-slate-500 hover:text-brand-blue hover:bg-blue-50 rounded-lg transition-colors"
                          title="Duplicate Product"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingProduct(p)}
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Product Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4 lg:px-6">Product Item</th>
                  <th className="py-3.5 px-4 lg:px-6">SKU</th>
                  <th className="py-3.5 px-4 lg:px-6">Category</th>
                  <th className="py-3.5 px-4 lg:px-6">Price</th>
                  <th className="py-3.5 px-4 lg:px-6">Stock Level</th>
                  <th className="py-3.5 px-4 lg:px-6">Status</th>
                  <th className="py-3.5 px-4 lg:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {isLoading ? (
                  [1, 2, 3, 4, 5].map((i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="py-4 px-4 lg:px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-slate-200" />
                          <div className="space-y-1.5 flex-1">
                            <div className="h-3.5 bg-slate-200 rounded w-32" />
                            <div className="h-2.5 bg-slate-200 rounded w-20" />
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 lg:px-6"><div className="h-3 bg-slate-200 rounded w-16" /></td>
                      <td className="py-4 px-4 lg:px-6"><div className="h-5 bg-slate-200 rounded w-24" /></td>
                      <td className="py-4 px-4 lg:px-6"><div className="h-4 bg-slate-200 rounded w-16" /></td>
                      <td className="py-4 px-4 lg:px-6"><div className="h-5 bg-slate-200 rounded w-20" /></td>
                      <td className="py-4 px-4 lg:px-6"><div className="h-3 bg-slate-200 rounded w-12" /></td>
                      <td className="py-4 px-4 lg:px-6 text-right"><div className="h-6 bg-slate-200 rounded w-16 ml-auto" /></td>
                    </tr>
                  ))
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 px-6 text-center text-slate-400">
                      <div className="max-w-xs mx-auto space-y-2">
                        <Package className="w-8 h-8 text-slate-300 mx-auto" />
                        <p className="text-sm font-bold text-slate-700">No products found</p>
                        <p className="text-xs text-slate-500">Try adjusting your search terms or filter criteria.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                  const isLow = p.stock > 0 && p.stock <= 5;
                  const isOut = p.stock === 0 || !p.inStock;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Product Thumbnail + Name */}
                      <td className="py-3.5 px-4 lg:px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.images[0] || "/products/sunbeam-tiered-dress.jpg"}
                            alt={p.name}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 bg-slate-50 flex-shrink-0"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/logo.png";
                            }}
                          />
                          <div className="min-w-0 max-w-xs">
                            <p className="font-bold text-slate-900 truncate">{p.name}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {p.badge && (
                                <span className="px-1.5 py-0.2 text-[9px] font-bold rounded bg-amber-100 text-amber-800">
                                  {p.badge}
                                </span>
                              )}
                              <span className="text-[11px] text-slate-400 truncate">
                                {p.ageGroup}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* SKU */}
                      <td className="py-3.5 px-4 lg:px-6 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {p.sku}
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 lg:px-6 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px]">
                          {p.category}
                        </span>
                      </td>

                      {/* Price & Discounts */}
                      <td className="py-3.5 px-4 lg:px-6 whitespace-nowrap">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-bold text-slate-900 text-sm font-heading">
                            {formatPrice(p.price)}
                          </span>
                          {p.originalPrice && (
                            <span className="text-[11px] text-slate-400 line-through">
                              {formatPrice(p.originalPrice)}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Stock Level */}
                      <td className="py-3.5 px-4 lg:px-6 whitespace-nowrap">
                        <AdminBadge
                          variant={isOut ? "rose" : isLow ? "amber" : "emerald"}
                          size="sm"
                          dot
                        >
                          {isOut ? "Out of Stock" : `${p.stock} units`}
                        </AdminBadge>
                      </td>

                      {/* In Stock Active Switch */}
                      <td className="py-3.5 px-4 lg:px-6 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            p.inStock ? "text-emerald-700" : "text-rose-600"
                          }`}
                        >
                          {p.inStock ? "Active" : "Draft"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 lg:px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setIsFormModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Edit Product"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDuplicateProduct(p)}
                            className="p-1.5 text-slate-500 hover:text-brand-blue hover:bg-blue-50 rounded-lg transition-colors"
                            title="Duplicate Product"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingProduct(p)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        </div>
      ) : isLoading ? (
        /* Grid Loading Skeletons */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs animate-pulse space-y-3">
              <div className="aspect-square rounded-2xl bg-slate-200 w-full" />
              <div className="h-3 bg-slate-200 rounded w-20" />
              <div className="h-4 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-200 rounded w-1/2" />
              <div className="pt-3 border-t border-slate-100 flex justify-between">
                <div className="h-5 bg-slate-200 rounded w-16" />
                <div className="h-5 bg-slate-200 rounded w-12" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        /* Grid Empty State */
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-xs text-center space-y-3">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">No products found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            We couldn't find any products matching your search query or selected category filters.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
              setSelectedStockStatus("All");
            }}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        /* Visual Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProducts.map((p) => {
            const isLow = p.stock > 0 && p.stock <= 5;
            const isOut = p.stock === 0 || !p.inStock;

            return (
              <div
                key={p.id}
                className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-100 mb-3">
                    <img
                      src={p.images[0] || "/products/sunbeam-tiered-dress.jpg"}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/logo.png";
                      }}
                    />
                    {p.badge && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold rounded-lg bg-white/95 text-slate-900 shadow-xs">
                        {p.badge}
                      </span>
                    )}
                    <div className="absolute top-2 right-2">
                      <AdminBadge
                        variant={isOut ? "rose" : isLow ? "amber" : "emerald"}
                        size="sm"
                      >
                        {isOut ? "Out of Stock" : `${p.stock} in stock`}
                      </AdminBadge>
                    </div>
                  </div>

                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {p.category}
                  </p>
                  <h4 className="text-sm font-bold text-slate-900 line-clamp-1 mt-0.5">
                    {p.name}
                  </h4>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                    {p.description || "Organic kidswear essential"}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-base font-bold text-slate-900 font-heading">
                      {formatPrice(p.price)}
                    </span>
                    {p.originalPrice && (
                      <span className="ml-1.5 text-xs text-slate-400 line-through">
                        {formatPrice(p.originalPrice)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingProduct(p);
                        setIsFormModalOpen(true);
                      }}
                      className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingProduct(p)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      <ProductFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingProduct(null);
        }}
        product={editingProduct}
        onSave={handleSaveProduct}
      />

      {/* Delete Confirmation Modal */}
      {deletingProduct && (
        <AdminModal
          isOpen={Boolean(deletingProduct)}
          onClose={() => setDeletingProduct(null)}
          title="Delete Product"
          maxWidth="sm"
        >
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-sm font-bold text-slate-900">
                Are you sure you want to delete this product?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                &ldquo;{deletingProduct.name}&rdquo; will be removed from your catalog.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteProduct}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors flex-1"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </AdminModal>
      )}
    </div>
  );
}

