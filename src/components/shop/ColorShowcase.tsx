"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { ArrowRight } from "lucide-react";
import { formatBdtBn } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import { InteractiveTiltCard, MagneticField } from "./AtelierMotion";

interface ColorShowcaseProps {
  products: CatalogProductDto[];
}

const SWATCH_HEX_BY_KEY: Record<string, { labelBn: string; hex: string }> = {
  n1: { labelBn: "সিলভার ও ব্ল্যাক", hex: "#1c1c1e" },
  n2: { labelBn: "ডেনিম ব্লু", hex: "#355e8c" },
  n3: { labelBn: "অ্যাশ গ্রে", hex: "#767b82" },
  n4: { labelBn: "বটল গ্রিন", hex: "#284d3b" },
  t1: { labelBn: "চারকোল থোব", hex: "#3a393e" },
  t2: { labelBn: "রয়েল নেভি থোব", hex: "#1b2b48" },
};

export function ColorShowcase({ products }: ColorShowcaseProps) {
  const featuredList = products.filter((p) => p.referenceKey && SWATCH_HEX_BY_KEY[p.referenceKey]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = featuredList.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const id = window.setInterval(() => {
      setSelectedIdx((prev) => (prev + 1) % count);
    }, 4200);
    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  const active = featuredList[selectedIdx] ?? featuredList[0];
  const swatchMeta = active.referenceKey ? SWATCH_HEX_BY_KEY[active.referenceKey] : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="পছন্দের রঙ অনুযায়ী দেখুন"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="mx-auto mt-20 max-w-[1280px] px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 items-center gap-10 border border-[var(--peach-line)] bg-[var(--peach-surface)] p-6 md:grid-cols-[1.05fr_minmax(0,440px)] md:p-12">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#b85a00] uppercase">
              Palette Studio
            </p>
            <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,36px)] leading-tight font-bold text-[var(--peach-ink)]">
              আপনার পছন্দের রঙ বেছে নিন
            </h2>
            <p className="mt-2.5 max-w-[46ch] text-sm leading-relaxed text-[var(--peach-muted)] md:text-base">
              রঙের সোয়াচে ট্যাপ করে লাইভ লুক প্রিভিউ দেখুন। প্রতিটি রঙেই রয়েছে M থেকে XXL পর্যন্ত
              নিখুঁত ফিটিং।
            </p>

            {/* Color Swatch Selector with Shared Morphing Backdrop */}
            <div className="mt-7 flex flex-wrap gap-2.5" role="group" aria-label="রঙ নির্বাচন">
              {featuredList.map((item, idx) => {
                const meta = item.referenceKey ? SWATCH_HEX_BY_KEY[item.referenceKey] : null;
                const isSelected = idx === selectedIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedIdx(idx)}
                    className={`group relative flex cursor-pointer items-center gap-2.5 border px-3.5 py-2 transition-colors ${
                      isSelected
                        ? "border-[#161412] text-white"
                        : "border-[var(--peach-line)] bg-[var(--peach-bg)] text-[var(--peach-ink)] hover:border-[var(--orange)]"
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="skx-swatch-pill"
                        transition={{ type: "spring", stiffness: 360, damping: 30 }}
                        className="absolute inset-0 bg-[#161412]"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: meta?.hex ?? "#2b2b2b" }}
                      className="relative z-10 h-4 w-4 shrink-0 rounded-full ring-2 ring-white/80 transition-transform duration-200 group-hover:scale-110"
                    />
                    <span className="relative z-10 font-[family-name:var(--font-head)] text-xs font-bold">
                      {meta?.labelBn ?? item.nameBn}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Product Details Strip */}
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="mt-8 border-t border-[var(--peach-line)] pt-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-[family-name:var(--font-head)] text-xs font-bold tracking-wider text-[#b85a00] uppercase">
                      {active.categoryNameBn} · {swatchMeta?.labelBn ?? ""}
                    </span>
                    <h3 className="mt-0.5 font-[family-name:var(--font-head)] text-xl font-bold text-[var(--peach-ink)]">
                      {active.nameBn}
                    </h3>
                  </div>
                  <span className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--peach-ink)]">
                    {formatBdtBn(active.price)}
                  </span>
                </div>

                {active.descriptionBn && (
                  <p className="mt-1.5 text-sm text-[var(--peach-muted)]">{active.descriptionBn}</p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <MagneticField strength={7}>
                    <Link
                      href={`/products/${active.slug}`}
                      className="inline-flex items-center gap-2 border-b-[3px] border-[var(--orange)] bg-[#161412] px-6 py-3 font-[family-name:var(--font-head)] text-xs font-bold tracking-wider text-white uppercase transition-colors hover:bg-[var(--red)]"
                    >
                      <span>বিস্তারিত দেখুন</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </MagneticField>
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-1.5 border border-[var(--peach-line)] px-5 py-3 font-[family-name:var(--font-head)] text-xs font-bold text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)]"
                  >
                    সব রঙ ও ফিল্টার
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Live Animated 3D Tilt Studio Image Stage */}
          <InteractiveTiltCard intensity={4.5}>
            <div className="relative overflow-hidden border border-[var(--peach-line)] bg-[#efe8de]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0.35, clipPath: "inset(0% 0% 8% 0%)", scale: 1.03 }}
                  animate={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
                  exit={{ opacity: 0.35, scale: 0.98 }}
                  transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Link href={`/products/${active.slug}`} className="skx-sheen group block">
                    <Image
                      src={active.fullImageUrl}
                      alt={active.nameBn}
                      width={900}
                      height={1080}
                      className="aspect-[4/4.6] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
          </InteractiveTiltCard>
        </div>
      </section>
    </MotionConfig>
  );
}
