"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { STORE_INFO } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import { ProductCardHoverBar } from "./ProductCardHoverBar";

interface HangerRailSectionProps {
  products: CatalogProductDto[];
}

function HangerHookSvg() {
  return (
    <svg
      viewBox="0 0 80 56"
      className="pointer-events-none relative z-10 mx-auto -mb-1.5 block h-[52px] w-[72px] text-[var(--rail)]"
      fill="none"
      aria-hidden="true"
    >
      {/* Hook curved over the horizontal rail */}
      <path
        d="M40 3 C40 0, 48 0, 48 6 C48 11, 40 12, 40 18 L40 24"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Wooden/brass hanger shoulder */}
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

export function HangerRailSection({ products }: HangerRailSectionProps) {
  const railWrapRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  if (products.length === 0) return null;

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
    <section id="collection" className="pt-14 pb-8 text-center">
      <div className="mx-auto max-w-[780px] px-[5vw]">
        <p className="font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
          Curated Garment Rack
        </p>
        <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,40px)] leading-[1.25] font-bold text-[var(--peach-ink)]">
          পাঞ্জাবির নতুন কালেকশন
        </h2>
        <p className="mt-2 text-base text-[var(--peach-muted)]">
          যেকোনো পাঞ্জাবিতে ক্লিক করলে সরাসরি বিস্তারিত, সাইজ ও লাইভ স্টক দেখতে পারবেন।
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-semibold tracking-wide text-[var(--peach-muted)]">
          <span>ক্যাশ অন ডেলিভারি</span>
          <span aria-hidden="true" className="text-[var(--orange)]">•</span>
          <span>ঢাকায় {STORE_INFO.deliveryEtaDhakaBn}</span>
          <span aria-hidden="true" className="text-[var(--orange)]">•</span>
          <span>{toBnDigits(STORE_INFO.sizeExchangeDays)} দিনে সাইজ বদল</span>
          <span aria-hidden="true" className="text-[var(--orange)]">•</span>
          <Link href="/new-arrivals" className="font-bold text-[#b85a00] hover:underline">
            সব New Arrivals দেখুন →
          </Link>
        </div>
      </div>

      {/* Hanger Rail */}
      <div className="relative mt-8">
        <button
          type="button"
          onClick={() => scrollRail(-1)}
          aria-label="আগের"
          className="absolute top-[42%] left-3 z-20 hidden h-11 w-11 cursor-pointer place-items-center rounded-full border border-[var(--peach-line)] bg-[var(--peach-surface)]/90 text-[var(--peach-ink)] shadow-md backdrop-blur-xs transition-transform hover:scale-105 md:grid"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scrollRail(1)}
          aria-label="পরের"
          className="absolute top-[42%] right-3 z-20 hidden h-11 w-11 cursor-pointer place-items-center rounded-full border border-[var(--peach-line)] bg-[var(--peach-surface)]/90 text-[var(--peach-ink)] shadow-md backdrop-blur-xs transition-transform hover:scale-105 md:grid"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          ref={railWrapRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="skx-rail-scroll cursor-grab overflow-x-auto pb-8 select-none active:cursor-grabbing"
        >
          <div className="relative mx-auto flex min-w-max justify-start gap-5 px-[5vw] pt-[12px] before:absolute before:top-[16px] before:right-0 before:left-0 before:h-[5px] before:bg-[var(--rail)] md:justify-center md:gap-8 md:px-[4vw]">
            {products.map((item, idx) => {
              const isOos = !item.inStock;
              return (
                <article
                  key={item.id}
                  style={{ animationDelay: `${idx * 110}ms` }}
                  className="skx-hanger skx-hanger-intro group relative w-[178px] flex-none text-center sm:w-[205px] md:w-[225px]"
                >
                  <HangerHookSvg />

                  <div className="relative overflow-hidden border-[5px] border-white bg-[#faf8f5] shadow-[0_18px_28px_-12px_rgba(20,14,10,0.38)] transition-all duration-300 group-hover:-translate-y-1 group-hover:ring-2 group-hover:ring-[var(--orange)]">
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
                          draggable={false}
                          className="aspect-[3/4] w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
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
      </div>
    </section>
  );
}
