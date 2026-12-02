import { Suspense } from "react";
import Link from "next/link";
import { AnimatedReveal, AnimatedStaggerGrid } from "@/components/shop/AnimatedGrid";
import { HangerRailSection } from "@/components/shop/HangerRailSection";
import { HeroBannerSlider } from "@/components/shop/HeroBannerSlider";
import { HomeEditorialSections } from "@/components/shop/HomeEditorialSections";
import { ProductCard } from "@/components/shop/ProductCard";
import { getAllActiveProducts } from "@/features/catalog/queries";
import type { CatalogProductDto } from "@/features/catalog/types";

function HomeCatalogSkeleton() {
  return (
    <div className="mx-auto max-w-[1240px] px-[4vw] py-12">
      <div className="h-[360px] animate-pulse rounded-2xl bg-[#f0e5d8]" />
      <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[535/1312] animate-pulse rounded-lg bg-[#f0e5d8]" />
        ))}
      </div>
    </div>
  );
}

async function HomeCatalogContent() {
  let items: CatalogProductDto[] = [];
  let dbError = false;

  try {
    const res = await getAllActiveProducts({ limit: 50 });
    items = res.items;
  } catch (err) {
    console.error("[HomePage] Failed to load catalog from PostgreSQL:", err);
    dbError = true;
  }

  if (dbError) {
    return (
      <section className="mx-auto my-12 max-w-3xl px-5">
        <div className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-8 text-center shadow-sm">
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            ডাটাবেজ সংযোগ চালু নেই
          </h1>
          <p className="mt-2 text-base text-[var(--peach-muted)]">
            লাইভ পণ্য ও স্টক দেখাতে Docker PostgreSQL চালু করে মাইগ্রেশন ও সিড চালান:
          </p>
          <pre className="mt-4 overflow-x-auto rounded-lg bg-[#1c1714] p-4 text-left text-xs text-white">
            docker compose up -d --wait{"\n"}npm run db:migrate{"\n"}npm run db:seed
          </pre>
        </div>
      </section>
    );
  }

  const panjabis = items.filter((p) => p.categorySlug === "panjabi");
  const thobes = items.filter((p) => p.categorySlug === "emirati-thobe");
  const bannerSlides = panjabis.filter((p) => p.referenceKey !== "n4");

  return (
    <>
      <HeroBannerSlider slides={bannerSlides.length > 0 ? bannerSlides : panjabis} />

      <HangerRailSection products={panjabis} />

      {/* All Panjabi */}
      <section id="products" className="mx-auto mt-20 max-w-[1600px] px-[3vw]">
        <AnimatedReveal className="mb-7 text-center">
          <h2 className="font-[family-name:var(--font-head)] text-[clamp(26px,4vw,38px)] font-bold">
            সব পাঞ্জাবি
          </h2>
          <p className="mt-1.5 text-[17px] text-[var(--peach-muted)]">
            পছন্দের পাঞ্জাবিতে ট্যাপ করে সাইজ ও লাইভ স্টক দেখুন।{" "}
            <Link href="/products" className="font-semibold text-[#c4201c] underline">
              ফিল্টার ও সার্চ করুন →
            </Link>
          </p>
        </AnimatedReveal>

        <AnimatedStaggerGrid className="mx-auto grid max-w-[1240px] grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-6">
          {panjabis.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </AnimatedStaggerGrid>
      </section>

      {/* Emirati Thobe */}
      <section id="thobe" className="mx-auto mt-24 max-w-[1600px] px-[3vw]">
        <AnimatedReveal className="mx-auto mb-7 max-w-[760px] px-4 text-center">
          <h2 className="flex flex-col items-center gap-0.5">
            <span className="font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,42px)] leading-[1.1] font-bold tracking-[0.02em] uppercase">
              Emirati Thobe
            </span>
            <span className="font-[family-name:var(--font-head)] text-[clamp(18px,2.2vw,24px)] font-bold text-[#c96a14]">
              ইমিরাতি থোব
            </span>
          </h2>
          <p className="mt-3.5 text-[clamp(16px,1.9vw,19px)] leading-[1.8] text-[var(--peach-muted)]">
            আরব আভিজাত্যের ছোঁয়ায়{" "}
            <strong className="text-[var(--peach-ink)]">প্রিমিয়াম Emirati Thobe</strong> এখন
            SkayMax-এ। আরামদায়ক ফিটিং, ক্লাসি লুক। ঈদ, জুম্মা আর বিশেষ অনুষ্ঠানের জন্য সেরা
            পছন্দ।
          </p>
          <p className="mt-4 inline-block rounded-full border-2 border-[var(--peach-ink)] px-5 py-1.5 font-[family-name:var(--font-head)] text-[15px] font-bold tracking-[0.04em]">
            Now Available · আরও ডিজাইন আসছে
          </p>
        </AnimatedReveal>

        <AnimatedStaggerGrid className="mx-auto grid max-w-[1100px] grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-5">
          {thobes.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </AnimatedStaggerGrid>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <main id="top">
      <Suspense fallback={<HomeCatalogSkeleton />}>
        <HomeCatalogContent />
      </Suspense>
      <HomeEditorialSections />
    </main>
  );
}
