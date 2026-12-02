"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { formatBdtBn } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import { SizeGuideDialog } from "./SizeGuideDialog";

interface HangerRailSectionProps {
  products: CatalogProductDto[];
}

export function HangerRailSection({ products }: HangerRailSectionProps) {
  const railWrapRef = useRef<HTMLDivElement>(null);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<ProductSize>("L");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Drag-to-scroll state
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  if (products.length === 0) return null;

  const activeProduct = products[selectedIdx] ?? products[0];

  function scrollRail(dir: -1 | 1) {
    const el = railWrapRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const el = railWrapRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = railWrapRef.current;
    if (!el || !dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 5) dragState.current.moved = true;
    el.scrollLeft = dragState.current.scrollLeft - dx;
  }

  function onPointerUp() {
    dragState.current.active = false;
  }

  return (
    <>
      <section id="collection" className="pt-9 pb-5 text-center">
        <h2 className="mx-[5vw] mb-1.5 font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,40px)] leading-[1.3] font-bold">
          পাঞ্জাবির নতুন কালেকশন
        </h2>
        <p className="mx-auto px-[5vw] text-base text-[var(--peach-muted)]">
          পছন্দের পাঞ্জাবিতে ট্যাপ করুন। নিচে পুরো ডিটেইল দেখে সাইজ বেছে অর্ডার দিন।
        </p>

        <ul className="mx-[5vw] mt-4 flex list-none flex-wrap justify-center gap-2.5 p-0">
          {["ক্যাশ অন ডেলিভারি", "সারা দেশে ডেলিভারি", "৩ দিনে সাইজ বদল"].map((pill) => (
            <li
              key={pill}
              className="rounded border-l-4 border-[var(--orange)] bg-[var(--peach-surface)] px-3.5 py-1.5 font-[family-name:var(--font-head)] text-sm font-medium shadow-xs"
            >
              {pill}
            </li>
          ))}
        </ul>

        {/* Hanger Rail */}
        <div className="relative mt-7">
          <button
            type="button"
            onClick={() => scrollRail(-1)}
            aria-label="আগের"
            className="absolute top-[42%] left-2.5 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white text-[#222] shadow-md transition-transform hover:scale-105"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => scrollRail(1)}
            aria-label="পরের"
            className="absolute top-[42%] right-2.5 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white text-[#222] shadow-md transition-transform hover:scale-105"
          >
            <ChevronRight className="h-6 w-6" />
          </button>

          <div
            ref={railWrapRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            className="skx-rail-scroll cursor-grab overflow-x-auto pb-8 active:cursor-grabbing"
          >
            <div className="relative mx-auto flex min-w-max justify-start gap-3 px-[5vw] pt-[46px] before:absolute before:top-[46px] before:right-0 before:left-0 before:h-1.5 before:rounded-full before:bg-[var(--rail)] md:justify-center md:gap-[clamp(8px,1.1vw,18px)] md:px-[2vw]">
              {products.map((item, idx) => {
                const isSelected = idx === selectedIdx;
                const isOos = !item.inStock;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={item.nameBn}
                    onClick={() => {
                      if (dragState.current.moved) return;
                      setSelectedIdx(idx);
                      document.getElementById("detail")?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }}
                    style={{ animationDelay: `${idx * 120}ms` }}
                    className="skx-hanger skx-hanger-intro group relative block cursor-pointer text-center"
                  >
                    <span className="relative block">
                      <Image
                        src={item.cardImageUrl}
                        alt={`${item.nameBn} পাঞ্জাবি`}
                        width={535}
                        height={1312}
                        className={`mt-5 block h-[min(46vh,380px)] w-auto rounded border-[6px] bg-white object-cover object-top shadow-[0_18px_26px_-10px_rgba(0,0,0,0.35)] md:h-[clamp(260px,min(44vh,24vw),420px)] ${
                          isSelected
                            ? "border-white ring-4 ring-[var(--orange)] ring-offset-2"
                            : "border-white"
                        }`}
                      />
                      {isOos ? (
                        <span className="absolute top-8 left-1/2 z-10 -translate-x-1/2 rounded-full bg-[#c62828] px-3 py-1 font-[family-name:var(--font-head)] text-xs font-bold whitespace-nowrap text-white shadow">
                          Out of Stock
                        </span>
                      ) : (
                        <span className="pointer-events-none absolute bottom-5 left-1/2 z-10 -translate-x-1/2 translate-y-2 rounded-full border-b-[3px] border-[var(--orange)] bg-[#1c1714] px-5 py-2 font-[family-name:var(--font-head)] text-sm font-bold whitespace-nowrap text-white opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
                          দেখুন ও অর্ডার
                        </span>
                      )}
                    </span>

                    <span className="mt-3 block font-[family-name:var(--font-head)] text-[15px] font-medium">
                      {item.nameBn}
                      <small className="block font-[family-name:var(--font-body)] text-sm text-[var(--peach-muted)]">
                        {isOos ? (
                          <span className="font-bold text-[#c62828]">স্টকে নেই</span>
                        ) : (
                          formatBdtBn(item.price)
                        )}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Inline Detail Preview (matches #detail in reference) */}
      <MotionConfig reducedMotion="user">
        <section
          id="detail"
          aria-live="polite"
          className="mx-auto grid max-w-[1040px] scroll-mt-24 grid-cols-1 items-center gap-8 px-[5vw] pt-4 md:grid-cols-[minmax(0,400px)_1fr] md:gap-12"
        >
          <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-xl bg-white shadow-[0_14px_30px_-12px_rgba(0,0,0,0.35)] md:max-w-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeProduct.id}
                initial={{ opacity: 0.4, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.4, scale: 0.98 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                <ViewTransition name={`product-${activeProduct.slug}`}>
                  <Image
                    src={activeProduct.fullImageUrl}
                    alt={`${activeProduct.nameBn} পাঞ্জাবির বিস্তারিত`}
                    width={1000}
                    height={1200}
                    className="aspect-[1145/1374] w-full object-contain"
                  />
                </ViewTransition>
              </motion.div>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeProduct.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="text-center md:text-left"
            >
              <h2 className="font-[family-name:var(--font-head)] text-[clamp(24px,3vw,32px)] font-bold">
                {activeProduct.nameBn}
              </h2>
              <div className="mt-1 mb-5 font-[family-name:var(--font-head)] text-lg font-medium text-[var(--peach-muted)]">
                {formatBdtBn(activeProduct.price)} · {activeProduct.descriptionBn}
              </div>

              <div
                role="group"
                aria-label="সাইজ"
                className="mb-5 flex justify-center gap-2.5 md:justify-start"
              >
                {PRODUCT_SIZES.map((sz) => {
                  const variant = activeProduct.variants.find((v) => v.size === sz);
                  const out = !variant || variant.stock <= 0;
                  const pressed = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      disabled={out}
                      aria-pressed={pressed}
                      onClick={() => setSelectedSize(sz)}
                      className={`grid h-11 min-w-12 cursor-pointer place-items-center rounded-md border px-3 font-[family-name:var(--font-head)] text-[15px] font-medium transition-all duration-150 active:scale-95 ${
                        out
                          ? "cursor-not-allowed border-[var(--peach-line)] bg-[var(--peach-surface)] opacity-40 line-through"
                          : pressed
                            ? "border-[#1c1714] bg-[#1c1714] text-white"
                            : "border-[var(--peach-line)] bg-white text-[#1c1714] hover:border-[var(--orange)]"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col items-center gap-3 md:items-start">
                <Link
                  href={`/products/${activeProduct.slug}?size=${selectedSize}`}
                  className="inline-block rounded-md border-b-4 border-[var(--orange)] bg-[#1c1714] px-8 py-3.5 font-[family-name:var(--font-head)] text-base font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--red)] active:scale-[0.98]"
                >
                  {activeProduct.inStock ? "বিস্তারিত দেখুন ও অর্ডার করুন" : "বিস্তারিত দেখুন (স্টকে নেই)"}
                </Link>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="cursor-pointer py-1 text-[15px] font-semibold text-[#c4201c] underline"
                >
                  সাইজ গাইড
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </section>
      </MotionConfig>

      <SizeGuideDialog open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </>
  );
}
