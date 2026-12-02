import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductDetailClient } from "@/components/shop/ProductDetailClient";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { getProductBySlug } from "@/features/catalog/queries";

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
  const { slug } = await params;
  const sp = await searchParams;
  const initialSize = PRODUCT_SIZES.includes(sp.size as ProductSize)
    ? (sp.size as ProductSize)
    : undefined;

  let data: Awaited<ReturnType<typeof getProductBySlug>> = null;
  try {
    data = await getProductBySlug(slug);
  } catch (err) {
    console.error("[ProductPage] Failed to load product:", err);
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

      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[var(--peach-muted)]">
        <Link href="/" className="hover:underline">
          হোম
        </Link>
        <span>/</span>
        <Link href={`/products?category=${product.categorySlug}`} className="hover:underline">
          {product.categoryNameBn}
        </Link>
        <span>/</span>
        <span className="font-semibold text-[var(--peach-ink)]">{product.nameBn}</span>
      </nav>

      <ProductDetailClient product={product} initialSize={initialSize} />

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-[family-name:var(--font-head)] text-2xl font-bold">
            আরও দেখুন
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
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
    <main className="mx-auto max-w-[1200px] px-[4vw] py-8">
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="aspect-[1145/1374] animate-pulse rounded-2xl bg-[#f0e5d8]" />
            <div className="h-[420px] animate-pulse rounded-2xl bg-[#f0e5d8]" />
          </div>
        }
      >
        <ProductDetailContent params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
