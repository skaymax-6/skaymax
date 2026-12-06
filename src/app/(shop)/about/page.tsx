import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { AnimatedReveal, AnimatedStaggerGrid } from "@/components/shop/AnimatedGrid";
import { MaskReveal, StitchDivider } from "@/components/shop/AtelierMotion";
import { getStorefrontCms } from "@/features/cms/queries";
import { CATALOG_PRICES_BDT } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে",
  description:
    "SkayMax — প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব। হবিগঞ্জ, সিলেট থেকে সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
};

async function AboutDbContent() {
  await connection();
  const cms = await getStorefrontCms();

  return (
    <main>
      {/* Editorial Dark Hero */}
      <section className="bg-[#161412] py-16 text-white md:py-24">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <AnimatedReveal className="max-w-[740px]">
            <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.22em] text-[var(--orange)] uppercase">
              {cms.aboutKicker} · {cms.brandName}
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-head)] text-[clamp(30px,4.5vw,52px)] leading-[1.15] font-bold">
              {cms.aboutHeroHeadlineLead}{" "}
              <span className="text-[#ffd8b0]">{cms.aboutHeroHeadlineAccent}</span>{" "}
              {cms.aboutHeroHeadlineTail}
            </h1>
            <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-[#cfc8c3] md:text-lg">
              {cms.aboutHeroBody}
            </p>
            <p className="mt-5 inline-flex items-center gap-2 border border-white/15 px-4 py-2 text-xs font-semibold text-[#e6dfd7]">
              <MapPin className="h-3.5 w-3.5 text-[var(--orange)]" />
              {cms.addressBn}
            </p>
          </AnimatedReveal>

          {/* Architectural Specs Strip */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 sm:grid-cols-4">
            <div>
              <p className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--orange)] md:text-3xl">
                {formatBdtBn(CATALOG_PRICES_BDT.panjabi)}
              </p>
              <p className="mt-1 text-xs text-[#b8b0a7]">সিগনেচার কলার পাঞ্জাবি</p>
            </div>
            <div>
              <p className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--orange)] md:text-3xl">
                {formatBdtBn(CATALOG_PRICES_BDT.emiratiThobe)}
              </p>
              <p className="mt-1 text-xs text-[#b8b0a7]">প্রিমিয়াম ইমিরাতি থোব</p>
            </div>
            <div>
              <p className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-white md:text-3xl">
                M – XXL
              </p>
              <p className="mt-1 text-xs text-[#b8b0a7]">পরিমাপ-ভিত্তিক সাইজ রেঞ্জ</p>
            </div>
            <div>
              <p className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-white md:text-3xl">
                {toBnDigits(cms.sizeExchangeDays)} দিন
              </p>
              <p className="mt-1 text-xs text-[#b8b0a7]">সহজ সাইজ এক্সচেঞ্জ সুবিধা</p>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Craft Visual Story */}
      <section className="mx-auto mt-20 max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,480px)_1fr] md:gap-16">
          <div className="grid aspect-[1/1.05] grid-cols-[1.25fr_1fr] grid-rows-2 gap-3.5">
            <MaskReveal className="row-span-2">
              <div className="skx-sheen group relative h-full overflow-hidden border border-[var(--peach-line)] bg-[#efe8de]">
                <Image
                  src="/images/why/collar-contrast.webp"
                  alt="কলারের কনট্রাস্ট টেক্সচার"
                  width={313}
                  height={233}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
            </MaskReveal>
            <MaskReveal delay={0.08}>
              <div className="skx-sheen group relative h-full overflow-hidden border border-[var(--peach-line)] bg-[#efe8de]">
                <Image
                  src="/images/why/cuff-detail.webp"
                  alt="কাফের ডিটেইল"
                  width={235}
                  height={233}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
            </MaskReveal>
            <MaskReveal delay={0.14}>
              <div className="skx-sheen group relative h-full overflow-hidden border border-[var(--peach-line)] bg-[#efe8de]">
                <Image
                  src="/images/why/fabric-texture.webp"
                  alt="কাপড়ের টেক্সচার"
                  width={235}
                  height={221}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
            </MaskReveal>
          </div>

          <div>
            <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.2em] text-[#b85a00] uppercase">
              {cms.aboutStoryKicker}
            </p>
            <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,36px)] leading-tight font-bold text-[var(--peach-ink)]">
              {cms.aboutStoryTitle}
            </h2>
            <div className="mt-4 space-y-4 text-base leading-[1.85] text-[var(--peach-muted)]">
              <p>{cms.aboutStoryParagraph1}</p>
              <p>{cms.aboutStoryParagraph2}</p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 border-b-4 border-[var(--orange)] bg-[#161412] px-7 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)]"
              >
                কালেকশন দেখুন <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center border border-[var(--peach-line)] px-6 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)]"
              >
                যোগাযোগ করুন
              </Link>
            </div>
          </div>
        </div>
      </section>

      <StitchDivider label="Our Standards" />

      {/* 4 Brand Pillars (100% from PostgreSQL CMS) */}
      <section className="mx-auto max-w-[1280px] px-4 pt-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.2em] text-[#9e4c00] uppercase">
            {cms.aboutPillarsKicker}
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(22px,3vw,32px)] font-bold text-[var(--peach-ink)]">
            {cms.aboutPillarsTitle}
          </h2>
        </div>

        <AnimatedStaggerGrid className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {cms.brandPillars.map((item) => (
            <div
              key={`${item.num}-${item.title}`}
              className="group border-t-2 border-[var(--peach-line)] pt-5 transition-colors hover:border-[var(--orange)]"
            >
              <span className="inline-block font-[family-name:var(--font-editorial)] text-3xl font-bold text-[var(--orange)] italic transition-transform duration-300 group-hover:translate-x-1">
                {item.num}
              </span>
              <h3 className="mt-2 font-[family-name:var(--font-head)] text-lg font-bold text-[var(--peach-ink)]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--peach-muted)]">
                {item.body}
              </p>
            </div>
          ))}
        </AnimatedStaggerGrid>
      </section>
    </main>
  );
}

export default function AboutPage() {
  return (
    <Suspense fallback={<div className="min-h-[640px] animate-pulse bg-[#ece3d8]" />}>
      <AboutDbContent />
    </Suspense>
  );
}
