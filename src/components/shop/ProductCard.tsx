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
      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 28vw, 220px"
      className="aspect-[535/1312] w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
    />
  );

  return (
    <article
      className={`group relative flex h-full flex-col rounded-2xl p-2.5 transition-all duration-300 will-change-transform hover:-translate-y-1 sm:p-3 ${
        isDark
          ? "bg-[#221f1c] ring-1 ring-white/12 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.6)]"
          : "bg-[#fffdf9] ring-1 ring-[#e8dbcc] shadow-[0_10px_28px_-16px_rgba(120,80,40,0.28)] hover:shadow-[0_20px_36px_-16px_rgba(120,80,40,0.38)] hover:ring-[var(--orange)]/65 [html[data-theme='dark']_&]:bg-[#1f1d1a] [html[data-theme='dark']_&]:ring-[#34302b]"
      } ${isOos ? "opacity-85" : ""}`}
    >
      <InteractiveTiltCard>
        <div
          className={`skx-sheen relative overflow-hidden rounded-lg ${
            isDark ? "bg-[#191714]" : "bg-[#f6f1ea]"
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
            <span className="pointer-events-none absolute top-2.5 left-1/2 z-10 -translate-x-1/2 rounded-full bg-[#c62828] px-3 py-1 font-[family-name:var(--font-head)] text-[10.5px] font-bold tracking-wide whitespace-nowrap text-white uppercase shadow-md">
              Out of Stock
            </span>
          ) : (
            product.isNewArrival && (
              <span className="pointer-events-none absolute top-2.5 left-2.5 z-10 rounded-md bg-[#1c1714]/88 px-2 py-0.5 font-[family-name:var(--font-head)] text-[10px] font-bold tracking-wider text-[#ffd8b0] uppercase backdrop-blur-xs">
                New
              </span>
            )
          )}

          {/* Quick Size + Cart + Order Now Hover Bar */}
          <ProductCardHoverBar product={product} compact />
        </div>
      </InteractiveTiltCard>

      <div className="mt-3 flex flex-1 flex-col">
        <Link
          href={`/products/${product.slug}`}
          className="block focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
        >
          <h3
            className={`line-clamp-1 font-[family-name:var(--font-head)] text-[15px] leading-snug font-bold transition-colors group-hover:text-[var(--orange)] ${
              isDark ? "text-[#f5f2ed]" : "text-[var(--peach-ink)]"
            }`}
          >
            {product.nameBn}
          </h3>

          {product.descriptionBn && (
            <p
              className={`mt-0.5 line-clamp-2 min-h-[2.4em] text-[13px] leading-[1.35] ${
                isDark ? "text-[#b8b0a7]" : "text-[var(--peach-muted)]"
              }`}
            >
              {product.descriptionBn}
            </p>
          )}
        </Link>

        <div className="mt-auto pt-2.5">
          {isOos ? (
            <p className="font-[family-name:var(--font-head)] text-[14px] font-bold text-[#c62828]">
              স্টকে নেই
            </p>
          ) : (
            <p
              className={`font-[family-name:var(--font-head)] text-[16px] font-extrabold sm:text-[17px] ${
                isDark ? "text-[var(--orange)]" : "text-[var(--peach-ink)]"
              }`}
            >
              {formatBdtBn(product.price)}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
