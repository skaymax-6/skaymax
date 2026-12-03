"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Plus,
  Save,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";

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
  variants: AdminVariant[];
}

export function AdminProductsClient() {
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newCategory, setNewCategory] = useState<"panjabi" | "emirati-thobe">("panjabi");
  const [newNameBn, setNewNameBn] = useState("");
  const [newDescBn, setNewDescBn] = useState("");
  const [newColors, setNewColors] = useState("");
  const [newPrice, setNewPrice] = useState("2450");
  const [newCardUrl, setNewCardUrl] = useState("");
  const [newFullUrl, setNewFullUrl] = useState("");
  const [newIsNewArrival, setNewIsNewArrival] = useState(true);
  const [newIsFeatured, setNewIsFeatured] = useState(false);
  const [newShowInHero, setNewShowInHero] = useState(true);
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
        setErrorMsg(data.error ?? "পণ্য লোড করা যায়নি।");
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setErrorMsg("নেটওয়ার্ক সমস্যা।");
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
          setErrorMsg(data.error ?? "পণ্য লোড করা যায়নি।");
          return;
        }
        setItems(data.items ?? []);
      })
      .catch(() => {
        if (active) setErrorMsg("নেটওয়ার্ক সমস্যা।");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function uploadImage(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      setErrorMsg(data.error ?? "ছবি আপলোড ব্যর্থ হয়েছে।");
      return null;
    }
    return data.url;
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
          variants: product.variants.map((v) => ({ size: v.size, stock: v.stock })),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "আপডেট ব্যর্থ হয়েছে।");
        return;
      }
      setStatusMsg(`"${product.nameBn}" সেভ হয়েছে এবং স্টোরফ্রন্ট ক্যাশ আপডেট হয়েছে।`);
      await loadProducts();
    } catch {
      setErrorMsg("আপডেট ব্যর্থ হয়েছে।");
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
          isNewArrival: newIsNewArrival,
          isFeatured: newIsFeatured,
          showInHero: newShowInHero,
          stockBySize: newStock,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMsg(data.error ?? "পণ্য তৈরি ব্যর্থ হয়েছে।");
        return;
      }
      setShowCreate(false);
      setNewSlug("");
      setNewNameBn("");
      setNewDescBn("");
      setNewColors("");
      setNewCardUrl("");
      setNewFullUrl("");
      setStatusMsg("নতুন পণ্য তৈরি হয়েছে এবং ওয়েবসাইটে যোগ হয়েছে।");
      await loadProducts();
    } catch {
      setErrorMsg("পণ্য তৈরি ব্যর্থ হয়েছে।");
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

  const filteredProducts = items.filter((p) => {
    if (filterMode === "panjabi" && p.categorySlug !== "panjabi") return false;
    if (filterMode === "emirati-thobe" && p.categorySlug !== "emirati-thobe") return false;
    if (filterMode === "new-arrival" && !p.isNewArrival) return false;
    if (filterMode === "oos" && !p.variants.some((v) => v.stock <= 0)) return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.nameBn.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      p.colorTags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const oosVariantProductsCount = items.filter((p) => p.variants.some((v) => v.stock <= 0)).length;
  const newArrivalsCount = items.filter((p) => p.isNewArrival).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            পণ্য, প্লেসমেন্ট ও স্টক কন্ট্রোল
          </h1>
          <p className="text-sm text-[#5b534e]">
            কোন পণ্য ওয়েবসাইটের কোথায় (New Arrival, Lookbook, Hero) দেখাবে এবং কোন সাইজে Stock ০ (Out of Stock) তা এখান থেকেই সেট করুন।
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-b-4 border-[var(--orange)] bg-[#161412] px-4 py-2.5 text-sm font-bold text-white sm:w-auto"
        >
          <Plus className="h-4 w-4 text-[var(--orange)]" />
          {showCreate ? "বন্ধ করুন" : "নতুন পণ্য যোগ করুন"}
        </button>
      </div>

      {/* Category, Placement & Stock Filter Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#dcd4ca] bg-white p-4 sm:flex-row sm:items-center">
        <div className="skx-rail-scroll flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
          {[
            { key: "all", label: `সব (${toBnDigits(items.length)})` },
            { key: "panjabi", label: "পাঞ্জাবি" },
            { key: "emirati-thobe", label: "ইমিরাতি থোব" },
            { key: "new-arrival", label: `New Arrival (${toBnDigits(newArrivalsCount)})` },
            { key: "oos", label: `Out of Stock সাইজ আছে (${toBnDigits(oosVariantProductsCount)})` },
          ].map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setFilterMode(cat.key)}
              className={`shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
                filterMode === cat.key
                  ? "border-[#161412] bg-[#161412] text-white"
                  : "border-[#dcd4ca] bg-[#faf7f3] text-[#141414]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-[#5b534e]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="পণ্যের নাম, রং বা স্লাগ..."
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
          <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">নতুন পণ্য যোগ করুন</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="grid gap-1 text-sm font-semibold">
              নাম (বাংলা)
              <input
                required
                value={newNameBn}
                onChange={(e) => setNewNameBn(e.target.value)}
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              URL Slug (ইংরেজি)
              <input
                required
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="olive-cotton-panjabi"
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              ক্যাটাগরি
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as "panjabi" | "emirati-thobe")}
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              >
                <option value="panjabi">পাঞ্জাবি</option>
                <option value="emirati-thobe">ইমিরাতি থোব</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="grid gap-1 text-sm font-semibold">
              বিবরণ
              <input
                value={newDescBn}
                onChange={(e) => setNewDescBn(e.target.value)}
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              রঙের ট্যাগ (কমা দিয়ে)
              <input
                value={newColors}
                onChange={(e) => setNewColors(e.target.value)}
                placeholder="ব্ল্যাক, গ্রে"
                className="rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              দাম (টাকা)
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
              কার্ড ছবি URL বা আপলোড
              <div className="flex gap-2">
                <input
                  required
                  value={newCardUrl}
                  onChange={(e) => setNewCardUrl(e.target.value)}
                  placeholder="/images/uploads/..."
                  className="min-w-0 flex-1 rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  আপলোড
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadImage(f);
                      if (url) setNewCardUrl(url);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid gap-1.5 text-sm font-semibold">
              বিস্তারিত ছবি URL বা আপলোড
              <div className="flex gap-2">
                <input
                  value={newFullUrl}
                  onChange={(e) => setNewFullUrl(e.target.value)}
                  placeholder="/images/uploads/..."
                  className="min-w-0 flex-1 rounded-lg border border-[#dcd4ca] px-3 py-2 font-normal"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#dcd4ca] bg-[#faf7f3] px-3 py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  আপলোড
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadImage(f);
                      if (url) setNewFullUrl(url);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 rounded-xl bg-[#faf7f3] p-3 text-xs font-bold">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={newIsNewArrival}
                onChange={(e) => setNewIsNewArrival(e.target.checked)}
              />
              New Arrival (/new-arrivals &amp; র‍্যাক)
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={newIsFeatured}
                onChange={(e) => setNewIsFeatured(e.target.checked)}
              />
              লুকবুক ফিচার্ড
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={newShowInHero}
                onChange={(e) => setNewShowInHero(e.target.checked)}
              />
              হিরো ব্যানার স্লাইডার
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PRODUCT_SIZES.map((sz) => (
              <label key={sz} className="grid gap-1 text-xs font-bold">
                স্টক ({sz})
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
            পণ্য সংরক্ষণ করুন
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#4d4d4d]">লোড হচ্ছে...</p>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-xl border border-[#dcd4ca] bg-white p-8 text-center text-sm text-[#5b534e]">
          কোনো পণ্য পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredProducts.map((product) => {
            const totalStock = product.variants.reduce((s, v) => s + v.stock, 0);
            const allOos = totalStock <= 0;
            return (
              <div
                key={product.id}
                className="grid grid-cols-1 gap-4 rounded-2xl border border-[#dcd4ca] bg-white p-4 sm:p-5 md:grid-cols-[92px_1fr_auto]"
              >
                <div className="space-y-2">
                  <Image
                    src={product.cardImageUrl || "/images/products/n1-card.webp"}
                    alt={product.nameBn}
                    width={92}
                    height={120}
                    className="h-28 w-23 rounded-lg object-cover object-top"
                  />
                  <span
                    className={`block rounded-full px-2 py-0.5 text-center text-[10px] font-bold uppercase ${
                      allOos
                        ? "bg-[#c62828] text-white"
                        : "bg-[#e9f9ef] text-[#14532d]"
                    }`}
                  >
                    {allOos ? "Out of Stock" : `${toBnDigits(totalStock)} পিস স্টক`}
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
                      দাম (৳):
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
                    <span className="text-xs font-medium text-[#5b534e]">
                      {product.categoryNameBn} · {formatBdtBn(product.price)}
                    </span>
                    <Link
                      href={`/products/${product.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#9c4c00] hover:underline"
                    >
                      লাইভ দেখুন <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>

                  {/* Description & Color Tags */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      value={product.descriptionBn ?? ""}
                      onChange={(e) =>
                        updateLocalProduct(product.id, { descriptionBn: e.target.value })
                      }
                      placeholder="পণ্যের বিবরণ (বাংলা)..."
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
                      placeholder="রঙের ট্যাগ (কমা দিয়ে যেমন: ব্ল্যাক, গ্রে)"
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
                      স্টোরে সক্রিয়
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
                      লুকবুক ফিচার্ড
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={product.showInHero}
                        onChange={(e) =>
                          updateLocalProduct(product.id, { showInHero: e.target.checked })
                        }
                      />
                      হিরো স্লাইডার
                    </label>
                  </div>

                  {/* Per-Size Stock Matrix with instant Out of Stock badges */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#5b534e]">
                        সাইজ অনুযায়ী স্টক (০ রাখলেই ওয়েবসাইটে Out of Stock দেখাবে):
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setAllSizesStock(product.id, 0)}
                          className="cursor-pointer rounded border border-[#c62828]/35 bg-[#fdecec] px-2 py-0.5 text-[11px] font-bold text-[#c62828] hover:bg-[#c62828] hover:text-white"
                        >
                          সব ০ করুন (OOS)
                        </button>
                        <button
                          type="button"
                          onClick={() => setAllSizesStock(product.id, 10)}
                          className="cursor-pointer rounded border border-[#15803d]/35 bg-[#e9f9ef] px-2 py-0.5 text-[11px] font-bold text-[#14532d] hover:bg-[#15803d] hover:text-white"
                        >
                          সব ১০ করুন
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
                                <span className="text-[10px] font-bold text-[#9c4c00]">কম স্টক</span>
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

                  {/* Image Uploads */}
                  <div className="flex flex-wrap gap-3 text-xs">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dcd4ca] px-2.5 py-1.5 hover:border-[var(--orange)]">
                      <Upload className="h-3.5 w-3.5" />
                      কার্ড ছবি বদলান
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadImage(f);
                          if (url) updateLocalProduct(product.id, { cardImageUrl: url });
                        }}
                      />
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#dcd4ca] px-2.5 py-1.5 hover:border-[var(--orange)]">
                      <Upload className="h-3.5 w-3.5" />
                      বিস্তারিত ছবি বদলান
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadImage(f);
                          if (url) updateLocalProduct(product.id, { fullImageUrl: url });
                        }}
                      />
                    </label>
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
                    {savingId === product.id ? "সেভ হচ্ছে..." : "সেভ করুন"}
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
