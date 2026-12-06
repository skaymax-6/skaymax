"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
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

export function HangerRailSection({ products, cms }: HangerRailSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const railWrapRef = useRef<HTMLDivElement>(null);
  const [scrollRatio, setScrollRatio] = useState(0);
  const dragState = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || products.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ctxRevert: (() => void) | undefined;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([gsapMod, stMod]) => {
        if (!sectionRef.current) return;
        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const ctx = gsap.context(() => {
          const hangers = gsap.utils.toArray<HTMLElement>(".skx-hanger", section);
          gsap.fromTo(
            hangers,
            { y: 26, opacity: 0, rotate: -3.5 },
            {
              y: 0,
              opacity: 1,
              rotate: 0,
              duration: 0.72,
              stagger: 0.08,
              ease: "power3.out",
              scrollTrigger: {
                trigger: section,
                start: "top 80%",
                once: true,
              },
            }
          );
        }, section);

        ctxRevert = () => ctx.revert();
      }
    );

    return () => ctxRevert?.();
  }, [products.length]);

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
    <MotionConfig reducedMotion="user">
      <section ref={sectionRef} id="collection" className="pt-16 pb-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-[780px] px-4 sm:px-6 lg:px-8"
        >
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#9e4c00] uppercase">
            {cms.hangerKicker}
          </p>
          <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,40px)] leading-[1.25] font-bold text-[var(--peach-ink)]">
            {cms.hangerTitle}
          </h2>
          <p className="mt-2 text-base text-[var(--peach-muted)]">
            {cms.hangerSubtitle}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs font-semibold tracking-wide text-[var(--peach-muted)]">
            <span>ক্যাশ অন ডেলিভারি</span>
            <span aria-hidden="true" className="text-[var(--orange)]">◆</span>
            <span>ঢাকায় {cms.deliveryEtaDhakaBn}</span>
            <span aria-hidden="true" className="text-[var(--orange)]">◆</span>
            <span>{toBnDigits(cms.sizeExchangeDays)} দিনে সাইজ বদল</span>
            <span aria-hidden="true" className="text-[var(--orange)]">◆</span>
            <Link href="/new-arrivals" className="font-bold text-[#9e4c00] hover:underline">
              সব New Arrivals দেখুন →
            </Link>
          </div>
        </motion.div>

        {/* Hanger Rail */}
        <div className="relative mt-9">
          <button
            type="button"
            onClick={() => scrollRail(-1)}
            aria-label="আগের"
            className="absolute top-[42%] left-3 z-20 hidden h-11 w-11 cursor-pointer place-items-center border border-[var(--peach-line)] bg-[var(--peach-surface)]/92 text-[var(--peach-ink)] shadow-md backdrop-blur-xs transition-all hover:border-[var(--orange)] hover:bg-[#171311] hover:text-white md:grid"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollRail(1)}
            aria-label="পরের"
            className="absolute top-[42%] right-3 z-20 hidden h-11 w-11 cursor-pointer place-items-center border border-[var(--peach-line)] bg-[var(--peach-surface)]/92 text-[var(--peach-ink)] shadow-md backdrop-blur-xs transition-all hover:border-[var(--orange)] hover:bg-[#171311] hover:text-white md:grid"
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
              {products.map((item) => {
                const isOos = !item.inStock;
                return (
                  <article
                    key={item.id}
                    className="skx-hanger group relative w-[178px] flex-none text-center sm:w-[205px] md:w-[225px]"
                  >
                    <HangerHookSvg />

                    <div className="skx-sheen relative overflow-hidden border-[5px] border-[#fcf9f4] bg-[#faf8f5] shadow-[0_18px_28px_-12px_rgba(20,14,10,0.38)] transition-all duration-300 group-hover:-translate-y-1.5 group-hover:ring-2 group-hover:ring-[var(--orange)]">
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
          <span className="font-[family-name:var(--font-editorial)] text-[11px] font-semibold tracking-[0.2em] text-[var(--peach-muted)] uppercase italic">
            Drag Rack
          </span>
        </div>
      </div>
    </section>
    </MotionConfig>
  );
}
