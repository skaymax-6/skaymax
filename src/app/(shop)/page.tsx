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
  let items: CatalogProductDto[] = [];
  let dbError = false;
  const cms = await getStorefrontCms();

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
  const heroFlagged = items.filter((p) => p.showInHero);
  const bannerSlides =
    heroFlagged.length > 0 ? heroFlagged : panjabis.filter((p) => p.referenceKey !== "n4");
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

      <BrandMarquee items={cms.marqueeItems} />

      <HangerRailSection products={hangerProducts} cms={cms} />

      <LookbookHighlight
        featuredPanjabi={featuredPanjabi}
        featuredThobe={featuredThobe}
      />

      <ColorShowcase products={items} />

      {/* Signature Panjabi Grid */}
      <section id="products" className="mx-auto mt-20 max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <AnimatedReveal className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--peach-line)] pb-4">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.18em] text-[#b85a00] uppercase">
              Signature Panjabi
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] font-bold text-[var(--peach-ink)]">
              সব পাঞ্জাবি কালেকশন
            </h2>
          </div>
          <Link
            href="/products?category=panjabi"
            className="inline-flex items-center gap-1.5 font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] transition-colors hover:text-[var(--orange)]"
          >
            ফিল্টার ও সার্চ করুন <ArrowRight className="h-4 w-4" />
          </Link>
        </AnimatedReveal>

        <AnimatedStaggerGrid className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {panjabis.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </AnimatedStaggerGrid>
      </section>

      {/* Deep Obsidian Emirati Thobe Showcase */}
      <section
        id="thobe"
        className="mt-24 bg-[#161412] py-16 text-[#f5f2ed] md:py-22"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <AnimatedReveal className="mb-10 flex flex-col justify-between gap-5 border-b border-white/15 pb-7 md:flex-row md:items-end">
            <div className="max-w-[600px]">
              <p className="font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.22em] text-[var(--orange)] uppercase">
                Arabian Tailoring
              </p>
              <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,40px)] leading-[1.18] font-bold text-white">
                Emirati Thobe{" "}
                <span className="font-normal text-[#ffd8b0]">· ইমিরাতি থোব</span>
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-[#b8b0a7]">
                আরব আভিজাত্যের ছোঁয়ায় প্রিমিয়াম ইমিরাতি থোব — ঈদ, জুম্মা ও বিশেষ
                আয়োজনের জন্য আরামদায়ক ফিটিং ও ক্লাসি ফিনিশ।
              </p>
            </div>
            <Link
              href="/products?category=emirati-thobe"
              className="inline-flex w-fit items-center gap-2 border border-white/25 px-5 py-2.5 font-[family-name:var(--font-head)] text-xs font-bold tracking-wider text-white uppercase transition-colors hover:border-[var(--orange)] hover:text-[var(--orange)]"
            >
              সব থোব দেখুন <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </AnimatedReveal>

          <AnimatedStaggerGrid className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-5">
            {thobes.map((product) => (
              <ProductCard key={product.id} product={product} tone="dark" />
            ))}
          </AnimatedStaggerGrid>
        </div>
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
