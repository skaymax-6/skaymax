"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Check, ShoppingBag } from "lucide-react";
import { trackAddToCart } from "@/lib/analytics/events";
import type { CatalogProductDto } from "@/features/catalog/types";
import { useCartStore } from "@/features/cart/store";

interface ProductCardHoverBarProps {
  product: CatalogProductDto;
  compact?: boolean;
}

export function ProductCardHoverBar({ product, compact = false }: ProductCardHoverBarProps) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);

  const defaultVariant =
    product.variants.find((v) => v.size === "L" && v.stock > 0) ??
    product.variants.find((v) => v.stock > 0) ??
    product.variants[0];

  const [justAdded, setJustAdded] = useState(false);

  const isOos = !product.inStock || !defaultVariant || defaultVariant.stock <= 0;

  function handleQuickCart(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (isOos || !defaultVariant) return;

    addItem({
      variantId: defaultVariant.id,
      productId: product.id,
      slug: product.slug,
      nameBn: product.nameBn,
      size: defaultVariant.size,
      unitPrice: product.price,
      qty: 1,
      imageUrl: product.cardImageUrl,
    });
    trackAddToCart({
      id: product.id,
      name: product.nameBn,
      price: product.price,
      qty: 1,
    });
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  }

  function handleBuyNow(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (isOos || !defaultVariant) return;

    addItem({
      variantId: defaultVariant.id,
      productId: product.id,
      slug: product.slug,
      nameBn: product.nameBn,
      size: defaultVariant.size,
      unitPrice: product.price,
      qty: 1,
      imageUrl: product.cardImageUrl,
    });
    router.push("/checkout");
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className={`pointer-events-none absolute z-20 hidden translate-y-3 rounded-full border border-white/15 bg-[#161412]/88 text-white opacity-0 shadow-[0_14px_30px_-8px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 sm:block ${
        compact ? "inset-x-2 bottom-2 p-1" : "inset-x-3 bottom-3 p-1.5"
      }`}
    >
      {!product.inStock ? (
        <Link
          href={`/products/${product.slug}`}
          className={`flex w-full items-center justify-center gap-1.5 rounded-full font-[family-name:var(--font-head)] font-bold tracking-wide whitespace-nowrap text-[#ffd8b0] transition-colors hover:text-white ${
            compact ? "py-1.5 text-[10.5px]" : "py-1.5 text-[11px]"
          }`}
        >
          <span>Notify Me</span>
          <ArrowRight className="h-3 w-3 shrink-0" />
        </Link>
      ) : (
        <div className={`grid grid-cols-2 ${compact ? "gap-1" : "gap-1.5"}`}>
          <button
            type="button"
            disabled={isOos}
            onClick={handleQuickCart}
            className={`flex cursor-pointer items-center justify-center gap-1 rounded-full font-[family-name:var(--font-head)] font-bold tracking-wide whitespace-nowrap transition-colors ${
              compact ? "px-1.5 py-1.5 text-[10.5px]" : "gap-1.5 py-2 text-[11px]"
            } ${
              justAdded
                ? "bg-[#15803d] text-white"
                : "bg-white/12 text-white hover:bg-white/22"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-[var(--orange)]" />
                <span>কার্ট</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isOos}
            onClick={handleBuyNow}
            className={`flex cursor-pointer items-center justify-center gap-1 rounded-full bg-[var(--orange)] font-[family-name:var(--font-head)] font-extrabold tracking-wide whitespace-nowrap text-[#141414] transition-colors hover:bg-white ${
              compact ? "px-1.5 py-1.5 text-[10.5px]" : "py-2 text-[11px]"
            }`}
          >
            <span>Buy Now</span>
            <ArrowRight className="h-3 w-3 shrink-0" />
          </button>
        </div>
      )}
    </div>
  );
}
