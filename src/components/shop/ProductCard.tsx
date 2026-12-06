import Image from "next/image";
import Link from "next/link";
import { ViewTransition } from "react";
import { formatBdtBn } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import { InteractiveTiltCard } from "./AtelierMotion";
import { ProductCardHoverBar } from "./ProductCardHoverBar";

interface ProductCardProps {
  product: CatalogProductDto;
  useViewTransition?: boolean;
  tone?: "light" | "dark";
}

export function ProductCard({
  product,
  useViewTransition = true,
  tone = "light",
}: ProductCardProps) {
  const isOos = !product.inStock;
  const suffix = product.categorySlug === "panjabi" ? " পাঞ্জাবি" : "";
  const isDark = tone === "dark";

  const imgEl = (
    <Image
      src={product.cardImageUrl}
      alt={`${product.nameBn}${suffix}`}
      width={535}
      height={1312}
      className="aspect-[3/4] w-full object-cover object-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
    />
  );

  return (
    <article className={`group relative flex flex-col ${isOos ? "opacity-80" : ""}`}>
      <InteractiveTiltCard intensity={3.2}>
        <div
          className={`skx-sheen relative overflow-hidden transition-shadow duration-300 group-hover:shadow-[0_22px_38px_-18px_rgba(20,14,10,0.42)] ${
            isDark
              ? "bg-[#221f1c] ring-1 ring-white/12 group-hover:ring-[var(--orange)]/60"
              : "bg-[#f3eee7] ring-1 ring-[#ded2c2] group-hover:ring-[var(--orange)]/60"
          }`}
        >
          <Link
            href={`/products/${product.slug}`}
            className="block focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
          >
            {useViewTransition ? (
              <ViewTransition name={`product-${product.slug}`}>{imgEl}</ViewTransition>
            ) : (
              imgEl
            )}
          </Link>

          {isOos ? (
            <span className="pointer-events-none absolute top-3 left-3 z-10 bg-[#c62828] px-2.5 py-1 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-wider text-white uppercase">
              Out of Stock
            </span>
          ) : (
            product.isNewArrival && (
              <span className="pointer-events-none absolute top-3 left-3 z-10 border border-[#ffd8b0]/35 bg-[#141414]/88 px-2.5 py-1 font-[family-name:var(--font-editorial)] text-[11px] font-semibold tracking-wider text-[#ffd8b0] uppercase italic backdrop-blur-xs">
                New Arrival
              </span>
            )
          )}

          {/* Quick Size + Cart + Order Now Hover Bar */}
          <ProductCardHoverBar product={product} />
        </div>
      </InteractiveTiltCard>

      <Link
        href={`/products/${product.slug}`}
        className="mt-3 block focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h3
            className={`font-[family-name:var(--font-head)] text-[15px] leading-snug font-semibold transition-colors group-hover:text-[var(--orange)] ${
              isDark ? "text-[#f5f2ed]" : "text-[var(--peach-ink)]"
            }`}
          >
            {product.nameBn}
          </h3>
          <span
            className={`shrink-0 font-[family-name:var(--font-head)] text-[15px] font-bold ${
              isDark ? "text-[var(--orange)]" : "text-[var(--peach-ink)]"
            }`}
          >
            {formatBdtBn(product.price)}
          </span>
        </div>

        {product.descriptionBn && (
          <p
            className={`mt-0.5 line-clamp-1 text-[13px] ${
              isDark ? "text-[#b8b0a7]" : "text-[var(--peach-muted)]"
            }`}
          >
            {product.descriptionBn}
          </p>
        )}
      </Link>
    </article>
  );
}
