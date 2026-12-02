"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Plus, Save, Upload } from "lucide-react";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { formatBdtBn } from "@/lib/money";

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
  isActive: boolean;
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

  const [showCreate, setShowCreate] = useState(false);
  const [newSlug, setNewSlug] = useState("");
  const [newCategory, setNewCategory] = useState<"panjabi" | "emirati-thobe">("panjabi");
  const [newNameBn, setNewNameBn] = useState("");
  const [newDescBn, setNewDescBn] = useState("");
  const [newPrice, setNewPrice] = useState("2450");
  const [newCardUrl, setNewCardUrl] = useState("");
  const [newFullUrl, setNewFullUrl] = useState("");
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
          isActive: product.isActive,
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
      setStatusMsg(`"${product.nameBn}" আপডেট হয়েছে (ক্যাশ ক্লিয়ার করা হয়েছে)।`);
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
          cardImageUrl: newCardUrl,
          fullImageUrl: newFullUrl || newCardUrl,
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
      setNewCardUrl("");
      setNewFullUrl("");
      setStatusMsg("নতুন পণ্য যোগ করা হয়েছে।");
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            পণ্য, ছবি ও স্টক ম্যানেজমেন্ট
          </h1>
          <p className="text-sm text-[#4d4d4d]">
            দাম, ছবি বা স্টক আপডেট করলে Redis ক্যাশ স্বয়ংক্রিয়ভাবে পরিষ্কার হয়।
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-4 py-2.5 text-sm font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          {showCreate ? "বন্ধ করুন" : "নতুন পণ্য যোগ করুন"}
        </button>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-lg border border-[#15803d]/30 bg-[#e9f9ef] px-4 py-3 text-sm font-semibold text-[#14532d]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-lg border border-[#c4201c]/30 bg-[#fdecec] px-4 py-3 text-sm font-semibold text-[#c4201c]">
          {errorMsg}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreateProduct}
          className="grid gap-4 rounded-xl border border-[#dcdcd8] bg-white p-6"
        >
          <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">নতুন পণ্য</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="grid gap-1 text-sm font-semibold">
              নাম (বাংলা)
              <input
                required
                value={newNameBn}
                onChange={(e) => setNewNameBn(e.target.value)}
                className="rounded border border-[#dcdcd8] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              URL Slug (ইংরেজি)
              <input
                required
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="olive-cotton-panjabi"
                className="rounded border border-[#dcdcd8] px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-semibold">
              ক্যাটাগরি
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as "panjabi" | "emirati-thobe")}
                className="rounded border border-[#dcdcd8] px-3 py-2 font-normal"
              >
                <option value="panjabi">পাঞ্জাবি</option>
                <option value="emirati-thobe">ইমিরাতি থোব</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className="grid gap-1 text-sm font-semibold md:col-span-2">
              বিবরণ
              <input
                value={newDescBn}
                onChange={(e) => setNewDescBn(e.target.value)}
                className="rounded border border-[#dcdcd8] px-3 py-2 font-normal"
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
                className="rounded border border-[#dcdcd8] px-3 py-2 font-normal"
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
                  className="flex-1 rounded border border-[#dcdcd8] px-3 py-2 font-normal"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#dcdcd8] bg-[#f4f4f2] px-3 py-2 text-xs">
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
                  className="flex-1 rounded border border-[#dcdcd8] px-3 py-2 font-normal"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#dcdcd8] bg-[#f4f4f2] px-3 py-2 text-xs">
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

          <div className="grid grid-cols-4 gap-3">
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
                  className="rounded border border-[#dcdcd8] px-2.5 py-1.5 text-sm font-normal"
                />
              </label>
            ))}
          </div>

          <button
            type="submit"
            className="w-fit cursor-pointer rounded-lg bg-[#141414] px-6 py-2.5 text-sm font-bold text-white"
          >
            পণ্য সংরক্ষণ করুন
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-[#4d4d4d]">লোড হচ্ছে...</p>
      ) : (
        <div className="grid gap-4">
          {items.map((product) => (
            <div
              key={product.id}
              className="grid grid-cols-1 gap-4 rounded-xl border border-[#dcdcd8] bg-white p-5 md:grid-cols-[84px_1fr_auto]"
            >
              <Image
                src={product.cardImageUrl || "/images/products/n1-card.webp"}
                alt={product.nameBn}
                width={84}
                height={112}
                className="h-28 w-21 rounded object-cover object-top"
              />

              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    value={product.nameBn}
                    onChange={(e) => updateLocalProduct(product.id, { nameBn: e.target.value })}
                    className="rounded border border-[#dcdcd8] px-3 py-1.5 font-[family-name:var(--font-head)] text-base font-bold"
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
                      className="w-24 rounded border border-[#dcdcd8] px-2.5 py-1 text-sm"
                    />
                  </label>
                  <label className="flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={product.isActive}
                      onChange={(e) =>
                        updateLocalProduct(product.id, { isActive: e.target.checked })
                      }
                    />
                    সক্রিয়
                  </label>
                  <span className="text-xs text-[#4d4d4d]">
                    {product.categoryNameBn} · {formatBdtBn(product.price)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {PRODUCT_SIZES.map((sz) => {
                    const v = product.variants.find((item) => item.size === sz);
                    const stock = v?.stock ?? 0;
                    return (
                      <label
                        key={sz}
                        className="flex items-center justify-between gap-2 rounded border border-[#dcdcd8] bg-[#f4f4f2] px-3 py-1.5 text-xs font-bold"
                      >
                        <span>{sz}</span>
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
                          className="w-16 rounded border border-[#dcdcd8] bg-white px-2 py-0.5 text-right text-sm font-semibold"
                        />
                      </label>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-3 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#dcdcd8] px-2.5 py-1 hover:border-[var(--orange)]">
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
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#dcdcd8] px-2.5 py-1 hover:border-[var(--orange)]">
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
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--red)] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {savingId === product.id ? "সেভ হচ্ছে..." : "সেভ করুন"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
