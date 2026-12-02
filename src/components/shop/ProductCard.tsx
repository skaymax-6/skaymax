import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { formatBdtBn } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";

interface ProductCardProps {
  product: CatalogProductDto;
  useViewTransition?: boolean;
}

export function ProductCard({ product, useViewTransition = true }: ProductCardProps) {
  const isOos = !product.inStock;
  const suffix = product.categorySlug === "panjabi" ? " পাঞ্জাবি" : "";

  const imgEl = (
    <Image
      src={product.cardImageUrl}
      alt={`${product.nameBn}${suffix}`}
      width={535}
      height={1312}
      className="aspect-[535/1312] w-full rounded-[5px] object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]"
    />
  );

  return (
    <article
      className={`group relative flex h-full flex-col rounded-lg bg-[var(--peach-surface)] p-2.5 pb-4 shadow-[0_10px_26px_-16px_rgba(120,80,40,0.35)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:shadow-[0_20px_36px_-14px_rgba(120,80,40,0.42)] ${
        isOos ? "opacity-85" : ""
      }`}
    >
      {isOos ? (
        <span className="absolute top-4 left-1/2 z-10 -translate-x-1/2 rounded-full bg-[#c62828] px-3 py-1 font-[family-name:var(--font-head)] text-xs font-bold whitespace-nowrap text-white shadow">
          Out of Stock
        </span>
      ) : (
        <span className="pointer-events-none absolute top-4 right-4 z-10 -translate-y-1 rounded-full bg-[#1c1714]/85 px-2.5 py-0.5 font-[family-name:var(--font-head)] text-[11px] font-bold text-[#ffd8b0] opacity-0 backdrop-blur-xs transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
          দ্রুত দেখুন
        </span>
      )}

      <Link href={`/products/${product.slug}`} className="block overflow-hidden rounded-[5px]">
        {useViewTransition ? (
          <ViewTransition name={`product-${product.slug}`}>{imgEl}</ViewTransition>
        ) : (
          imgEl
        )}
      </Link>

      <h3 className="mt-2.5 mb-0.5 font-[family-name:var(--font-head)] text-[15px] leading-[1.35] font-semibold">
        <Link
          href={`/products/${product.slug}`}
          className="transition-colors duration-200 hover:text-[var(--orange)]"
        >
          {product.nameBn}
        </Link>
      </h3>
      <p className="text-[13px] text-[var(--peach-muted)]">{product.descriptionBn}</p>

      <div className="my-2 font-[family-name:var(--font-head)] text-[17px] font-bold">
        {formatBdtBn(product.price)}
      </div>

      <Link
        href={`/products/${product.slug}`}
        className={`mt-auto block rounded-md border-b-[3px] px-3 py-2.5 text-center font-[family-name:var(--font-head)] text-sm font-bold transition-all duration-200 active:scale-[0.98] ${
          isOos
            ? "border-[#999] bg-[#b5b0aa] text-[#1c1714]"
            : "border-[var(--orange)] bg-[#1c1714] text-white hover:bg-[var(--red)]"
        }`}
      >
        {isOos ? "স্টকে নেই · বিস্তারিত" : "অর্ডার করুন"}
      </Link>
    </article>
  );
}
