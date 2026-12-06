"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion, MotionConfig } from "motion/react";
import { ArrowRight } from "lucide-react";
import { CATALOG_PRICES_BDT } from "@/lib/config/business";
import { formatBdtBn } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import { InteractiveTiltCard, MaskReveal } from "./AtelierMotion";

interface LookbookHighlightProps {
  featuredPanjabi?: CatalogProductDto;
  featuredThobe?: CatalogProductDto;
}

export function LookbookHighlight({
  featuredPanjabi,
  featuredThobe,
}: LookbookHighlightProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ctxRevert: (() => void) | undefined;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([gsapMod, stMod]) => {
        if (!sectionRef.current) return;
        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const ctx = gsap.context(() => {
          const imgs = gsap.utils.toArray<HTMLElement>(".skx-lookbook-parallax", section);
          imgs.forEach((img, idx) => {
            gsap.fromTo(
              img,
              { yPercent: idx === 0 ? -4 : -6, scale: 1.08 },
              {
                yPercent: idx === 0 ? 5 : 4,
                scale: 1.03,
                ease: "none",
                scrollTrigger: {
                  trigger: img.parentElement ?? section,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.7,
                },
              }
            );
          });
        }, section);

        ctxRevert = () => ctx.revert();
      }
    );

    return () => ctxRevert?.();
  }, []);

  if (!featuredPanjabi && !featuredThobe) return null;

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        aria-label="এডিটোরিয়াল লুকবুক"
        className="mx-auto mt-16 max-w-[1280px] px-4 sm:px-6 lg:px-8"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--peach-line)] pb-4"
        >
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#9e4c00] uppercase">
              SkayMax Lookbook{" "}
              <span className="font-[family-name:var(--font-editorial)] text-sm font-normal normal-case italic">
                · Issue 01
              </span>
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(22px,3vw,32px)] font-bold text-[var(--peach-ink)]">
              উৎসব ও প্রতিদিনের আভিজাত্য
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] transition-colors hover:text-[var(--orange)]"
          >
            সব কালেকশন দেখুন <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
          {featuredPanjabi && (
            <MaskReveal>
              <InteractiveTiltCard intensity={3.5}>
                <Link
                  href={`/products/${featuredPanjabi.slug}`}
                  className="skx-sheen group relative block aspect-[4/4.4] overflow-hidden border border-[var(--peach-line)] bg-[#efe8de]"
                >
                  <Image
                    src={featuredPanjabi.fullImageUrl}
                    alt={featuredPanjabi.nameBn}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="skx-lookbook-parallax object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/15 to-transparent" />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-4 left-4 border border-white/25 bg-black/35 px-2.5 py-1 font-[family-name:var(--font-editorial)] text-[11px] font-semibold tracking-[0.2em] text-[#ffd8b0] uppercase italic backdrop-blur-xs"
                  >
                    LOOK 01
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-8">
                    <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#ffb86c] uppercase">
                      Contrast Collar Craft · {formatBdtBn(CATALOG_PRICES_BDT.panjabi)}
                    </p>
                    <h3 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold md:text-3xl">
                      {featuredPanjabi.nameBn}
                    </h3>
                    <p className="mt-1.5 text-sm text-white/80">
                      কলার ও কাফের আলাদা টেক্সচার ফিনিশ — সরাসরি পণ্যের বিবরণ দেখুন
                    </p>
                    <span className="mt-4 inline-flex items-center gap-2 border-b border-[var(--orange)] pb-1 font-[family-name:var(--font-head)] text-xs font-bold tracking-wider uppercase transition-transform group-hover:translate-x-1.5">
                      বিস্তারিত ও সাইজ দেখুন <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </InteractiveTiltCard>
            </MaskReveal>
          )}

          {featuredThobe && (
            <MaskReveal delay={0.1}>
              <InteractiveTiltCard intensity={3.5}>
                <Link
                  href={`/products/${featuredThobe.slug}`}
                  className="skx-sheen group relative block aspect-[4/4.4] overflow-hidden border border-white/15 bg-[#1a1816]"
                >
                  <Image
                    src={featuredThobe.fullImageUrl}
                    alt={featuredThobe.nameBn}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="skx-lookbook-parallax object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/84 via-black/20 to-transparent" />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-4 left-4 border border-white/25 bg-black/35 px-2.5 py-1 font-[family-name:var(--font-editorial)] text-[11px] font-semibold tracking-[0.2em] text-[#ffd8b0] uppercase italic backdrop-blur-xs"
                  >
                    LOOK 02
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-8">
                    <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#ffb86c] uppercase">
                      Emirati Thobe Series · {formatBdtBn(CATALOG_PRICES_BDT.emiratiThobe)}
                    </p>
                    <h3 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold md:text-3xl">
                      {featuredThobe.nameBn}
                    </h3>
                    <p className="mt-1.5 text-sm text-white/80">
                      ঈদ, জুম্মা ও বিশেষ অনুষ্ঠানের জন্য নিখুঁত আরব কাটিং
                    </p>
                    <span className="mt-4 inline-flex items-center gap-2 border-b border-[var(--orange)] pb-1 font-[family-name:var(--font-head)] text-xs font-bold tracking-wider uppercase transition-transform group-hover:translate-x-1.5">
                      থোব বিস্তারিত দেখুন <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              </InteractiveTiltCard>
            </MaskReveal>
          )}
        </div>
      </section>
    </MotionConfig>
  );
}
