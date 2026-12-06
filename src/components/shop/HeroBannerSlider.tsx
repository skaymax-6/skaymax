"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import { formatBdtBn, toBnDigits } from "@/lib/money";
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
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;

  // Depth parallax synced to desktop pointer movement
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPx = useSpring(pointerX, { stiffness: 120, damping: 24 });
  const smoothPy = useSpring(pointerY, { stiffness: 120, damping: 24 });
  const deckTiltY = useTransform(smoothPx, [-1, 1], [-5, 5]);
  const deckTiltX = useTransform(smoothPy, [-1, 1], [4, -4]);
  const backdropShiftX = useTransform(smoothPx, [-1, 1], [14, -14]);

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
  const current = slides[activeIndex];

  function handleStageMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX.set(((e.clientX - rect.left) / rect.width - 0.5) * 2);
    pointerY.set(((e.clientY - rect.top) / rect.height - 0.5) * 2);
  }

  function handleStageLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="ব্যানার"
        aria-roledescription="carousel"
        onPointerMove={handleStageMove}
        onPointerLeave={handleStageLeave}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") prevSlide();
          else if (e.key === "ArrowRight") nextSlide();
        }}
        className="skx-tailor-grid relative h-[560px] overflow-hidden border-b border-[var(--peach-line)] bg-[#f0e8db] text-[#1a1512] sm:h-[500px] md:h-[540px]"
      >
        {/* Subtle studio aperture light + bespoke architectural watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(640px_480px_at_74%_50%,rgba(255,252,247,0.88),transparent_72%)]"
        />
        <motion.span
          aria-hidden="true"
          style={{ x: backdropShiftX }}
          className="pointer-events-none absolute top-1/2 left-[6%] -translate-y-1/2 font-[family-name:var(--font-editorial)] text-[clamp(76px,13vw,180px)] font-semibold tracking-tight text-[#1a1512]/[0.035] italic select-none"
        >
          Atelier
        </motion.span>

        {/* Corner framing hairlines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-4 bottom-4 hidden border border-[#1a1512]/[0.07] md:block lg:inset-x-8"
        />

        <div className="relative z-10 mx-auto flex h-full max-w-[1280px] flex-col justify-start px-4 pt-6 sm:px-6 md:justify-center md:pt-0 lg:px-8">
          <div className="max-w-full md:max-w-[min(510px,46%)]">
            <motion.p
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mb-2.5 flex items-center font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.16em] text-[#9e4c00] uppercase md:text-[13px]"
            >
              <span className="mr-3 inline-block h-[1.5px] w-7 bg-[#9e4c00]" aria-hidden="true" />
              <span>{cms.heroEyebrow}</span>
              <span className="mx-2 text-[#1a1512]/30">·</span>
              <span className="font-[family-name:var(--font-editorial)] text-sm font-semibold italic">
                {toBnDigits(String(activeIndex + 1).padStart(2, "0"))} /{" "}
                {toBnDigits(String(count).padStart(2, "0"))}
              </span>
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 20, clipPath: "inset(0% 0% 18% 0%)" }}
              animate={{ opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)" }}
              transition={{ duration: 0.68, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mb-3 font-[family-name:var(--font-head)] text-[26px] leading-[1.2] font-bold text-[#1a1512] sm:text-[34px] md:text-[clamp(32px,4.1vw,52px)]"
            >
              {cms.heroHeadlineLine1}
              <br />
              <span className="relative inline-block">
                {cms.heroHeadlineLine2}
                <svg
                  viewBox="0 0 260 12"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full text-[var(--orange)]"
                  fill="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M3 8.5 Q 85 2, 165 6.5 T 256 4.5"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mb-6 hidden text-[16px] leading-[1.7] text-[#453a31] md:block"
            >
              {cms.heroSubcopy}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-wrap items-center gap-3"
            >
              <MagneticField strength={8}>
                <Link
                  href="/products"
                  className="group relative inline-flex items-center gap-2 overflow-hidden border-b-[3px] border-[var(--orange)] bg-[#171311] px-6 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold tracking-wide text-white transition-colors hover:bg-[var(--red)] md:px-7 md:py-3.5 md:text-[15px]"
                >
                  <span>{cms.heroPrimaryCtaLabel}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </MagneticField>

              {current && (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link
                      href={`/products/${current.slug}`}
                      className="inline-flex items-center gap-2 border border-[#1a1512]/25 bg-[#fcf9f4]/90 px-4 py-3 font-[family-name:var(--font-head)] text-xs font-semibold text-[#1a1512] backdrop-blur-xs transition-all duration-200 hover:border-[var(--orange)] hover:bg-white md:text-sm"
                    >
                      <span>{current.nameBn}</span>
                      <span className="text-[#9e4c00]">{formatBdtBn(current.price)}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </motion.div>
                </AnimatePresence>
              )}
            </motion.div>
          </div>
        </div>

        {/* Minimal Atelier Side Navigation */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="আগের স্লাইড"
          className="absolute bottom-5 left-5 z-30 hidden h-10 w-10 cursor-pointer place-items-center border border-[#1a1512]/20 bg-[#fcf9f4]/90 text-[#1a1512] transition-all duration-200 hover:border-[var(--orange)] hover:bg-[#171311] hover:text-white active:scale-95 md:grid lg:left-10"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="পরের স্লাইড"
          className="absolute right-5 bottom-5 z-30 hidden h-10 w-10 cursor-pointer place-items-center border border-[#1a1512]/20 bg-[#fcf9f4]/90 text-[#1a1512] transition-all duration-200 hover:border-[var(--orange)] hover:bg-[#171311] hover:text-white active:scale-95 md:grid lg:right-10"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Fanned Interactive Atelier Photo Deck with Mouse 3D Parallax */}
        <motion.div
          style={{
            perspective: 1100,
            rotateX: deckTiltX,
            rotateY: deckTiltY,
          }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onDragEnd={(_, info) => {
            if (info.offset.x < -45) nextSlide();
            else if (info.offset.x > 45) prevSlide();
          }}
          className="absolute bottom-11 left-1/2 z-20 h-[43%] w-[90vw] -translate-x-1/2 touch-pan-y md:top-1/2 md:right-[max(2.5rem,calc((100vw-1280px)/2+2.5rem))] md:bottom-auto md:left-auto md:h-[min(88%,445px)] md:w-[min(48%,640px)] md:translate-x-0 md:-translate-y-1/2"
        >
          {slides.map((slide, idx) => {
            let offset = idx - activeIndex;
            if (offset > count / 2) offset -= count;
            if (offset <= -count / 2) offset += count;
            const abs = Math.abs(offset);
            const isCurrent = idx === activeIndex;
            const stepX = count > 1 ? Math.min(72, 290 / (count - 1)) : 72;
            const translateX = -50 + offset * stepX;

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
                  x: `${translateX}%`,
                  y: `${-50 + abs * 2.8}%`,
                  scale: isCurrent ? 1 : Math.max(0.83, 0.9 - abs * 0.03),
                  rotate: isCurrent ? 0 : offset * 2.8,
                  opacity: abs > 2 ? 0.35 : 1,
                }}
                whileHover={{ scale: isCurrent ? 1.025 : 0.94, y: "-52%" }}
                transition={{
                  type: "spring",
                  stiffness: 230,
                  damping: 25,
                }}
                style={{ zIndex: isCurrent ? 40 : 20 - abs }}
                className={`skx-sheen group absolute top-1/2 left-1/2 aspect-[535/1312] h-[94%] cursor-pointer overflow-hidden rounded-[3px] border-[4px] border-[#fcf9f4] bg-[#fcf9f4] focus-visible:outline-2 focus-visible:outline-[var(--orange)] ${
                  isCurrent
                    ? "ring-2 ring-[var(--orange)] shadow-[0_28px_48px_-16px_rgba(20,14,10,0.48)]"
                    : "shadow-[0_14px_28px_-16px_rgba(20,14,10,0.32)]"
                }`}
              >
                <Image
                  src={slide.cardImageUrl}
                  alt={`${slide.nameBn} পাঞ্জাবি`}
                  width={535}
                  height={1312}
                  priority={idx === 0}
                  className={`h-full w-full object-cover object-top ${
                    isCurrent ? "skx-bzoom" : ""
                  }`}
                />
                {isCurrent && (
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/75 via-black/25 to-transparent px-3 pt-6 pb-2.5 text-left text-white md:block">
                    <span className="block font-[family-name:var(--font-head)] text-[10px] font-bold tracking-[0.16em] text-[#ffd8b0] uppercase">
                      Studio Piece {toBnDigits(idx + 1)}
                    </span>
                    <span className="block truncate font-[family-name:var(--font-head)] text-xs font-semibold">
                      {slide.nameBn}
                    </span>
                  </span>
                )}
              </motion.button>
            );
          })}
        </motion.div>

        {/* Bottom Progress Hairlines & Scroll Thread Hint */}
        <div className="absolute right-0 bottom-4 left-0 z-30 flex items-center justify-center gap-2">
          {slides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                aria-label={`${idx + 1} নম্বর স্লাইড`}
                aria-current={active ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={`relative h-[3px] cursor-pointer overflow-hidden transition-all duration-300 ${
                  active ? "w-10 bg-black/20" : "w-3 bg-black/20 hover:bg-black/45"
                }`}
              >
                {active && (
                  <span
                    key={activeIndex}
                    className="skx-bfill absolute inset-0 block bg-[var(--orange)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>
    </MotionConfig>
  );
}
