import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { CatalogExplorer } from "@/components/shop/CatalogExplorer";
import { getProductsByIds } from "@/features/catalog/queries";
import { getShopCollectionBySlug } from "@/features/shop-collections/queries";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { getSiteUrl } from "@/app/sitemap";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    category?: string;
    color?: string;
    size?: string;
    sort?: string;
    q?: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const collection = await getShopCollectionBySlug(slug);
    if (!collection) return { title: "Collection" };
    const title = collection.seoTitle || collection.nameBn || collection.name;
    const description =
      collection.seoDescription ||
      collection.descriptionBn ||
      `${collection.nameBn || collection.name} — SkayMax`;
    return {
      title: { absolute: `${title} | SkayMax` },
      description,
      openGraph: {
        title,
        description,
        url: `${getSiteUrl()}/c/${collection.slug}`,
        images: collection.heroImageUrl ? [{ url: collection.heroImageUrl }] : undefined,
      },
    };
  } catch {
    return { title: "Collection" };
  }
}

async function CollectionContent({ params, searchParams }: PageProps) {
  await connection();
  const { slug } = await params;
  const sp = await searchParams;

  const collection = await getShopCollectionBySlug(slug);
  if (!collection) notFound();

  const sizeFilter = PRODUCT_SIZES.includes(sp.size as ProductSize)
    ? (sp.size as ProductSize)
    : undefined;
  const sortFilter =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "default";

  let products = await getProductsByIds(collection.productIds);

  if (sp.category && sp.category !== "all") {
    products = products.filter((p) => p.categorySlug === sp.category);
  }
  if (sp.color && sp.color !== "সব") {
    products = products.filter((p) =>
      p.colorTags.some((t) => t.toLowerCase().includes(sp.color!.toLowerCase()))
    );
  }
  if (sizeFilter) {
    products = products.filter((p) =>
      p.variants.some((v) => v.size === sizeFilter && v.stock > 0)
    );
  }
  if (sp.q?.trim()) {
    const q = sp.q.trim().toLowerCase();
    products = products.filter(
      (p) =>
        p.nameBn.toLowerCase().includes(q) ||
        (p.descriptionBn ?? "").toLowerCase().includes(q) ||
        p.slug.includes(q)
    );
  }
  if (sortFilter === "price_asc") {
    products = [...products].sort((a, b) => a.price - b.price);
  } else if (sortFilter === "price_desc") {
    products = [...products].sort((a, b) => b.price - a.price);
  }

  return (
    <>
      <section className="relative overflow-hidden border-b border-[#eadfd2] bg-[linear-gradient(135deg,#fcefe2,#f0d6bf)] text-[#1c1714]">
        {collection.heroImageUrl ? (
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[42%] opacity-40 md:block">
            <Image
              src={collection.heroImageUrl}
              alt=""
              fill
              sizes="40vw"
              className="object-cover object-top"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-l from-transparent to-[#f7e4d0]" />
          </div>
        ) : null}
        <div className="relative mx-auto flex max-w-[1280px] flex-col justify-between gap-4 px-4 py-12 sm:px-6 md:flex-row md:items-end md:py-16 lg:px-8">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#c25e00] uppercase">
              Shop Collection
            </p>
            <h1 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(28px,4vw,42px)] leading-tight font-bold">
              {collection.nameBn || collection.name}
            </h1>
            {collection.descriptionBn ? (
              <p className="mt-2 max-w-[54ch] text-sm text-[#43372f] md:text-base">
                {collection.descriptionBn}
              </p>
            ) : (
              <p className="mt-2 max-w-[54ch] text-sm text-[#43372f] md:text-base">
                নির্বাচিত পণ্য — সাইজ ও স্টক দেখে সরাসরি অর্ডার করুন।
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#1c1714]">
            <span className="rounded border-l-4 border-[var(--orange)] bg-white/85 px-3 py-1.5 shadow-xs">
              {products.length}টি পণ্য
            </span>
            <span className="rounded border-l-4 border-[var(--orange)] bg-white/85 px-3 py-1.5 shadow-xs">
              সারা দেশে COD
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <CatalogExplorer
          products={products}
          basePath={`/c/${collection.slug}`}
          initialCategory={sp.category ?? "all"}
          initialColor={sp.color ?? "সব"}
          initialSize={sizeFilter ?? "all"}
          initialSort={sortFilter}
          initialQuery={sp.q ?? ""}
        />
      </div>
    </>
  );
}

export default function ShopCollectionPage(props: PageProps) {
  return (
    <main>
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1280px] px-4 py-16">
            <div className="h-40 animate-pulse rounded-2xl bg-[#ece3d8]" />
            <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse bg-[#ece3d8]" />
              ))}
            </div>
          </div>
        }
      >
        <CollectionContent params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
