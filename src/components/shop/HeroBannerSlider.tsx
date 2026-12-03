"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";

interface HeroBannerSliderProps {
  slides: CatalogProductDto[];
}

export function HeroBannerSlider({ slides }: HeroBannerSliderProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intervalMs = reduced ? 6000 : 3800;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  const prevSlide = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const nextSlide = () => setActiveIndex((prev) => (prev + 1) % count);
  const current = slides[activeIndex];

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="ব্যানার"
        aria-roledescription="carousel"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") prevSlide();
          else if (e.key === "ArrowRight") nextSlide();
        }}
        className="relative h-[535px] overflow-hidden bg-[radial-gradient(560px_420px_at_76%_52%,rgba(255,255,255,0.88),transparent_70%),linear-gradient(135deg,#fcefe2,#f0d6bf)] text-[#141414] sm:h-[470px] md:h-[490px]"
      >
        <div className="relative z-10 mx-auto flex h-full max-w-[1280px] flex-col justify-start px-4 pt-6 sm:px-6 md:justify-center md:pt-0 lg:px-8">
          <div className="max-w-full md:max-w-[min(480px,44%)]">
            <p className="skx-brise-1 mb-2 flex items-center font-[family-name:var(--font-head)] text-[13px] font-bold tracking-[0.06em] text-[#c25e00] md:text-[14px]">
              <span className="mr-2.5 inline-block h-[2px] w-6 bg-[#c25e00] md:w-7" aria-hidden="true" />
              নতুন কালেকশন · {toBnDigits(String(activeIndex + 1).padStart(2, "0"))}/
              {toBnDigits(String(count).padStart(2, "0"))}
            </p>
            <h1 className="skx-brise-2 mb-3 font-[family-name:var(--font-head)] text-[26px] leading-[1.2] font-bold text-[#141414] sm:text-[32px] md:text-[clamp(30px,4vw,50px)]">
              প্রতিদিনের স্টাইল,
              <br />
              প্রিমিয়াম পাঞ্জাবি
            </h1>
            <p className="skx-brise-3 mb-5 hidden text-[17px] leading-[1.65] text-[#43372f] md:block">
              কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।
            </p>
            <div className="skx-brise-4 flex flex-wrap items-center gap-2.5 md:gap-3">
              <Link
                href="/products"
                className="inline-block rounded-md border-b-4 border-[var(--orange)] bg-[#141414] px-5 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--red)] active:scale-[0.98] md:px-7 md:py-3.5 md:text-base"
              >
                সব পাঞ্জাবি দেখুন
              </Link>
              {current && (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="sm:block"
                  >
                    <Link
                      href={`/products/${current.slug}`}
                      className="inline-block rounded-md border border-[#141414]/25 bg-white/80 px-3.5 py-2.5 font-[family-name:var(--font-head)] text-xs font-semibold text-[#141414] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white md:px-4 md:py-3 md:text-sm"
                    >
                      {current.nameBn} · {formatBdtBn(current.price)} →
                    </Link>
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={prevSlide}
          aria-label="আগের স্লাইড"
          className="absolute bottom-3.5 left-3.5 z-30 hidden h-11 w-11 cursor-pointer place-items-center rounded-full bg-white/85 text-[#141414] shadow-md transition-all duration-200 hover:scale-105 hover:bg-white active:scale-95 md:grid"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="পরের স্লাইড"
          className="absolute right-3.5 bottom-3.5 z-30 hidden h-11 w-11 cursor-pointer place-items-center rounded-full bg-white/85 text-[#141414] shadow-md transition-all duration-200 hover:scale-105 hover:bg-white active:scale-95 md:grid"
        >
          <ChevronRight className="h-6 w-6" />
        </button>

        {/* Fanned interactive photo cards with swipe gesture & auto-cycle */}
        <motion.div
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.18}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onDragEnd={(_, info) => {
            if (info.offset.x < -45) nextSlide();
            else if (info.offset.x > 45) prevSlide();
          }}
          className="absolute bottom-11 left-1/2 z-20 h-[42%] w-[90vw] -translate-x-1/2 touch-pan-y md:top-1/2 md:right-[max(2rem,calc((100vw-1280px)/2+2rem))] md:bottom-auto md:left-auto md:h-[min(92%,440px)] md:w-[min(50%,680px)] md:translate-x-0 md:-translate-y-1/2"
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
                  y: `${-50 + abs * 2.5}%`,
                  scale: isCurrent ? 1 : Math.max(0.84, 0.91 - abs * 0.03),
                  rotate: isCurrent ? 0 : offset * 2.4,
                  opacity: abs > 2 ? 0.4 : 1,
                }}
                whileHover={{ scale: isCurrent ? 1.02 : 0.94 }}
                transition={{
                  type: "spring",
                  stiffness: 240,
                  damping: 26,
                }}
                style={{ zIndex: isCurrent ? 40 : 20 - abs }}
                className={`absolute top-1/2 left-1/2 aspect-[535/1312] h-[92%] cursor-pointer overflow-hidden rounded-2xl bg-white focus-visible:outline-2 focus-visible:outline-[var(--orange)] ${
                  isCurrent
                    ? "ring-[3px] ring-[var(--orange)] shadow-[0_24px_40px_-14px_rgba(0,0,0,0.5)]"
                    : "shadow-[0_14px_28px_-16px_rgba(0,0,0,0.35)]"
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
              </motion.button>
            );
          })}
        </motion.div>

        {/* Progress dots */}
        <div className="absolute right-0 bottom-3.5 left-0 z-30 flex justify-center gap-2">
          {slides.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                aria-label={`${idx + 1} নম্বর স্লাইড`}
                aria-current={active ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={`relative h-2.5 cursor-pointer overflow-hidden rounded-full transition-all duration-300 ${
                  active ? "w-9 bg-black/20" : "w-2.5 bg-black/25 hover:bg-black/40"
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
