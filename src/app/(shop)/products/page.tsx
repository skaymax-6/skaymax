import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CatalogExplorer } from "@/components/shop/CatalogExplorer";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { getAllActiveProducts } from "@/features/catalog/queries";
import { formatDbUnavailableMessage } from "@/lib/utils";

export const metadata: Metadata = {
  title: "সব পাঞ্জাবি ও ইমিরাতি থোব",
  description:
    "SkayMax কালেকশন — প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব। সাইজ, রং ও দাম অনুযায়ী ফিল্টার ও সার্চ করুন।",
};

interface ProductsPageProps {
  searchParams: Promise<{
    category?: string;
    color?: string;
    size?: string;
    sort?: string;
    q?: string;
  }>;
}

async function ProductsListingContent({ searchParams }: ProductsPageProps) {
  await connection();
  const sp = await searchParams;
  const sizeFilter = PRODUCT_SIZES.includes(sp.size as ProductSize)
    ? (sp.size as ProductSize)
    : undefined;
  const sortFilter =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "default";

  let items: Awaited<ReturnType<typeof getAllActiveProducts>>["items"] = [];
  let dbError = false;

  try {
    const res = await getAllActiveProducts({
      category: sp.category,
      color: sp.color,
      size: sizeFilter,
      sort: sortFilter,
      q: sp.q,
      limit: 50,
    });
    items = res.items;
  } catch (err) {
    console.warn("[ProductsPage] Database unavailable:", formatDbUnavailableMessage(err));
    dbError = true;
  }

  if (dbError) {
    return (
      <div className="border border-[var(--peach-line)] bg-[var(--peach-surface)] p-8 text-center">
        <p className="text-base font-medium">
          ডাটাবেজ থেকে পণ্য তালিকা লোড করা যায়নি। PostgreSQL চালু ও সিড করা আছে কি না দেখুন।
        </p>
      </div>
    );
  }

  return (
    <CatalogExplorer
      products={items}
      initialCategory={sp.category ?? "all"}
      initialColor={sp.color ?? "সব"}
      initialSize={sizeFilter ?? "all"}
      initialSort={sortFilter}
      initialQuery={sp.q ?? ""}
    />
  );
}

export default function ProductsPage(props: ProductsPageProps) {
  return (
    <main>
      {/* Warm Peach Header Strip */}
      <section className="border-b border-[#eadfd2] bg-[linear-gradient(135deg,#fcefe2,#f0d6bf)] py-12 text-[#1c1714] md:py-16">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-end lg:px-8">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#c25e00] uppercase">
              SkayMax Lookbook Catalog
            </p>
            <h1 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(28px,4vw,42px)] leading-tight font-bold">
              সব পাঞ্জাবি ও ইমিরাতি থোব
            </h1>
            <p className="mt-2 max-w-[52ch] text-sm text-[#43372f] md:text-base">
              কলার-কনট্রাস্ট প্রিমিয়াম পাঞ্জাবি ও আরব ঘরানার ইমিরাতি থোব। সারা দেশে ক্যাশ অন
              ডেলিভারি।
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#1c1714]">
            <span className="rounded border-l-4 border-[var(--orange)] bg-white/85 px-3 py-1.5 shadow-xs">
              M – XXL সাইজ
            </span>
            <span className="rounded border-l-4 border-[var(--orange)] bg-white/85 px-3 py-1.5 shadow-xs">
              ৩ দিনে সাইজ বদল
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse bg-[#ece3d8]" />
              ))}
            </div>
          }
        >
          <ProductsListingContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
