import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CatalogExplorer } from "@/components/shop/CatalogExplorer";
import { getAllActiveProducts } from "@/features/catalog/queries";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { formatDbUnavailableMessage } from "@/lib/utils";

export const metadata: Metadata = {
  title: "নতুন কালেকশন (New Arrivals)",
  description:
    "SkayMax New Arrivals — অ্যাডমিন থেকে নির্বাচিত সর্বশেষ কলার-কনট্রাস্ট পাঞ্জাবি ও ইমিরাতি থোব।",
};

interface NewArrivalsPageProps {
  searchParams: Promise<{
    category?: string;
    color?: string;
    size?: string;
    sort?: string;
    q?: string;
  }>;
}

async function NewArrivalsContent({ searchParams }: NewArrivalsPageProps) {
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
      newArrivalOnly: true,
      category: sp.category,
      color: sp.color,
      size: sizeFilter,
      sort: sortFilter,
      q: sp.q,
      limit: 50,
    });
    items = res.items;
  } catch (err) {
    console.warn("[NewArrivalsPage] Database unavailable:", formatDbUnavailableMessage(err));
    dbError = true;
  }

  if (dbError) {
    return (
      <div className="border border-[var(--peach-line)] bg-[var(--peach-surface)] p-8 text-center">
        <p className="text-base font-medium">
          ডাটাবেজ থেকে নতুন কালেকশন লোড করা যায়নি। PostgreSQL চালু আছে কি না দেখুন।
        </p>
      </div>
    );
  }

  return (
    <CatalogExplorer
      products={items}
      basePath="/new-arrivals"
      initialCategory={sp.category ?? "all"}
      initialColor={sp.color ?? "সব"}
      initialSize={sizeFilter ?? "all"}
      initialSort={sortFilter}
      initialQuery={sp.q ?? ""}
    />
  );
}

export default function NewArrivalsPage(props: NewArrivalsPageProps) {
  return (
    <main>
      <section className="border-b border-[#eadfd2] bg-[linear-gradient(135deg,#fcefe2,#f0d6bf)] py-12 text-[#1c1714] md:py-16">
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-end lg:px-8">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#c25e00] uppercase">
              Fresh Studio Drop · New Arrivals
            </p>
            <h1 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(28px,4vw,42px)] leading-tight font-bold">
              নতুন কালেকশন (New Arrivals)
            </h1>
            <p className="mt-2 max-w-[54ch] text-sm text-[#43372f] md:text-base">
              নতুন সিগনেচার কলার পাঞ্জাবি ও প্রিমিয়াম ইমিরাতি থোব — কোন রঙ ও সাইজ স্টকে আছে সরাসরি দেখুন ও অর্ডার করুন।
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#1c1714]">
            <span className="rounded border-l-4 border-[var(--orange)] bg-white/85 px-3 py-1.5 shadow-xs">
              লাইভ স্টক আপডেট
            </span>
            <span className="rounded border-l-4 border-[var(--orange)] bg-white/85 px-3 py-1.5 shadow-xs">
              সারা দেশে COD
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
          <NewArrivalsContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
