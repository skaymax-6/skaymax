"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import type { CatalogProductDto } from "@/features/catalog/types";
import type { StorefrontCmsConfig } from "@/features/cms/schema";
import { MagneticField } from "./AtelierMotion";

interface HeroBannerSliderProps {
  slides: CatalogProductDto[];
  cms: Pick<
    StorefrontCmsConfig,
    "heroEyebrow" | "heroHeadlineLine1" | "heroHeadlineLine2" | "heroSubcopy" | "heroPrimaryCtaLabel"
  >;
}

export function HeroBannerSlider({ slides, cms }: HeroBannerSliderProps) {
  const router = useRouter();
  const cappedSlides = slides.slice(0, 5);
  const count = cappedSlides.length;

  const [activeIndex, setActiveIndex] = useState(() =>
    count >= 3 ? Math.floor(count / 2) : 0
  );
  const [paused, setPaused] = useState(false);

  const safeActiveIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intervalMs = reduced ? 6500 : 4200;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  const prevSlide = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const nextSlide = () => setActiveIndex((prev) => (prev + 1) % count);

  return (
    <section
      aria-label="ব্যানার"
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") prevSlide();
        else if (e.key === "ArrowRight") nextSlide();
      }}
      className="relative overflow-x-clip border-b border-[#ead8c5]/70 bg-[radial-gradient(720px_480px_at_72%_48%,rgba(255,255,255,0.92),transparent_72%),linear-gradient(125deg,#fdf2e6_0%,#fae3cc_54%,#f0d2b6_100%)] text-[#141414]"
    >
      {/* Subtle architectural outer edge arrows on medium+ screens */}
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={prevSlide}
            aria-label="আগের স্লাইড"
            className="absolute top-1/2 left-3 z-30 hidden h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-[#e6d6c4] bg-white/92 text-[#141414] shadow-md backdrop-blur-sm transition-all duration-150 hover:scale-105 hover:border-[var(--orange)] active:scale-95 md:grid xl:left-6 xl:h-11 xl:w-11"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="পরের স্লাইড"
            className="absolute top-1/2 right-3 z-30 hidden h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-[#e6d6c4] bg-white/92 text-[#141414] shadow-md backdrop-blur-sm transition-all duration-150 hover:scale-105 hover:border-[var(--orange)] active:scale-95 md:grid xl:right-6 xl:h-11 xl:w-11"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-8 px-4 pt-8 pb-9 sm:px-6 sm:pt-10 sm:pb-11 md:px-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.18fr)] lg:gap-8 lg:px-12 lg:py-12 xl:py-14">
        {/* Left: Editorial Headline, Subcopy & Signature Dark CTA */}
        <div className="text-center lg:text-left">
          <p className="skx-brise-1 mb-3 inline-flex items-center font-[family-name:var(--font-head)] text-[clamp(12px,1vw,15px)] font-bold tracking-[0.08em] text-[#b85600]">
            <span className="mr-2.5 inline-block h-[2px] w-7 bg-[#b85600]" aria-hidden="true" />
            {cms.heroEyebrow}
          </p>

          <h1 className="skx-brise-2 mb-3.5 font-[family-name:var(--font-head)] text-[clamp(30px,4vw,56px)] leading-[1.15] font-extrabold tracking-[-0.015em] text-[#141414]">
            {cms.heroHeadlineLine1}
            <br />
            {cms.heroHeadlineLine2}
          </h1>

          <p className="skx-brise-3 mx-auto mb-7 max-w-[44ch] text-[clamp(14.5px,1.25vw,18px)] leading-[1.68] text-[#43372f] lg:mx-0">
            {cms.heroSubcopy}
          </p>

          <div className="skx-brise-4 flex items-center justify-center lg:justify-start">
            <MagneticField>
              <Link
                href="/products"
                className="inline-block rounded-lg border-b-4 border-[var(--orange)] bg-[#161412] px-7 py-3.5 font-[family-name:var(--font-head)] text-[14.5px] font-bold text-white shadow-[0_16px_30px_-14px_rgba(20,14,10,0.55)] transition-colors duration-200 hover:bg-[var(--red)] sm:px-9 sm:py-4 sm:text-[16px]"
              >
                {cms.heroPrimaryCtaLabel}
              </Link>
            </MagneticField>
          </div>
        </div>

        {/* Right: Fluid Upright 5-Panel Stepped Showcase matching screenshot */}
        <div className="relative flex flex-col items-center">
          {/* Soft ambient studio halo behind active cards */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-[86%] w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/55 blur-3xl"
          />

          <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.14}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onDragEnd={(_, info) => {
              if (info.offset.x < -40) nextSlide();
              else if (info.offset.x > 40) prevSlide();
            }}
            className="relative h-[225px] w-full max-w-[330px] touch-pan-y select-none sm:h-[305px] sm:max-w-[520px] md:h-[360px] md:max-w-[600px] lg:h-[395px] lg:max-w-[650px] xl:h-[435px] xl:max-w-[720px]"
          >
            {cappedSlides.map((slide, idx) => {
              let offset = idx - safeActiveIndex;
              if (offset > count / 2) offset -= count;
              if (offset <= -count / 2) offset += count;
              const abs = Math.abs(offset);
              const isCurrent = idx === safeActiveIndex;
              const visibleInStage = abs <= 2;

              // Upright stepped showcase spacing (~22% tuck behind adjacent neighbor)
              const xOffsetPercent = offset * 78;

              return (
                <motion.button
                  key={slide.id}
                  type="button"
                  aria-label={slide.nameBn}
                  onClick={() => {
                    if (isCurrent) {
                      router.push(`/products/${slide.slug}`);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  animate={{
                    x: `${-50 + xOffsetPercent}%`,
                    y: "-50%",
                    scale: isCurrent ? 1.08 : abs === 1 ? 0.94 : 0.9,
                    opacity: visibleInStage ? 1 : 0,
                  }}
                  whileHover={{ scale: isCurrent ? 1.1 : 0.96 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 26,
                  }}
                  style={{
                    zIndex: isCurrent ? 30 : 20 - abs,
                    pointerEvents: visibleInStage ? "auto" : "none",
                  }}
                  className={`skx-sheen group absolute top-1/2 left-1/2 aspect-[535/1312] h-[90%] cursor-pointer overflow-hidden bg-white will-change-transform focus-visible:outline-2 focus-visible:outline-[var(--orange)] ${
                    isCurrent
                      ? "rounded-xl border-2 border-white ring-[2.5px] ring-[var(--orange)] shadow-[0_26px_48px_-14px_rgba(20,14,10,0.52)]"
                      : "rounded-lg ring-1 ring-black/10 shadow-[0_14px_26px_-14px_rgba(20,14,10,0.34)]"
                  }`}
                >
                  <Image
                    src={slide.cardImageUrl}
                    alt={`${slide.nameBn} পাঞ্জাবি`}
                    width={535}
                    height={1312}
                    sizes="(max-width: 640px) 92px, (max-width: 1024px) 145px, 185px"
                    priority={isCurrent}
                    loading={isCurrent ? undefined : "lazy"}
                    className={`h-full w-full object-cover object-top ${
                      isCurrent ? "skx-bzoom" : ""
                    }`}
                  />
                </motion.button>
              );
            })}
          </motion.div>

          {/* 5 Crisp Progress Dots centered cleanly beneath the showcase */}
          {count > 1 && (
            <div className="relative z-20 mt-4 flex items-center justify-center gap-2 sm:mt-5">
              {cappedSlides.map((slide, idx) => {
                const active = idx === safeActiveIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`${idx + 1} নম্বর স্লাইড`}
                    aria-current={active ? "true" : undefined}
                    onClick={() => setActiveIndex(idx)}
                    className={`relative h-2.5 cursor-pointer overflow-hidden rounded-full transition-all duration-300 ${
                      active ? "w-9 bg-black/15" : "w-2.5 bg-black/20 hover:bg-black/35"
                    }`}
                  >
                    {active && (
                      <span
                        key={safeActiveIndex}
                        className="skx-bfill absolute inset-0 block bg-[var(--orange)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
