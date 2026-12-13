import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductDetailClient } from "@/components/shop/ProductDetailClient";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { getProductBySlug } from "@/features/catalog/queries";
import { getLiveDeliveryFeeConfig } from "@/features/cms/queries";
import { formatDbUnavailableMessage } from "@/lib/utils";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ size?: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const result = await getProductBySlug(slug);
    if (!result) {
      return { title: "পণ্য পাওয়া যায়নি" };
    }
    const { product } = result;
    return {
      title: `${product.nameBn} — ${product.categoryNameBn}`,
      description: `${product.nameBn} (${product.descriptionBn ?? ""}) — ৳${product.price}। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।`,
      openGraph: {
        title: `${product.nameBn} | SkayMax`,
        description: product.descriptionBn ?? undefined,
        images: [{ url: product.fullImageUrl }],
      },
    };
  } catch {
    return { title: "SkayMax পণ্য" };
  }
}

async function ProductDetailContent({ params, searchParams }: ProductPageProps) {
  await connection();
  const { slug } = await params;
  const sp = await searchParams;
  const initialSize = PRODUCT_SIZES.includes(sp.size as ProductSize)
    ? (sp.size as ProductSize)
    : undefined;

  let data: Awaited<ReturnType<typeof getProductBySlug>> = null;
  let deliveryFees: Awaited<ReturnType<typeof getLiveDeliveryFeeConfig>>;
  try {
    [data, deliveryFees] = await Promise.all([getProductBySlug(slug), getLiveDeliveryFeeConfig()]);
  } catch (err) {
    console.warn("[ProductPage] Database unavailable:", formatDbUnavailableMessage(err));
    return (
      <div className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-8 text-center">
        <p className="text-base font-medium">
          ডাটাবেজ থেকে পণ্যের তথ্য লোড করা যায়নি। PostgreSQL চালু আছে কি না দেখুন।
        </p>
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  const { product, related } = data;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nameBn,
    description: product.descriptionBn ?? undefined,
    image: [product.fullImageUrl, product.cardImageUrl],
    brand: { "@type": "Brand", name: "SkayMax" },
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: product.price,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 border-b border-[var(--peach-line)] pb-4 text-xs font-medium text-[var(--peach-muted)]">
        <Link href="/" className="hover:text-[var(--peach-ink)] hover:underline">
          হোম
        </Link>
        <span>/</span>
        <Link href={`/products?category=${product.categorySlug}`} className="hover:text-[var(--peach-ink)] hover:underline">
          {product.categoryNameBn}
        </Link>
        <span>/</span>
        <span className="font-semibold text-[var(--peach-ink)]">{product.nameBn}</span>
      </nav>

      <ProductDetailClient product={product} initialSize={initialSize} deliveryFees={deliveryFees} />

      {related.length > 0 && (
        <section className="mt-24 border-t border-[var(--peach-line)] pt-12">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
                You May Also Like
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold text-[var(--peach-ink)]">
                আরও দেখুন
              </h2>
            </div>
            <Link
              href={`/products?category=${product.categorySlug}`}
              className="font-[family-name:var(--font-head)] text-xs font-bold text-[var(--peach-ink)] hover:text-[var(--orange)]"
            >
              সব দেখুন →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 sm:gap-x-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function ProductPage(props: ProductPageProps) {
  return (
    <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="aspect-[4/5] animate-pulse bg-[#ece3d8]" />
            <div className="h-[460px] animate-pulse bg-[#ece3d8]" />
          </div>
        }
      >
        <ProductDetailContent params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
