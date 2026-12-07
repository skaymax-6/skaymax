"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Download,
  ExternalLink,
  Images,
  Plus,
  Save,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { CATALOG_PRICES_BDT, PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { formatBdtEn } from "@/lib/money";

interface AdminVariant {
  id: string;
  size: ProductSize;
  sku: string;
  stock: number;
}

interface AdminProduct {
  id: string;
  slug: string;
  categorySlug: string;
  categoryNameBn: string;
  nameBn: string;
  descriptionBn: string | null;
  price: number;
  colorTags: string[];
  searchKeywords: string;
  isActive: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  showInHero: boolean;
  cardImageUrl: string;
  fullImageUrl: string;
  galleryImages?: string[];
  variants: AdminVariant[];
}

export type ProductViewMode =
  | "all"
  | "new-arrival"
  | "panjabi"
  | "emirati-thobe"
  | "hero"
  | "oos";

const VIEW_META: Record<
  ProductViewMode,
  {
    kicker: string;
    title: string;
    subtitle: string;
    defaultCategory: "panjabi" | "emirati-thobe";
    defaultPrice: string;
    addLabel: string;
    storePreviewHref: string;
    storePreviewLabel: string;
  }
> = {
  all: {
    kicker: "Catalog Management",
    title: "All Products & Stock Control",
    subtitle:
      "Manage pricing, descriptions, storefront placements, R2 images, and per-size stock across the entire catalog.",
    defaultCategory: "panjabi",
    defaultPrice: String(CATALOG_PRICES_BDT.panjabi),
    addLabel: "Add Product",
    storePreviewHref: "/products",
    storePreviewLabel: "View Public Catalog",
  },
  "new-arrival": {
    kicker: "New Arrivals Studio",
    title: "New Arrivals & Hanger Rack",
    subtitle:
      "Items shown here populate the Homepage Hanger Rack carousel and the public /new-arrivals page.",
    defaultCategory: "panjabi",
    defaultPrice: String(CATALOG_PRICES_BDT.panjabi),
    addLabel: "Add New Arrival",
    storePreviewHref: "/new-arrivals",
    storePreviewLabel: "Preview /new-arrivals",
  },
  panjabi: {
    kicker: "Signature Panjabi Line",
    title: "Signature Panjabi Catalog",
    subtitle: "Dedicated control center for collar-contrast Panjabis, variants, pricing, and R2 media.",
    defaultCategory: "panjabi",
    defaultPrice: String(CATALOG_PRICES_BDT.panjabi),
    addLabel: "Add Panjabi",
    storePreviewHref: "/products?category=panjabi",
    storePreviewLabel: "View Panjabi Store",
  },
  "emirati-thobe": {
    kicker: "Emirati Thobe Series",
    title: "Emirati Thobe Catalog",
    subtitle: "Dedicated inventory, sizing, color tags, and R2 photos for your Emirati Thobe collection.",
    defaultCategory: "emirati-thobe",
    defaultPrice: String(CATALOG_PRICES_BDT.emiratiThobe),
    addLabel: "Add Emirati Thobe",
    storePreviewHref: "/products?category=emirati-thobe",
    storePreviewLabel: "View Thobe Store",
  },
  hero: {
    kicker: "Homepage Merchandising",
    title: "Hero 5-Card Slider & Lookbook",
    subtitle:
      "The first 5 active Panjabis marked Hero Slider appear in the Homepage 5-card upright hero deck.",
    defaultCategory: "panjabi",
    defaultPrice: String(CATALOG_PRICES_BDT.panjabi),
    addLabel: "Add Hero Product",
    storePreviewHref: "/",
    storePreviewLabel: "Preview Homepage Hero",
  },
  oos: {
    kicker: "Inventory Replenishment",
    title: "Low Stock & Out-of-Stock Triage",
    subtitle: "Products with sizes at 0 stock (Out of Stock) or low inventory (≤ 3 pcs).",
    defaultCategory: "panjabi",
    defaultPrice: String(CATALOG_PRICES_BDT.panjabi),
    addLabel: "Add Product",
    storePreviewHref: "/admin/customers",
    storePreviewLabel: "View Stock Alerts",
  },
};

function escapeCsvCell(value: string | number | boolean): string {
  const s = String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

interface AdminProductsClientProps {
  section?: ProductViewMode;
}

export function AdminProductsClient({ section = "all" }: AdminProductsClientProps) {
  const filterMode = section;
  const meta = VIEW_META[filterMode];

  const [items, setItems] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [allCategoryFilter, setAllCategoryFilter] = useState<"all" | "panjabi" | "emirati-thobe">("all");
  const [zeroStockOnly, setZeroStockOnly] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newCategory, setNewCategory] = useState<"panjabi" | "emirati-thobe">(
    meta.defaultCategory
  );
  const [newNameBn, setNewNameBn] = useState("");
  const [newDescBn, setNewDescBn] = useState("");
  const [newColors, setNewColors] = useState("");
  const [newPrice, setNewPrice] = useState(meta.defaultPrice);
  const [newCardUrl, setNewCardUrl] = useState("");
  const [newFullUrl, setNewFullUrl] = useState("");
  const [newGalleryUrls, setNewGalleryUrls] = useState<string[]>([]);
  const [newGalleryUrlInput, setNewGalleryUrlInput] = useState("");
  const [galleryUrlDrafts, setGalleryUrlDrafts] = useState<Record<string, string>>({});
  const [newIsNewArrival, setNewIsNewArrival] = useState(filterMode === "new-arrival" || filterMode === "all");
  const [newIsFeatured, setNewIsFeatured] = useState(filterMode === "hero");
  const [newShowInHero, setNewShowInHero] = useState(filterMode === "hero" || filterMode === "all");
  const [newStock, setNewStock] = useState<Record<ProductSize, number>>({
    M: 10,
    L: 10,
    XL: 10,
    XXL: 10,
  });

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/products");
      const data = (await res.json()) as { items?: AdminProduct[]; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to load product catalog.");
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setErrorMsg("Network error while loading products.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/products")
      .then(async (res) => {
        const data = (await res.json()) as { items?: AdminProduct[]; error?: string };
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.error ?? "Failed to load product catalog.");
          return;
        }
        setItems(data.items ?? []);
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading products.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function uploadMultipleImages(files: FileList | File[], targetKey: string): Promise<string[]> {
    const list = Array.from(files);
    if (list.length === 0) return [];
    setUploadingKey(targetKey);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      for (const file of list) {
        fd.append("file", file);
      }
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const rawText = await res.text();
      let data: { url?: string; urls?: string[]; storage?: "r2" | "local"; error?: string } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        // Non-JSON response (e.g. 413/500 proxy HTML)
      }

      const uploadedUrls = data.urls ?? (data.url ? [data.url] : []);
      if (!res.ok || uploadedUrls.length === 0) {
        setErrorMsg(data.error ?? `Image upload failed (HTTP ${res.status}).`);
        return [];
      }
      setStatusMsg(
        data.storage === "r2"
          ? `${uploadedUrls.length} image(s) optimized to WebP and uploaded to Cloudflare R2 CDN. Click Save to publish.`
          : `${uploadedUrls.length} image(s) optimized to WebP and uploaded. Click Save to publish.`
      );
      return uploadedUrls;
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `Upload error: ${err.message}` : "Network error while uploading image."
      );
      return [];
    } finally {
      setUploadingKey(null);
    }
  }

  async function uploadImage(file: File, targetKey: string): Promise<string | null> {
    const urls = await uploadMultipleImages([file], targetKey);
    return urls[0] ?? null;
  }

  async function handleSaveProduct(product: AdminProduct) {
    setSavingId(product.id);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameBn: product.nameBn,
          descriptionBn: product.descriptionBn,
          price: product.price,
          colorTags: product.colorTags,
          searchKeywords: product.searchKeywords,
          isActive: product.isActive,
          isNewArrival: product.isNewArrival,
          isFeatured: product.isFeatured,
          showInHero: product.showInHero,
          cardImageUrl: product.cardImageUrl,
          fullImageUrl: product.fullImageUrl,
          galleryImages: product.galleryImages ?? [],
          variants: product.variants.map((v) => ({ size: v.size, stock: v.stock })),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to update product.");
        return;
      }
      setStatusMsg(`Saved "${product.nameBn}" and refreshed storefront cache.`);
      await loadProducts();
    } catch {
      setErrorMsg("Failed to save changes.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    const colorTags = newColors
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: newSlug,
          categorySlug: newCategory,
          nameBn: newNameBn,
          descriptionBn: newDescBn,
          price: Number(newPrice),
          colorTags,
          cardImageUrl: newCardUrl,
          fullImageUrl: newFullUrl || newCardUrl,
          galleryImages: newGalleryUrls,
          isNewArrival: newIsNewArrival,
          isFeatured: newIsFeatured,
          showInHero: newShowInHero,
          stockBySize: newStock,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "Failed to create product.");
        return;
      }
      setShowCreate(false);
      setNewSlug("");
      setNewNameBn("");
      setNewDescBn("");
      setNewColors("");
      setNewCardUrl("");
      setNewFullUrl("");
      setNewGalleryUrls([]);
      setNewGalleryUrlInput("");
      setStatusMsg("New product created and published to the storefront.");
      await loadProducts();
    } catch {
      setErrorMsg("Failed to create product.");
    }
  }

  function updateLocalProduct(id: string, patch: Partial<AdminProduct>) {
    setItems((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function updateLocalVariantStock(productId: string, size: ProductSize, stock: number) {
    setItems((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              variants: p.variants.map((v) => (v.size === size ? { ...v, stock } : v)),
            }
          : p
      )
    );
  }

  function setAllSizesStock(productId: string, stock: number) {
    setItems((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              variants: p.variants.map((v) => ({ ...v, stock })),
            }
          : p
      )
    );
  }

  function exportInventoryCsv() {
    const header = [
      "Slug",
      "Category",
      "Product Name",
      "Price (BDT)",
      "Active",
      "New Arrival",
      "Hero",
      "Lookbook Featured",
      "SKU",
      "Size",
      "Stock",
    ];
    const rows = filteredProducts.flatMap((p) =>
      p.variants.map((v) =>
        [
          p.slug,
          p.categorySlug,
          p.nameBn,
          p.price,
          p.isActive,
          p.isNewArrival,
          p.showInHero,
          p.isFeatured,
          v.sku,
          v.size,
          v.stock,
        ]
          .map(escapeCsvCell)
          .join(",")
      )
    );
    const csv = [header.map(escapeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skaymax-inventory-${filterMode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredProducts = items.filter((p) => {
    if (filterMode === "all" && allCategoryFilter !== "all" && p.categorySlug !== allCategoryFilter) {
      return false;
    }
    if (filterMode === "panjabi" && p.categorySlug !== "panjabi") return false;
    if (filterMode === "emirati-thobe" && p.categorySlug !== "emirati-thobe") return false;
    if (filterMode === "new-arrival" && !p.isNewArrival) return false;
    if (filterMode === "hero" && !p.showInHero && !p.isFeatured) return false;
    if (filterMode === "oos") {
      const hasZero = p.variants.some((v) => v.stock <= 0);
      const hasLow = p.variants.some((v) => v.stock <= 3);
      if (zeroStockOnly ? !hasZero : !hasLow) return false;
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameBn.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      p.colorTags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const panjabiCount = items.filter((p) => p.categorySlug === "panjabi").length;
  const thobeCount = items.filter((p) => p.categorySlug === "emirati-thobe").length;
  const newArrivalsCount = items.filter((p) => p.isNewArrival).length;
  const heroSlots = items
    .filter((p) => p.isActive && p.showInHero && p.categorySlug === "panjabi")
    .slice(0, 5);
  const oosVariantProductsCount = items.filter((p) => p.variants.some((v) => v.stock <= 0)).length;
  const visibleStockTotal = filteredProducts.reduce(
    (sum, p) => sum + p.variants.reduce((s, v) => s + v.stock, 0),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#9c4c00] uppercase">
            {meta.kicker}
          </p>
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            {meta.title}
          </h1>
          <p className="text-sm text-[#5b534e]">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={meta.storePreviewHref}
            target={meta.storePreviewHref.startsWith("/admin") ? undefined : "_blank"}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#dcd4ca] bg-white px-4 py-2.5 text-xs font-bold text-[#141414] hover:border-[var(--orange)]"
          >
            {meta.storePreviewLabel}
            <ExternalLink className="h-3.5 w-3.5 text-[#9c4c00]" />
          </Link>
          <button
            type="button"
            onClick={exportInventoryCsv}
            disabled={filteredProducts.length === 0}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#dcd4ca] bg-white px-4 py-2.5 text-xs font-bold text-[#141414] hover:border-[var(--orange)] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-[#9c4c00]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setNewCategory(meta.defaultCategory);
              setNewPrice(meta.defaultPrice);
              setShowCreate((v) => !v);
            }}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-4 py-2.5 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4 text-[var(--orange)]" />
            {showCreate ? "Close Form" : meta.addLabel}
          </button>
        </div>
      </div>

      {/* Section-Specific Quick Metric Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#dcd4ca] bg-white px-4 py-3">
          <p className="text-[10px] font-bold text-[#5b534e] uppercase">In This Section</p>
          <p className="mt-1 font-[family-name:var(--font-head)] text-xl font-extrabold">
            {filteredProducts.length} items
          </p>
        </div>
        <div className="rounded-xl border border-[#dcd4ca] bg-white px-4 py-3">
          <p className="text-[10px] font-bold text-[#5b534e] uppercase">Total Stock Units</p>
          <p className="mt-1 font-[family-name:var(--font-head)] text-xl font-extrabold text-[#15803d]">
            {visibleStockTotal} pcs
          </p>
        </div>
        <div className="rounded-xl border border-[#dcd4ca] bg-white px-4 py-3">
          <p className="text-[10px] font-bold text-[#5b534e] uppercase">Active New Arrivals</p>
          <p className="mt-1 font-[family-name:var(--font-head)] text-xl font-extrabold text-[#9c4c00]">
            {newArrivalsCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#dcd4ca] bg-white px-4 py-3">
          <p className="text-[10px] font-bold text-[#5b534e] uppercase">OOS Variants</p>
          <p className="mt-1 font-[family-name:var(--font-head)] text-xl font-extrabold text-[#c4201c]">
            {oosVariantProductsCount}
          </p>
        </div>
      </div>

      {/* Dedicated Hero 5-Slot Preview Strip (only on Hero & Featured page) */}
      {filterMode === "hero" && !loading && (
        <section className="rounded-2xl border border-[#dcd4ca] bg-white p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-[family-name:var(--font-head)] text-sm font-bold">
                Live Homepage 5-Card Hero Slots ({heroSlots.length}/5 active)
              </h2>
              <p className="text-xs text-[#5b534e]">
                These Panjabis currently fill the 5 upright slots in your Homepage Hero deck.
              </p>
            </div>
            <Link
              href="/"
              target="_blank"
              className="text-xs font-bold text-[#9c4c00] hover:underline"
            >
              Open Live Hero ↗
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {heroSlots.map((slot, idx) => (
              <div
                key={slot.id}
                className="flex items-center gap-2.5 rounded-xl border border-[#ece6de] bg-[#faf7f3] p-2"
              >
                <Image
                  src={slot.cardImageUrl}
                  alt={slot.nameBn}
                  width={44}
                  height={108}
                  className="aspect-[535/1312] w-10 shrink-0 rounded object-cover object-top"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-[#9c4c00] uppercase">
                    Slot 0{idx + 1}
                  </span>
                  <p className="truncate text-xs font-bold text-[#141414]">{slot.nameBn}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search & Contextual Section Filter Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#dcd4ca] bg-white p-4 sm:flex-row sm:items-center">
        {filterMode === "all" ? (
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "all", label: `All (${items.length})` },
                { key: "panjabi", label: `Panjabi (${panjabiCount})` },
                { key: "emirati-thobe", label: `Emirati Thobe (${thobeCount})` },
              ] as const
            ).map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setAllCategoryFilter(cat.key)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
                  allCategoryFilter === cat.key
                    ? "border-[#161412] bg-[#161412] text-white"
                    : "border-[#dcd4ca] bg-[#faf7f3] text-[#141414] hover:border-[var(--orange)]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        ) : filterMode === "oos" ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setZeroStockOnly(false)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
                !zeroStockOnly
                  ? "border-[#161412] bg-[#161412] text-white"
                  : "border-[#dcd4ca] bg-[#faf7f3] text-[#141414]"
              }`}
            >
              Low Stock &amp; Out of Stock (≤ 3 pcs)
            </button>
            <button
              type="button"
              onClick={() => setZeroStockOnly(true)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
                zeroStockOnly
                  ? "border-[#c4201c] bg-[#c4201c] text-white"
                  : "border-[#dcd4ca] bg-[#faf7f3] text-[#141414]"
              }`}
            >
              Zero Stock Only ({oosVariantProductsCount})
            </button>
          </div>
        ) : (
          <p className="text-xs font-semibold text-[#5b534e]">
            Showing <strong className="text-[#141414]">{filteredProducts.length}</strong> curated item(s) on this dedicated page
          </p>
        )}

        <div className="relative w-full sm:w-72">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#5b534e]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, color, or slug..."
            className="h-9 w-full rounded-lg border border-[#dcd4ca] bg-[#faf7f3] pr-3 pl-9 text-sm focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
          />
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-xl border border-[#15803d]/30 bg-[#e9f9ef] px-4 py-3 text-sm font-semibold text-[#14532d]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-xl border border-[#c4201c]/30 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#c4201c]">
          {errorMsg}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateProduct}
          className="grid gap-4 rounded-2xl border border-[#dcd4ca] bg-white p-5 sm:p-6"
        >
          <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
            Create New Product
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="grid gap-1 text-sm font-semibold">
              Display Title (Storefront)
              <input
                required
                value={newNameBn}
                onChange={(e) => setNewNameBn(e.target.value)}
                placeholder="e.g. অলিভ কটন পাঞ্জাবি"
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              URL Slug (English)
              <input
                required
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="olive-cotton-panjabi"
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Category
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as "panjabi" | "emirati-thobe")}
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              >
                <option value="panjabi">Signature Panjabi</option>
                <option value="emirati-thobe">Emirati Thobe</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="grid gap-1 text-sm font-semibold">
              Subtitle / Description
              <input
                value={newDescBn}
                onChange={(e) => setNewDescBn(e.target.value)}
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Color Tags (Comma-separated)
              <input
                value={newColors}
                onChange={(e) => setNewColors(e.target.value)}
                placeholder="ব্ল্যাক, গ্রে"
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              Price (BDT)
              <input
                type="number"
                min={1}
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-1.5 text-sm font-semibold">
              Full Portrait Card Image URL or Upload
              <div className="flex gap-2">
                <input
                  required
                  value={newCardUrl}
                  onChange={(e) => setNewCardUrl(e.target.value)}
                  placeholder="/api/uploads/... or https://cdn..."
                  className="min-w-0 flex-1 rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingKey === "new-card" ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.currentTarget.value = "";
                      if (!f) return;
                      const url = await uploadImage(f, "new-card");
                      if (url) setNewCardUrl(url);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-1.5 text-sm font-semibold">
              Detail Photo URL or Upload
              <div className="flex gap-2">
                <input
                  value={newFullUrl}
                  onChange={(e) => setNewFullUrl(e.target.value)}
                  placeholder="/api/uploads/... or https://cdn..."
                  className="min-w-0 flex-1 rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingKey === "new-full" ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.currentTarget.value = "";
                      if (!f) return;
                      const url = await uploadImage(f, "new-full");
                      if (url) setNewFullUrl(url);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Extra Gallery Images (Multiple Photos for New Product) */}
          <div className="space-y-2 rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#141414]">
                <Images className="h-4 w-4 text-[var(--orange)]" />
                Extra Product Gallery Photos ({newGalleryUrls.length})
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={newGalleryUrlInput}
                  onChange={(e) => setNewGalleryUrlInput(e.target.value)}
                  placeholder="Paste image URL..."
                  className="w-48 rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1.5 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newGalleryUrlInput.trim();
                    if (!clean) return;
                    setNewGalleryUrls((prev) => Array.from(new Set([...prev, clean])));
                    setNewGalleryUrlInput("");
                  }}
                  className="cursor-pointer rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1.5 font-bold hover:border-[var(--orange)]"
                >
                  + Add URL
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#161412] px-3 py-1.5 font-bold text-white hover:bg-[#9c4c00]">
                  <Upload className="h-3.5 w-3.5 text-[var(--orange)]" />
                  {uploadingKey === "new-gallery" ? "Uploading..." : "Upload Multiple"}
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files || files.length === 0) return;
                      const list = Array.from(files);
                      e.currentTarget.value = "";
                      const urls = await uploadMultipleImages(list, "new-gallery");
                      if (urls.length > 0) {
                        setNewGalleryUrls((prev) => Array.from(new Set([...prev, ...urls])));
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {newGalleryUrls.length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-1">
                {newGalleryUrls.map((url) => (
                  <div
                    key={url}
                    className="group relative h-20 w-16 overflow-hidden rounded-lg border border-[#dcd4ca] bg-white"
                  >
                    <Image src={url} alt="Gallery" fill unoptimized className="object-cover object-top" />
                    <button
                      type="button"
                      onClick={() => setNewGalleryUrls((prev) => prev.filter((u) => u !== url))}
                      aria-label="Remove photo"
                      className="absolute top-1 right-1 grid h-5 w-5 cursor-pointer place-items-center rounded-full bg-black/75 text-white hover:bg-[#c4201c]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4 rounded-xl bg-[#faf7f3] p-3 text-xs font-bold">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={newIsNewArrival}
                onChange={(e) => setNewIsNewArrival(e.target.checked)}
              />
              New Arrival (/new-arrivals &amp; Hanger Rack)
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={newIsFeatured}
                onChange={(e) => setNewIsFeatured(e.target.checked)}
              />
              Lookbook Featured
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={newShowInHero}
                onChange={(e) => setNewShowInHero(e.target.checked)}
              />
              Hero Banner Slider
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PRODUCT_SIZES.map((sz) => (
              <label key={sz} className="grid gap-1 text-xs font-bold">
                Stock ({sz})
                <input
                  type="number"
                  min={0}
                  value={newStock[sz]}
                  onChange={(e) =>
                    setNewStock((prev) => ({ ...prev, [sz]: Math.max(0, Number(e.target.value)) }))
                  }
                  className="rounded-lg border border-[#dcd4ca] px-2.5 py-1.5 text-sm font-normal"
                />
              </label>
            ))}
          </div>

          <button
            type="submit"
            className="w-fit cursor-pointer rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-6 py-2.5 text-sm font-bold text-white"
          >
            Create Product
          </button>
        </form>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-44 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-xl border border-[#dcd4ca] bg-white p-8 text-center text-sm text-[#5b534e]">
          No matching products found in this view.
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredProducts.map((product) => {
            const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);
            const allOos = totalStock <= 0;
            return (
              <div
                key={product.id}
                className="grid grid-cols-1 gap-4 rounded-2xl border border-[#dcd4ca] bg-white p-4 sm:p-5 md:grid-cols-[96px_1fr_auto]"
              >
                <div className="space-y-2">
                  <Image
                    src={product.cardImageUrl || "/images/products/n1-card.webp"}
                    alt={product.nameBn}
                    width={96}
                    height={235}
                    unoptimized
                    className="aspect-[535/1312] w-24 rounded-lg border border-[#ece6de] object-cover object-top"
                  />
                  <span
                    className={`block rounded-full px-2 py-0.5 text-center text-[10px] font-bold uppercase ${
                      allOos
                        ? "bg-[#c62828] text-white"
                        : "bg-[#e9f9ef] text-[#14532d]"
                    }`}
                  >
                    {allOos ? "Out of Stock" : `${totalStock} pcs`}
                  </span>
                </div>

                <div className="min-w-0 space-y-3">
                  {/* Top Title, Price & Preview Link */}
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      value={product.nameBn}
                      onChange={(e) => updateLocalProduct(product.id, { nameBn: e.target.value })}
                      className="w-full rounded-lg border border-[#dcd4ca] px-3 py-1.5 font-[family-name:var(--font-head)] text-base font-bold sm:w-auto"
                    />
                    <label className="flex items-center gap-1.5 text-sm font-semibold">
                      Price (৳):
                      <input
                        type="number"
                        min={1}
                        value={product.price}
                        onChange={(e) =>
                          updateLocalProduct(product.id, { price: Number(e.target.value) })
                        }
                        className="w-24 rounded-lg border border-[#dcd4ca] px-2.5 py-1 text-sm"
                      />
                    </label>
                    <span className="rounded bg-[#faf7f3] px-2 py-0.5 text-xs font-semibold text-[#5b534e]">
                      {product.categorySlug === "emirati-thobe" ? "Emirati Thobe" : "Panjabi"} ·{" "}
                      {formatBdtEn(product.price)}
                    </span>
                    <Link
                      href={`/products/${product.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#9c4c00] hover:underline"
                    >
                      Live View <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  {/* Description & Color Tags */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      value={product.descriptionBn ?? ""}
                      onChange={(e) =>
                        updateLocalProduct(product.id, { descriptionBn: e.target.value })
                      }
                      placeholder="Short storefront subtitle..."
                      className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-1.5 text-xs"
                    />
                    <input
                      value={product.colorTags.join(", ")}
                      onChange={(e) =>
                        updateLocalProduct(product.id, {
                          colorTags: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Color tags (comma-separated)"
                      className="rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-1.5 text-xs"
                    />
                  </div>

                  {/* Website Placement & Availability Controls */}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-[#ece6de] bg-[#faf7f3] px-3.5 py-2.5 text-xs font-semibold">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={product.isActive}
                        onChange={(e) =>
                          updateLocalProduct(product.id, { isActive: e.target.checked })
                        }
                      />
                      Active on Store
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5 text-[#9c4c00]">
                      <input
                        type="checkbox"
                        checked={product.isNewArrival}
                        onChange={(e) =>
                          updateLocalProduct(product.id, { isNewArrival: e.target.checked })
                        }
                      />
                      <Sparkles className="h-3 w-3" />
                      New Arrival
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={product.isFeatured}
                        onChange={(e) =>
                          updateLocalProduct(product.id, { isFeatured: e.target.checked })
                        }
                      />
                      Lookbook Featured
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={product.showInHero}
                        onChange={(e) =>
                          updateLocalProduct(product.id, { showInHero: e.target.checked })
                        }
                      />
                      Hero Slider
                    </label>
                  </div>

                  {/* Per-Size Stock Matrix */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#5b534e]">
                        Stock by Size (0 shows as Out of Stock on Storefront):
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setAllSizesStock(product.id, 0)}
                          className="cursor-pointer rounded border border-[#c62828]/35 bg-[#fdecec] px-2 py-0.5 text-[11px] font-bold text-[#c62828] hover:bg-[#c62828] hover:text-white"
                        >
                          All 0 (OOS)
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllSizesStock(product.id, 5)}
                          className="cursor-pointer rounded border border-[#dcd4ca] bg-white px-2 py-0.5 text-[11px] font-bold text-[#141414] hover:border-[var(--orange)]"
                        >
                          All 5
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllSizesStock(product.id, 10)}
                          className="cursor-pointer rounded border border-[#15803d]/35 bg-[#e9f9ef] px-2 py-0.5 text-[11px] font-bold text-[#14532d] hover:bg-[#15803d] hover:text-white"
                        >
                          All 10
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {PRODUCT_SIZES.map((sz) => {
                        const v = product.variants.find((item) => item.size === sz);
                        const stock = v?.stock ?? 0;
                        const isZero = stock <= 0;
                        return (
                          <label
                            key={sz}
                            className={`flex flex-col gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold ${
                              isZero
                                ? "border-[#c62828]/40 bg-[#fdf2f2]"
                                : stock <= 3
                                  ? "border-[#f28a1e]/45 bg-[#fff7ed]"
                                  : "border-[#dcd4ca] bg-[#f4f4f2]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span>{sz}</span>
                              {isZero ? (
                                <span className="rounded-full bg-[#c62828] px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-white uppercase">
                                  Out of Stock
                                </span>
                              ) : stock <= 3 ? (
                                <span className="text-[10px] font-bold text-[#9c4c00]">Low</span>
                              ) : null}
                            </div>
                            <input
                              type="number"
                              min={0}
                              value={stock}
                              onChange={(e) =>
                                updateLocalVariantStock(
                                  product.id,
                                  sz,
                                  Math.max(0, Number(e.target.value))
                                )
                              }
                              className="w-full rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1 text-right text-sm font-semibold"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Image URLs, Cloudflare R2 Uploads & Multi-Photo Gallery */}
                  <div className="space-y-3 rounded-xl border border-[#ece6de] bg-[#faf7f3] p-3 text-xs">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="grid gap-1">
                        <span className="font-bold text-[#5b534e]">Card Image URL (R2 or /images)</span>
                        <div className="flex gap-1.5">
                          <input
                            value={product.cardImageUrl}
                            onChange={(e) =>
                              updateLocalProduct(product.id, { cardImageUrl: e.target.value })
                            }
                            placeholder="https://cdn.skaymax.com/... or /api/uploads/..."
                            className="min-w-0 flex-1 rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1.5 font-mono text-[11px]"
                          />
                          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1.5 font-bold hover:border-[var(--orange)]">
                            <Upload className="h-3.5 w-3.5 text-[var(--orange)]" />
                            {uploadingKey === `${product.id}:card` ? "..." : "Upload"}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                e.currentTarget.value = "";
                                if (!f) return;
                                const url = await uploadImage(f, `${product.id}:card`);
                                if (url) updateLocalProduct(product.id, { cardImageUrl: url });
                              }}
                            />
                          </label>
                        </div>
                      </div>
                      <div className="grid gap-1">
                        <span className="font-bold text-[#5b534e]">Detail Image URL (R2 or /images)</span>
                        <div className="flex gap-1.5">
                          <input
                            value={product.fullImageUrl}
                            onChange={(e) =>
                              updateLocalProduct(product.id, { fullImageUrl: e.target.value })
                            }
                            placeholder="https://cdn.skaymax.com/... or /api/uploads/..."
                            className="min-w-0 flex-1 rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1.5 font-mono text-[11px]"
                          />
                          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1.5 font-bold hover:border-[var(--orange)]">
                            <Upload className="h-3.5 w-3.5 text-[var(--orange)]" />
                            {uploadingKey === `${product.id}:full` ? "..." : "Upload"}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                e.currentTarget.value = "";
                                if (!f) return;
                                const url = await uploadImage(f, `${product.id}:full`);
                                if (url) updateLocalProduct(product.id, { fullImageUrl: url });
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Multi-Image Gallery per Product */}
                    <div className="border-t border-[#e5ddd2] pt-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#141414]">
                          <Images className="h-3.5 w-3.5 text-[var(--orange)]" />
                          Extra Gallery Images ({(product.galleryImages ?? []).length})
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            value={galleryUrlDrafts[product.id] ?? ""}
                            onChange={(e) =>
                              setGalleryUrlDrafts((prev) => ({
                                ...prev,
                                [product.id]: e.target.value,
                              }))
                            }
                            placeholder="Paste extra image URL..."
                            className="w-44 rounded-lg border border-[#dcd4ca] bg-white px-2 py-1 font-mono text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const draft = (galleryUrlDrafts[product.id] ?? "").trim();
                              if (!draft) return;
                              const next = Array.from(
                                new Set([...(product.galleryImages ?? []), draft])
                              );
                              updateLocalProduct(product.id, { galleryImages: next });
                              setGalleryUrlDrafts((prev) => ({ ...prev, [product.id]: "" }));
                            }}
                            className="cursor-pointer rounded-lg border border-[#dcd4ca] bg-white px-2.5 py-1 font-bold hover:border-[var(--orange)]"
                          >
                            + Add URL
                          </button>
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#161412] px-2.5 py-1 font-bold text-white hover:bg-[#9c4c00]">
                            <Upload className="h-3 w-3 text-[var(--orange)]" />
                            {uploadingKey === `${product.id}:gallery`
                              ? "Uploading..."
                              : "Upload Multiple"}
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const files = e.target.files;
                                if (!files || files.length === 0) return;
                                const list = Array.from(files);
                                e.currentTarget.value = "";
                                const urls = await uploadMultipleImages(
                                  list,
                                  `${product.id}:gallery`
                                );
                                if (urls.length > 0) {
                                  const next = Array.from(
                                    new Set([...(product.galleryImages ?? []), ...urls])
                                  );
                                  updateLocalProduct(product.id, { galleryImages: next });
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {(product.galleryImages ?? []).length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {(product.galleryImages ?? []).map((url) => (
                            <div
                              key={url}
                              className="relative h-16 w-12 overflow-hidden rounded-lg border border-[#dcd4ca] bg-white"
                            >
                              <Image
                                src={url}
                                alt={`${product.nameBn} gallery`}
                                fill
                                unoptimized
                                className="object-cover object-top"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateLocalProduct(product.id, {
                                    galleryImages: (product.galleryImages ?? []).filter(
                                      (u) => u !== url
                                    ),
                                  })
                                }
                                aria-label="Remove gallery photo"
                                className="absolute top-0.5 right-0.5 grid h-4 w-4 cursor-pointer place-items-center rounded-full bg-black/75 text-white hover:bg-[#c4201c]"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start">
                  <button
                    type="button"
                    disabled={savingId === product.id}
                    onClick={() => handleSaveProduct(product)}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--red)] disabled:opacity-50 md:w-auto"
                  >
                    <Save className="h-4 w-4 text-[var(--orange)]" />
                    {savingId === product.id ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
