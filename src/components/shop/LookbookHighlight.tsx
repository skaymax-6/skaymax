"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import type { CatalogProductDto } from "@/features/catalog/types";
import { InteractiveTiltCard, MaskReveal } from "./AtelierMotion";

interface LookbookHighlightProps {
  featuredPanjabi?: CatalogProductDto;
  featuredThobe?: CatalogProductDto;
}

function LookbookCard({ product, delay = 0 }: { product: CatalogProductDto; delay?: number }) {
  const imageUrl = product.fullImageUrl || product.cardImageUrl;

  return (
    <MaskReveal delay={delay}>
      <InteractiveTiltCard>
        <Link
          href={`/products/${product.slug}`}
          className="group relative block aspect-[4/4.3] overflow-hidden rounded-xl border border-[var(--peach-line)] bg-[#efe8de]"
        >
          <Image
            src={imageUrl}
            alt={product.nameBn}
            fill
            sizes="(max-width: 768px) 94vw, 600px"
            className="object-contain object-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </Link>
      </InteractiveTiltCard>
    </MaskReveal>
  );
}

export function LookbookHighlight({
  featuredPanjabi,
  featuredThobe,
}: LookbookHighlightProps) {
  if (!featuredPanjabi && !featuredThobe) return null;

  return (
    <section
      aria-label="এডিটোরিয়াল লুকবুক"
      className="mx-auto mt-16 max-w-[1280px] px-4 sm:px-6 lg:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--peach-line)] pb-4"
      >
        <div>
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#b85a00] uppercase">
            SkayMax Lookbook · Issue 01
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
        {featuredPanjabi && <LookbookCard product={featuredPanjabi} />}
        {featuredThobe && <LookbookCard product={featuredThobe} delay={0.08} />}
      </div>
    </section>
  );
}
