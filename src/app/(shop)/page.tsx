import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { AnimatedReveal, AnimatedStaggerGrid } from "@/components/shop/AnimatedGrid";
import { BrandMarquee } from "@/components/shop/BrandMarquee";
import { ColorShowcase } from "@/components/shop/ColorShowcase";
import { HangerRailSection } from "@/components/shop/HangerRailSection";
import { HeroBannerSlider } from "@/components/shop/HeroBannerSlider";
import { HomeEditorialSections } from "@/components/shop/HomeEditorialSections";
import { LookbookHighlight } from "@/components/shop/LookbookHighlight";
import { ProductCard } from "@/components/shop/ProductCard";
import { getAllActiveProducts } from "@/features/catalog/queries";
import { getStorefrontCms } from "@/features/cms/queries";
import type { CatalogProductDto } from "@/features/catalog/types";
import { formatDbUnavailableMessage } from "@/lib/utils";

function HomeCatalogSkeleton() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="h-[380px] animate-pulse bg-[#ece3d8]" />
      <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse bg-[#ece3d8]" />
        ))}
      </div>
    </div>
  );
}

async function HomeCatalogContent() {
  await connection();

  const [cms, catalogRes] = await Promise.all([
    getStorefrontCms(),
    getAllActiveProducts({ limit: 50 })
      .then((res) => ({ items: res.items, dbError: false }))
      .catch((err) => {
        console.warn("[HomePage] Database unavailable:", formatDbUnavailableMessage(err));
        return { items: [] as CatalogProductDto[], dbError: true };
      }),
  ]);
  const { items, dbError } = catalogRes;

  if (dbError) {
    return (
      <section className="mx-auto my-12 max-w-3xl px-5">
        <div className="border border-[var(--peach-line)] bg-[var(--peach-surface)] p-8 text-center shadow-sm">
          <h1 className="font-[family-name:var(--font-head)] text-2xl font-bold">
            ডাটাবেজ সংযোগ চালু নেই
          </h1>
          <p className="mt-2 text-base text-[var(--peach-muted)]">
            লাইভ পণ্য ও স্টক দেখাতে PostgreSQL চালু করে মাইগ্রেশন ও সিড চালান:
          </p>
          <pre className="mt-4 overflow-x-auto bg-[#1c1714] p-4 text-left text-xs text-white">
            npm run db:start{"\n"}npm run db:migrate{"\n"}npm run db:seed
          </pre>
        </div>
      </section>
    );
  }

  const panjabis = items.filter((p) => p.categorySlug === "panjabi");
  const thobes = items.filter((p) => p.categorySlug === "emirati-thobe");
  const heroPanjabis = panjabis.filter((p) => p.showInHero);
  const heroFlagged = items.filter((p) => p.showInHero);
  const bannerSlides = (
    heroPanjabis.length >= 3
      ? heroPanjabis
      : heroFlagged.length > 0
        ? heroFlagged
        : panjabis.filter((p) => p.referenceKey !== "n4")
  ).slice(0, 5);
  const newArrivalFlagged = items.filter((p) => p.isNewArrival);
  const hangerProducts = newArrivalFlagged.length > 0 ? newArrivalFlagged : panjabis;
  const featuredPanjabi =
    items.find((p) => p.isFeatured && p.categorySlug === "panjabi") ??
    panjabis.find((p) => p.referenceKey === "n2") ??
    panjabis[0];
  const featuredThobe =
    items.find((p) => p.isFeatured && p.categorySlug === "emirati-thobe") ??
    thobes.find((t) => t.inStock) ??
    thobes[0];

  return (
    <>
      <HeroBannerSlider slides={bannerSlides.length > 0 ? bannerSlides : panjabis} cms={cms} />

      <HangerRailSection products={hangerProducts} cms={cms} />

      <BrandMarquee items={cms.marqueeItems} />

      <LookbookHighlight
        featuredPanjabi={featuredPanjabi}
        featuredThobe={featuredThobe}
      />

      <ColorShowcase products={items} />

      {/* Signature Panjabi Grid (Full Portrait Cards matching reference) */}
      <section id="products" className="mx-auto mt-16 max-w-[1380px] px-4 sm:mt-20 sm:px-6 md:px-10 lg:px-12">
        <AnimatedReveal className="mb-9 text-center">
          <p className="font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.18em] text-[#c25e00] uppercase">
            Signature Panjabi
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,40px)] font-bold text-[var(--peach-ink)]">
            সব পাঞ্জাবি
          </h2>
          <p className="mx-auto mt-1.5 max-w-[56ch] text-base text-[var(--peach-muted)]">
            পছন্দের পাঞ্জাবিতে ট্যাপ করলে বিস্তারিত সাইজ ও অর্ডার ফর্ম দেখতে পারবেন।
          </p>
          <div className="mt-4 flex justify-center">
            <Link
              href="/products?category=panjabi"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--peach-line)] bg-[var(--peach-surface)] px-5 py-2 font-[family-name:var(--font-head)] text-xs font-bold text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)] hover:text-[var(--orange)]"
            >
              রং ও সাইজ ফিল্টার করুন <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </AnimatedReveal>

        <AnimatedStaggerGrid className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {panjabis.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </AnimatedStaggerGrid>
      </section>

      {/* Emirati Thobe Showcase (Warm Ivory-Peach Palette matching Screenshot #2) */}
      <section
        id="thobe"
        className="mx-auto mt-20 max-w-[1380px] border-t border-[var(--peach-line)] px-4 pt-14 sm:mt-24 sm:px-6 sm:pt-16 md:px-10 lg:px-12"
      >
        <AnimatedReveal className="mx-auto mb-10 max-w-[760px] text-center">
          <h2 className="flex flex-col items-center gap-1 font-[family-name:var(--font-head)]">
            <span className="text-[clamp(26px,3.8vw,42px)] leading-[1.12] font-bold tracking-[0.02em] text-[var(--peach-ink)] uppercase">
              Emirati Thobe
            </span>
            <span className="text-[clamp(18px,2.2vw,24px)] font-bold text-[#c96a14]">
              ইমিরাতি থোব
            </span>
          </h2>
          <p className="mt-3 text-base leading-[1.8] text-[var(--peach-muted)] md:text-lg">
            আরব আভিজাত্যের ছোঁয়ায়{" "}
            <strong className="text-[var(--peach-ink)]">প্রিমিয়াম Emirati Thobe</strong>{" "}
            এখন SkayMax-এ। আরামদায়ক ফিটিং, ক্লাসি লুক। ঈদ, জুম্মা আর বিশেষ অনুষ্ঠানের জন্য সেরা পছন্দ।
          </p>
          <Link
            href="/products?category=emirati-thobe"
            className="mt-5 inline-block rounded-full border-2 border-[var(--peach-ink)] px-6 py-2 font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)] hover:bg-[#1c1714] hover:text-white"
          >
            Now Available · আরও ডিজাইন আসছে
          </Link>
        </AnimatedReveal>

        <AnimatedStaggerGrid className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {thobes.map((product) => (
            <ProductCard key={product.id} product={product} tone="light" />
          ))}
        </AnimatedStaggerGrid>
      </section>

      <HomeEditorialSections cms={cms} />
    </>
  );
}

export default function HomePage() {
  return (
    <main id="top">
      <Suspense fallback={<HomeCatalogSkeleton />}>
        <HomeCatalogContent />
      </Suspense>
    </main>
  );
}
