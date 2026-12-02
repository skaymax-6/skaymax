import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogExplorer } from "@/components/shop/CatalogExplorer";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { getAllActiveProducts } from "@/features/catalog/queries";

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
  const sp = await searchParams;
  const sizeFilter = PRODUCT_SIZES.includes(sp.size as ProductSize)
    ? (sp.size as ProductSize)
    : undefined;
  const sortFilter =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "default";

  let items: Awaited<ReturnType<typeof getAllActiveProducts>>["items"] = [];
  let total = 0;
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
    total = res.total;
  } catch (err) {
    console.error("[ProductsPage] Failed to load products:", err);
    dbError = true;
  }

  if (dbError) {
    return (
      <div className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-8 text-center">
        <p className="text-base font-medium">
          ডাটাবেজ থেকে পণ্য তালিকা লোড করা যায়নি। PostgreSQL চালু ও সিড করা আছে কি না দেখুন।
        </p>
      </div>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-[var(--peach-muted)]">
        মোট {total}টি পণ্য দেখানো হচ্ছে
      </p>
      <CatalogExplorer
        products={items}
        initialCategory={sp.category ?? "all"}
        initialColor={sp.color ?? "সব"}
        initialSize={sizeFilter ?? "all"}
        initialSort={sortFilter}
        initialQuery={sp.q ?? ""}
      />
    </>
  );
}

export default function ProductsPage(props: ProductsPageProps) {
  return (
    <main className="mx-auto max-w-[1280px] px-[4vw] py-10">
      <div className="mb-6">
        <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-widest text-[#b85a00] uppercase">
          SkayMax Catalog
        </p>
        <h1 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,38px)] font-bold">
          সব পাঞ্জাবি ও ইমিরাতি থোব
        </h1>
      </div>

      <Suspense
        fallback={
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[535/1312] animate-pulse rounded-lg bg-[#f0e5d8]" />
            ))}
          </div>
        }
      >
        <ProductsListingContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
