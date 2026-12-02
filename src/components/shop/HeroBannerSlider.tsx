"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import type { CatalogProductDto } from "@/features/catalog/types";

interface HeroBannerSliderProps {
  slides: CatalogProductDto[];
}

export function HeroBannerSlider({ slides }: HeroBannerSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 5000);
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
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="relative h-[490px] overflow-hidden bg-[radial-gradient(560px_420px_at_76%_52%,rgba(255,255,255,0.88),transparent_70%),linear-gradient(135deg,#fcefe2,#f0d6bf)] text-[#141414] sm:h-[460px] md:h-[480px]"
      >
        <div className="relative z-10 mx-auto flex h-full max-w-[1240px] flex-col justify-start px-[5vw] pt-8 md:justify-center md:pt-0">
          <div className="max-w-full md:max-w-[min(480px,44%)]">
            <p className="skx-brise-1 mb-2.5 flex items-center font-[family-name:var(--font-head)] text-[14px] font-bold tracking-[0.06em] text-[#c25e00]">
              <span className="mr-2.5 inline-block h-[2px] w-7 bg-[#c25e00]" aria-hidden="true" />
              নতুন কালেকশন
            </p>
            <h1 className="skx-brise-2 mb-3 font-[family-name:var(--font-head)] text-[28px] leading-[1.22] font-bold text-[#141414] md:text-[clamp(30px,4vw,50px)]">
              প্রতিদিনের স্টাইল,
              <br />
              প্রিমিয়াম পাঞ্জাবি
            </h1>
            <p className="skx-brise-3 mb-5 hidden text-[17px] leading-[1.65] text-[#43372f] md:block">
              কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।
            </p>
            <div className="skx-brise-4 flex flex-wrap items-center gap-3">
              <Link
                href="/products"
                className="inline-block rounded-md border-b-4 border-[var(--orange)] bg-[#141414] px-7 py-3.5 font-[family-name:var(--font-head)] text-base font-bold text-white transition-colors hover:bg-[var(--red)]"
              >
                সব পাঞ্জাবি দেখুন
              </Link>
              {current && (
                <Link
                  href={`/products/${current.slug}`}
                  className="hidden rounded-md border border-[#141414]/25 bg-white/75 px-4 py-3 font-[family-name:var(--font-head)] text-sm font-semibold text-[#141414] backdrop-blur-sm transition-colors hover:bg-white sm:inline-block"
                >
                  {current.nameBn} →
                </Link>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={prevSlide}
          aria-label="আগের স্লাইড"
          className="absolute bottom-3.5 left-3.5 z-30 hidden h-11 w-11 cursor-pointer place-items-center rounded-full bg-white/80 text-[#141414] shadow-md transition-colors hover:bg-white md:grid"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="পরের স্লাইড"
          className="absolute right-3.5 bottom-3.5 z-30 hidden h-11 w-11 cursor-pointer place-items-center rounded-full bg-white/80 text-[#141414] shadow-md transition-colors hover:bg-white md:grid"
        >
          <ChevronRight className="h-6 w-6" />
        </button>

        {/* Fanned interactive photo cards matching reference .btrio */}
        <div className="absolute bottom-10 left-1/2 z-20 h-[44%] w-[94vw] -translate-x-1/2 md:top-1/2 md:right-[max(3vw,calc((100vw-1320px)/2))] md:bottom-auto md:left-auto md:h-[min(92%,440px)] md:w-[min(50%,680px)] md:translate-x-0 md:-translate-y-1/2">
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
                onClick={() => setActiveIndex(idx)}
                animate={{
                  x: `${translateX}%`,
                  y: "-50%",
                  scale: isCurrent ? 1 : 0.9,
                  opacity: abs > 2 ? 0.45 : 1,
                }}
                transition={{
                  type: "spring",
                  stiffness: 220,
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
        </div>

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
