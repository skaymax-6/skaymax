"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { PRODUCT_SIZES } from "@/lib/config/business";
import type { CatalogProductDto } from "@/features/catalog/types";
import { ProductCard } from "./ProductCard";

interface CatalogExplorerProps {
  products: CatalogProductDto[];
  initialCategory?: string;
  initialColor?: string;
  initialSize?: string;
  initialSort?: string;
  initialQuery?: string;
}

const COLOR_CHIPS = ["সব", "ব্ল্যাক", "গ্রে", "নেভি ব্লু", "ব্লু", "গ্রিন", "প্লাম"] as const;

export function CatalogExplorer({
  products,
  initialCategory = "all",
  initialColor = "সব",
  initialSize = "all",
  initialSort = "default",
  initialQuery = "",
}: CatalogExplorerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [category, setCategory] = useState(initialCategory);
  const [color, setColor] = useState(initialColor);
  const [size, setSize] = useState(initialSize);
  const [sort, setSort] = useState(initialSort);
  const [q, setQ] = useState(initialQuery);

  function syncUrl(next: {
    category?: string;
    color?: string;
    size?: string;
    sort?: string;
    q?: string;
  }) {
    const params = new URLSearchParams(searchParams.toString());
    const c = next.category ?? category;
    const col = next.color ?? color;
    const sz = next.size ?? size;
    const srt = next.sort ?? sort;
    const qq = next.q ?? q;

    if (c && c !== "all") params.set("category", c);
    else params.delete("category");

    if (col && col !== "সব") params.set("color", col);
    else params.delete("color");

    if (sz && sz !== "all") params.set("size", sz);
    else params.delete("size");

    if (srt && srt !== "default") params.set("sort", srt);
    else params.delete("sort");

    if (qq.trim()) params.set("q", qq.trim());
    else params.delete("q");

    const qs = params.toString();
    router.replace(qs ? `/products?${qs}` : "/products", { scroll: false });
  }

  return (
    <div>
      {/* Filter & Search Toolbar */}
      <div className="mb-8 rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-4 shadow-xs md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* Category Tabs */}
          <div role="group" aria-label="ক্যাটাগরি" className="flex flex-wrap gap-2">
            {[
              { key: "all", label: "সব কালেকশন" },
              { key: "panjabi", label: "পাঞ্জাবি" },
              { key: "emirati-thobe", label: "ইমিরাতি থোব" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={category === tab.key}
                onClick={() => {
                  setCategory(tab.key);
                  syncUrl({ category: tab.key });
                }}
                className={`cursor-pointer rounded-full border px-4 py-2 font-[family-name:var(--font-head)] text-sm font-semibold transition-colors ${
                  category === tab.key
                    ? "border-[#1c1714] bg-[#1c1714] text-white"
                    : "border-[#e3d9cc] bg-white text-[#1c1714] hover:border-[var(--orange)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={q}
              onChange={(e) => {
                const val = e.target.value;
                setQ(val);
                syncUrl({ q: val });
              }}
              placeholder="বাংলা বা ইংরেজিতে খুঁজুন (যেমন: গ্রে, thobe)"
              aria-label="পণ্য খুঁজুন"
              className="h-10 min-w-[220px] flex-1 rounded-lg border border-[#e3d9cc] bg-white px-3.5 text-sm text-[#1c1714] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
            />
            <select
              value={sort}
              aria-label="সাজান"
              onChange={(e) => {
                const val = e.target.value;
                setSort(val);
                syncUrl({ sort: val });
              }}
              className="h-10 rounded-lg border border-[#e3d9cc] bg-white px-3 text-sm font-medium text-[#1c1714]"
            >
              <option value="default">সাজান: ডিফল্ট</option>
              <option value="price_asc">দাম কম → বেশি</option>
              <option value="price_desc">দাম বেশি → কম</option>
            </select>
          </div>
        </div>

        {/* Color & Size Filters */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[#e3d9cc] pt-4 md:flex-row md:items-center md:justify-between">
          <div role="group" aria-label="রং ফিল্টার" className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-bold text-[var(--peach-muted)] uppercase">রং:</span>
            {COLOR_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                aria-pressed={color === chip}
                onClick={() => {
                  setColor(chip);
                  syncUrl({ color: chip });
                }}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-medium transition-colors ${
                  color === chip
                    ? "border-[#1c1714] bg-[#1c1714] text-white"
                    : "border-[#e3d9cc] bg-white text-[#1c1714] hover:border-[var(--orange)]"
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          <div role="group" aria-label="সাইজ ফিল্টার" className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-bold text-[var(--peach-muted)] uppercase">সাইজ:</span>
            <button
              type="button"
              aria-pressed={size === "all"}
              onClick={() => {
                setSize("all");
                syncUrl({ size: "all" });
              }}
              className={`cursor-pointer rounded-md border px-3 py-1 font-[family-name:var(--font-head)] text-xs font-semibold ${
                size === "all"
                  ? "border-[#1c1714] bg-[#1c1714] text-white"
                  : "border-[#e3d9cc] bg-white text-[#1c1714]"
              }`}
            >
              সব
            </button>
            {PRODUCT_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                aria-pressed={size === sz}
                onClick={() => {
                  setSize(sz);
                  syncUrl({ size: sz });
                }}
                className={`cursor-pointer rounded-md border px-3 py-1 font-[family-name:var(--font-head)] text-xs font-semibold ${
                  size === sz
                    ? "border-[#1c1714] bg-[#1c1714] text-white"
                    : "border-[#e3d9cc] bg-white text-[#1c1714] hover:border-[var(--orange)]"
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <div className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-12 text-center">
          <p className="text-lg font-medium text-[var(--peach-muted)]">
            কোনো পণ্য পাওয়া যায়নি। ফিল্টার পরিবর্তন করে আবার দেখুন।
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setColor("সব");
              setSize("all");
              setSort("default");
              setQ("");
              router.replace("/products");
            }}
            className="mt-4 cursor-pointer rounded-md border-b-4 border-[var(--orange)] bg-[#1c1714] px-6 py-2.5 font-[family-name:var(--font-head)] text-sm font-bold text-white"
          >
            সব ফিল্টার রিসেট করুন
          </button>
        </div>
      ) : (
        <MotionConfig reducedMotion="user">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {products.map((product, idx) => (
              <motion.div
                key={product.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: Math.min(idx * 0.03, 0.24), ease: "easeOut" }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        </MotionConfig>
      )}
    </div>
  );
}
