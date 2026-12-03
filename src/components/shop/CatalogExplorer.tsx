"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { PRODUCT_SIZES } from "@/lib/config/business";
import { toBnDigits } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import { ProductCard } from "./ProductCard";

interface CatalogExplorerProps {
  products: CatalogProductDto[];
  basePath?: string;
  initialCategory?: string;
  initialColor?: string;
  initialSize?: string;
  initialSort?: string;
  initialQuery?: string;
}

const COLOR_CHIPS = [
  { key: "সব", swatch: null },
  { key: "ব্ল্যাক", swatch: "#1a1a1c" },
  { key: "গ্রে", swatch: "#6e737b" },
  { key: "নেভি ব্লু", swatch: "#1d3254" },
  { key: "ব্লু", swatch: "#3467a3" },
  { key: "গ্রিন", swatch: "#284d3b" },
  { key: "প্লাম", swatch: "#5a2a47" },
] as const;

export function CatalogExplorer({
  products,
  basePath = "/products",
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

  const hasActiveFilters =
    category !== "all" || color !== "সব" || size !== "all" || sort !== "default" || q.trim() !== "";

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
    router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
  }

  function resetAll() {
    setCategory("all");
    setColor("সব");
    setSize("all");
    setSort("default");
    setQ("");
    router.replace(basePath);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div>
        {/* Minimal Editorial Category Underline Tabs + Search/Sort Bar */}
        <div className="mb-8 border-b border-[var(--peach-line)] pb-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            {/* Category Tabs with Animated Active Underline */}
            <div role="group" aria-label="ক্যাটাগরি" className="flex flex-wrap gap-6 border-b border-[var(--peach-line)] lg:border-0">
              {[
                { key: "all", label: "সব কালেকশন" },
                { key: "panjabi", label: "পাঞ্জাবি" },
                { key: "emirati-thobe", label: "ইমিরাতি থোব" },
              ].map((tab) => {
                const active = category === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setCategory(tab.key);
                      syncUrl({ category: tab.key });
                    }}
                    className={`relative cursor-pointer pb-3 font-[family-name:var(--font-head)] text-sm font-bold tracking-wide transition-colors ${
                      active
                        ? "text-[var(--peach-ink)]"
                        : "text-[var(--peach-muted)] hover:text-[var(--peach-ink)]"
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <motion.span
                        layoutId="skx-catalog-tab"
                        className="absolute right-0 bottom-0 left-0 h-[3px] bg-[var(--orange)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:min-w-[260px]">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--peach-muted)]" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => {
                    const val = e.target.value;
                    setQ(val);
                    syncUrl({ q: val });
                  }}
                  placeholder="খুঁজুন (যেমন: গ্রে, kalo panjabi, thobe)"
                  aria-label="পণ্য খুঁজুন"
                  className="h-11 w-full border border-[var(--peach-line)] bg-[var(--peach-surface)] pr-9 pl-10 text-sm text-[var(--peach-ink)] transition-colors focus-visible:border-[var(--orange)] focus-visible:outline-none"
                />
                {q && (
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      syncUrl({ q: "" });
                    }}
                    aria-label="সার্চ মুছুন"
                    className="absolute top-1/2 right-2.5 grid h-6 w-6 -translate-y-1/2 cursor-pointer place-items-center text-[var(--peach-muted)] hover:text-[var(--peach-ink)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="relative flex items-center border border-[var(--peach-line)] bg-[var(--peach-surface)] px-3">
                <SlidersHorizontal className="mr-2 h-3.5 w-3.5 text-[var(--orange)]" />
                <select
                  value={sort}
                  aria-label="সাজান"
                  onChange={(e) => {
                    const val = e.target.value;
                    setSort(val);
                    syncUrl({ sort: val });
                  }}
                  className="h-11 cursor-pointer bg-transparent text-xs font-bold text-[var(--peach-ink)] outline-none"
                >
                  <option value="default">সাজান: নতুন কালেকশন</option>
                  <option value="price_asc">দাম: কম থেকে বেশি</option>
                  <option value="price_desc">দাম: বেশি থেকে কম</option>
                </select>
              </div>
            </div>
          </div>

          {/* Color Swatches & Size Filters */}
          <div className="mt-5 flex flex-col gap-4 pt-2 lg:flex-row lg:items-center lg:justify-between">
            <div role="group" aria-label="রং ফিল্টার" className="flex flex-wrap items-center gap-2">
              <span className="mr-1 font-[family-name:var(--font-head)] text-[11px] font-bold tracking-wider text-[var(--peach-muted)] uppercase">
                রং:
              </span>
              {COLOR_CHIPS.map((chip) => {
                const active = color === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setColor(chip.key);
                      syncUrl({ color: chip.key });
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-head)] text-xs font-semibold transition-all ${
                      active
                        ? "border-[#161412] bg-[#161412] text-white shadow-2xs"
                        : "border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-ink)] hover:border-[var(--orange)]"
                    }`}
                  >
                    {chip.swatch && (
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: chip.swatch }}
                        className="h-3 w-3 rounded-full ring-1 ring-white/60"
                      />
                    )}
                    {chip.key}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div role="group" aria-label="সাইজ ফিল্টার" className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-[family-name:var(--font-head)] text-[11px] font-bold tracking-wider text-[var(--peach-muted)] uppercase">
                  সাইজ:
                </span>
                <button
                  type="button"
                  aria-pressed={size === "all"}
                  onClick={() => {
                    setSize("all");
                    syncUrl({ size: "all" });
                  }}
                  className={`cursor-pointer rounded-full border px-3.5 py-1 font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
                    size === "all"
                      ? "border-[#161412] bg-[#161412] text-white"
                      : "border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-ink)]"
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
                    className={`cursor-pointer rounded-full border px-3.5 py-1 font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
                      size === sz
                        ? "border-[#161412] bg-[#161412] text-white"
                        : "border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-ink)] hover:border-[var(--orange)]"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="cursor-pointer text-xs font-bold text-[#c4201c] underline underline-offset-4"
                >
                  রিসেট
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Result Count Strip */}
        <div className="mb-6 flex items-center justify-between text-xs font-medium text-[var(--peach-muted)]">
          <span>মোট {toBnDigits(products.length)}টি পোশাক প্রদর্শিত হচ্ছে</span>
          <span>ক্লিক করলেই বিস্তারিত ও লাইভ স্টক</span>
        </div>

        {/* Product Grid (Generous 4-Column Studio Lookbook Grid) */}
        {products.length === 0 ? (
          <div className="border border-[var(--peach-line)] bg-[var(--peach-surface)] px-6 py-16 text-center">
            <p className="text-lg font-semibold text-[var(--peach-ink)]">
              এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি
            </p>
            <p className="mt-1 text-sm text-[var(--peach-muted)]">
              অন্য রঙ, সাইজ বা ক্যাটাগরি বেছে নিয়ে দেখুন।
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="mt-5 cursor-pointer border-b-4 border-[var(--orange)] bg-[#161412] px-6 py-3 font-[family-name:var(--font-head)] text-xs font-bold text-white hover:bg-[var(--red)]"
            >
              সব ফিল্টার রিসেট করুন
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product, idx) => (
              <motion.div
                key={product.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.03, 0.24),
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <ProductCard product={product} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
