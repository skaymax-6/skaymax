"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import type { StorefrontCmsConfig } from "@/features/cms/schema";
import { ProductCardHoverBar } from "./ProductCardHoverBar";

interface HangerRailSectionProps {
  products: CatalogProductDto[];
  cms: Pick<
    StorefrontCmsConfig,
    "hangerKicker" | "hangerTitle" | "hangerSubtitle" | "deliveryEtaDhakaBn" | "sizeExchangeDays"
  >;
}

function HangerHookSvg() {
  return (
    <svg
      viewBox="0 0 80 56"
      className="pointer-events-none relative z-10 mx-auto -mb-1.5 block h-[52px] w-[72px] text-[var(--rail)]"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M40 3 C40 0, 48 0, 48 6 C48 11, 40 12, 40 18 L40 24"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M40 23 L8 46 Q6 48, 9 50 L71 50 Q74 48, 72 46 Z"
        stroke="currentColor"
        strokeWidth="2.4"
        fill="var(--peach-surface)"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HangerRailSection({ products, cms }: HangerRailSectionProps) {
  const railWrapRef = useRef<HTMLDivElement>(null);
  const [scrollRatio, setScrollRatio] = useState(0);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  if (products.length === 0) return null;

  function updateRailProgress() {
    const el = railWrapRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setScrollRatio(max > 0 ? Math.min(1, Math.max(0, el.scrollLeft / max)) : 0);
  }

  function scrollRail(dir: -1 | 1) {
    const el = railWrapRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.65, behavior: "smooth" });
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
    if (Math.abs(dx) > 6) dragState.current.moved = true;
    el.scrollLeft = dragState.current.scrollLeft - dx;
  }

  function onPointerUp() {
    dragState.current.active = false;
  }

  return (
    <section id="collection" className="pt-12 pb-10 text-center">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-[820px] px-4 sm:px-6 lg:px-8"
      >
        <h2 className="font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,40px)] leading-[1.25] font-bold text-[var(--peach-ink)]">
          {cms.hangerTitle}
        </h2>
        <p className="mt-2 text-base text-[var(--peach-muted)]">
          {cms.hangerSubtitle}
        </p>

        <ul className="mt-5 flex list-none flex-wrap items-center justify-center gap-3 p-0 text-sm font-medium text-[var(--peach-ink)]">
          <li className="rounded border-l-4 border-[var(--orange)] bg-[var(--peach-surface)] px-4 py-2 shadow-[0_6px_16px_-10px_rgba(120,80,40,0.3)]">
            ক্যাশ অন ডেলিভারি
          </li>
          <li className="rounded border-l-4 border-[var(--orange)] bg-[var(--peach-surface)] px-4 py-2 shadow-[0_6px_16px_-10px_rgba(120,80,40,0.3)]">
            সারা দেশে ডেলিভারি ({cms.deliveryEtaDhakaBn})
          </li>
          <li className="rounded border-l-4 border-[var(--orange)] bg-[var(--peach-surface)] px-4 py-2 shadow-[0_6px_16px_-10px_rgba(120,80,40,0.3)]">
            {toBnDigits(cms.sizeExchangeDays)} দিনে সাইজ বদল
          </li>
        </ul>
      </motion.div>

      {/* Hanger Rail */}
      <div className="relative mt-9">
        <button
          type="button"
          onClick={() => scrollRail(-1)}
          aria-label="আগের"
          className="absolute top-[42%] left-3 z-20 hidden h-11 w-11 cursor-pointer place-items-center rounded-full border border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-ink)] shadow-md transition-all hover:border-[var(--orange)] hover:bg-[#171311] hover:text-white md:grid"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollRail(1)}
          aria-label="পরের"
          className="absolute top-[42%] right-3 z-20 hidden h-11 w-11 cursor-pointer place-items-center rounded-full border border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-ink)] shadow-md transition-all hover:border-[var(--orange)] hover:bg-[#171311] hover:text-white md:grid"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          ref={railWrapRef}
          onScroll={updateRailProgress}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="skx-rail-scroll cursor-grab overflow-x-auto pb-6 select-none active:cursor-grabbing"
        >
          <div className="relative mx-auto flex min-w-max justify-start gap-5 px-[5vw] pt-[12px] before:absolute before:top-[16px] before:right-0 before:left-0 before:h-[5px] before:bg-gradient-to-b before:from-[#6b5a4d] before:to-[#29211b] md:justify-center md:gap-8 md:px-[4vw]">
            {products.map((item, idx) => {
              const isOos = !item.inStock;
              return (
                <article
                  key={item.id}
                  style={{ animationDelay: `${Math.min(idx, 6) * 90}ms` }}
                  className="skx-hanger skx-hanger-intro group relative w-[158px] flex-none text-center sm:w-[196px] md:w-[225px]"
                >
                  <HangerHookSvg />

                  <div className="skx-sheen relative overflow-hidden rounded-[4px] border-[5px] border-white bg-[#faf8f5] shadow-[0_18px_28px_-12px_rgba(20,14,10,0.38)] transition-transform duration-300 will-change-transform group-hover:-translate-y-1 group-hover:ring-2 group-hover:ring-[var(--orange)]">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={(e) => {
                        if (dragState.current.moved) {
                          e.preventDefault();
                          dragState.current.moved = false;
                        }
                      }}
                      className="block focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                    >
                      <ViewTransition name={`product-${item.slug}`}>
                        <Image
                          src={item.cardImageUrl}
                          alt={`${item.nameBn} পাঞ্জাবি`}
                          width={535}
                          height={1312}
                          sizes="(max-width: 640px) 178px, 225px"
                          draggable={false}
                          className="aspect-[535/1312] w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                        />
                      </ViewTransition>
                    </Link>

                    {isOos && (
                      <span className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-[#c62828] px-3 py-0.5 font-[family-name:var(--font-head)] text-[11px] font-bold tracking-wider whitespace-nowrap text-white uppercase">
                        Out of Stock
                      </span>
                    )}

                    <ProductCardHoverBar product={item} compact />
                  </div>

                  <Link
                    href={`/products/${item.slug}`}
                    onClick={(e) => {
                      if (dragState.current.moved) {
                        e.preventDefault();
                        dragState.current.moved = false;
                      }
                    }}
                    className="mt-3 block px-1 focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                  >
                    <h3 className="truncate font-[family-name:var(--font-head)] text-[15px] font-semibold text-[var(--peach-ink)] transition-colors group-hover:text-[var(--orange)]">
                      {item.nameBn}
                    </h3>
                    <p className="mt-0.5 text-sm font-bold text-[var(--peach-muted)]">
                      {isOos ? (
                        <span className="text-[#c62828]">স্টকে নেই</span>
                      ) : (
                        formatBdtBn(item.price)
                      )}
                    </p>
                  </Link>
                </article>
              );
            })}
          </div>
        </div>

        {/* Live Rack Drag Indicator */}
        <div className="mx-auto mt-2 flex max-w-[260px] items-center gap-3 px-4">
          <div className="h-[2px] flex-1 overflow-hidden bg-[var(--peach-line)]">
            <div
              className="h-full bg-[var(--orange)] transition-transform duration-150"
              style={{
                width: "36%",
                transform: `translateX(${scrollRatio * 175}%)`,
              }}
            />
          </div>
          <span className="font-[family-name:var(--font-head)] text-[11px] font-semibold tracking-[0.14em] text-[var(--peach-muted)] uppercase">
            Drag Rack
          </span>
        </div>
      </div>
    </section>
  );
}
