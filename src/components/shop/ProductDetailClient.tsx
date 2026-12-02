"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ViewTransition, useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Check, Ruler, ShoppingBag, Truck, ZoomIn } from "lucide-react";
import { trackAddToCart, trackViewContent } from "@/lib/analytics/events";
import { STORE_INFO, type ProductSize } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { useCartStore } from "@/features/cart/store";
import type { CatalogProductDto } from "@/features/catalog/types";
import { SizeGuideDialog } from "./SizeGuideDialog";

interface ProductDetailClientProps {
  product: CatalogProductDto;
  initialSize?: ProductSize;
}

export function ProductDetailClient({ product, initialSize }: ProductDetailClientProps) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);

  const firstAvailable =
    product.variants.find((v) => v.size === initialSize && v.stock > 0)?.size ??
    product.variants.find((v) => v.stock > 0)?.size ??
    product.variants[0]?.size ??
    "L";

  const [selectedSize, setSelectedSize] = useState<ProductSize>(firstAvailable);
  const [qty, setQty] = useState(1);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState("50% 35%");
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [addedBanner, setAddedBanner] = useState(false);
  const [flyKey, setFlyKey] = useState(0);

  useEffect(() => {
    trackViewContent({
      id: product.id,
      name: product.nameBn,
      price: product.price,
      category: product.categoryNameBn,
    });
  }, [product.id, product.nameBn, product.price, product.categoryNameBn]);

  const gallery = [
    { url: product.fullImageUrl, alt: `${product.nameBn} বিস্তারিত ছবি` },
    { url: product.cardImageUrl, alt: `${product.nameBn} পূর্ণ লুক` },
  ];
  const activeImg = gallery[activeImgIdx] ?? gallery[0];
  const selectedVariant = product.variants.find((v) => v.size === selectedSize);
  const variantStock = selectedVariant?.stock ?? 0;

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  }

  function handleAddToCart() {
    if (!selectedVariant || selectedVariant.stock <= 0) return;
    const addQty = Math.min(qty, selectedVariant.stock);
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      slug: product.slug,
      nameBn: product.nameBn,
      size: selectedVariant.size,
      unitPrice: product.price,
      qty: addQty,
      imageUrl: product.cardImageUrl,
    });
    trackAddToCart({
      id: product.id,
      name: product.nameBn,
      price: product.price,
      qty: addQty,
    });
    setFlyKey((k) => k + 1);
    setAddedBanner(true);
    window.setTimeout(() => setAddedBanner(false), 2600);
  }

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-[minmax(0,500px)_1fr] md:gap-12">
        {/* Gallery with Zoom */}
        <div>
          <div
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setZoomed(false)}
            onClick={() => setZoomed((z) => !z)}
            role="button"
            tabIndex={0}
            aria-label={zoomed ? "জুম বন্ধ করুন" : "ছবি জুম করে দেখুন"}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setZoomed((z) => !z);
              }
            }}
            className="relative cursor-zoom-in overflow-hidden rounded-2xl border border-[#e3d9cc] bg-white shadow-[0_14px_30px_-12px_rgba(0,0,0,0.28)]"
          >
            <ViewTransition name={`product-${product.slug}`}>
              <Image
                src={activeImg.url}
                alt={activeImg.alt}
                width={1000}
                height={1200}
                priority
                style={{
                  transformOrigin: zoomOrigin,
                  transform: zoomed ? "scale(1.85)" : "scale(1)",
                }}
                className="aspect-[1145/1374] w-full object-contain transition-transform duration-200 ease-out"
              />
            </ViewTransition>

            <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-xs font-semibold text-white">
              <ZoomIn className="h-3.5 w-3.5" />
              {zoomed ? "জুম চালু (বন্ধ করতে ক্লিক)" : "জুম করতে ক্লিক করুন"}
            </span>

            <MotionConfig reducedMotion="user">
              <AnimatePresence>
                {flyKey > 0 && (
                  <motion.div
                    key={flyKey}
                    initial={{ opacity: 0.95, scale: 0.9, x: 0, y: 0 }}
                    animate={{ opacity: 0, scale: 0.25, x: 220, y: -220 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute top-1/2 left-1/2 z-20 h-20 w-16 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg border-2 border-[var(--orange)] shadow-xl"
                  >
                    <Image
                      src={product.cardImageUrl}
                      alt=""
                      width={64}
                      height={80}
                      className="h-full w-full object-cover object-top"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </MotionConfig>
          </div>

          <div className="mt-3 flex gap-3">
            {gallery.map((g, idx) => (
              <button
                key={g.url}
                type="button"
                onClick={() => {
                  setActiveImgIdx(idx);
                  setZoomed(false);
                }}
                className={`overflow-hidden rounded-lg border-2 bg-white p-0.5 transition-colors ${
                  activeImgIdx === idx ? "border-[var(--orange)]" : "border-[#e3d9cc]"
                }`}
              >
                <Image
                  src={g.url}
                  alt={g.alt}
                  width={72}
                  height={88}
                  className="h-20 w-16 cursor-pointer rounded object-cover object-top"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Product Info & Variants */}
        <div className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-6 shadow-xs md:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#b85a00] uppercase">
            <span>{product.categoryNameBn}</span>
            {product.colorTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#e3d9cc] bg-white px-2.5 py-0.5 text-[#5c534c]"
              >
                {tag}
              </span>
            ))}
          </div>

          <h1 className="mt-2 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] leading-tight font-bold">
            {product.nameBn}
          </h1>
          <p className="mt-1.5 text-base text-[var(--peach-muted)]">{product.descriptionBn}</p>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-[family-name:var(--font-head)] text-3xl font-bold text-[#1c1714]">
              {formatBdtBn(product.price)}
            </span>
            {!product.inStock && (
              <span className="rounded-full bg-[#c62828] px-3 py-1 text-xs font-bold text-white">
                Out of Stock
              </span>
            )}
          </div>

          {/* Size & Stock per Size */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-[family-name:var(--font-head)] text-sm font-bold">
                সাইজ বেছে নিন
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#c4201c] underline"
              >
                <Ruler className="h-4 w-4" />
                সাইজ গাইড
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {product.variants.map((v) => {
                const isOos = v.stock <= 0;
                const isSelected = selectedSize === v.size;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={isOos}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedSize(v.size);
                      setQty(1);
                    }}
                    className={`flex cursor-pointer flex-col items-center rounded-lg border px-3 py-2.5 font-[family-name:var(--font-head)] transition-colors ${
                      isOos
                        ? "cursor-not-allowed border-[#e3d9cc] bg-[#f4efe9] opacity-50"
                        : isSelected
                          ? "border-[#1c1714] bg-[#1c1714] text-white"
                          : "border-[#e3d9cc] bg-white text-[#1c1714] hover:border-[var(--orange)]"
                    }`}
                  >
                    <span className="text-base font-bold">{v.size}</span>
                    <span
                      className={`text-xs ${
                        isOos
                          ? "text-[#c62828]"
                          : isSelected
                            ? "text-[#ffd8b0]"
                            : "text-[var(--peach-muted)]"
                      }`}
                    >
                      {isOos ? "স্টকে নেই" : `স্টক: ${toBnDigits(v.stock)}টি`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 rounded-lg border border-[#e3d9cc] bg-white px-3 py-2.5 text-sm font-medium">
              পরিমাণ:
              <select
                value={qty}
                disabled={variantStock <= 0}
                onChange={(e) => setQty(Number(e.target.value))}
                className="bg-transparent font-bold outline-none"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n} disabled={n > variantStock}>
                    {toBnDigits(n)}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              disabled={variantStock <= 0}
              onClick={handleAddToCart}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#1c1714] px-5 py-3.5 font-[family-name:var(--font-head)] text-base font-bold transition-colors ${
                variantStock <= 0
                  ? "cursor-not-allowed border-[#ccc] bg-[#e6e1db] text-[#7a6f67]"
                  : "bg-white text-[#1c1714] hover:bg-black/5"
              }`}
            >
              <ShoppingBag className="h-5 w-5" />
              {variantStock <= 0 ? "এই সাইজ স্টকে নেই" : "কার্টে যোগ করুন"}
            </button>

            <button
              type="button"
              disabled={variantStock <= 0}
              onClick={() => {
                if (!selectedVariant || selectedVariant.stock <= 0) return;
                addItem({
                  variantId: selectedVariant.id,
                  productId: product.id,
                  slug: product.slug,
                  nameBn: product.nameBn,
                  size: selectedVariant.size,
                  unitPrice: product.price,
                  qty: Math.min(qty, selectedVariant.stock),
                  imageUrl: product.cardImageUrl,
                });
                router.push("/checkout");
              }}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border-b-4 px-5 py-3.5 font-[family-name:var(--font-head)] text-base font-bold transition-colors ${
                variantStock <= 0
                  ? "cursor-not-allowed border-[#999] bg-[#b5b0aa] text-[#1c1714]"
                  : "border-[var(--orange)] bg-[#1c1714] text-white hover:bg-[var(--red)]"
              }`}
            >
              {variantStock <= 0 ? "স্টকে নেই" : "এখনই অর্ডার করুন (COD)"}
            </button>
          </div>

          <AnimatePresence>
            {addedBanner && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-[#25d366] bg-[#e9f9ef] px-4 py-3 text-sm font-semibold text-[#0d4d24]"
              >
                <span className="flex items-center gap-2">
                  <Check className="h-4 w-4" />
                  {product.nameBn} (সাইজ {selectedSize}) কার্টে যোগ হয়েছে।
                </span>
                <Link href="/checkout" className="underline">
                  চেকআউট করুন →
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Delivery & Exchange Facts */}
          <div className="mt-6 grid gap-2.5 border-t border-[#e3d9cc] pt-5 text-sm text-[var(--peach-muted)]">
            <p className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#b85a00]" />
              <span>
                ডেলিভারি: ঢাকায় {STORE_INFO.deliveryEtaDhakaBn}, সারা দেশে{" "}
                {STORE_INFO.deliveryEtaOutsideBn} (ক্যাশ অন ডেলিভারি)
              </span>
            </p>
            <p>
              ✓ ডেলিভারির {toBnDigits(STORE_INFO.sizeExchangeDays)} দিনের মধ্যে সাইজ বদলের
              সুবিধা (অব্যবহৃত ও পরিষ্কার থাকতে হবে)।
            </p>
            {selectedVariant && (
              <p className="text-xs text-[#7a6f67]">SKU: {selectedVariant.sku}</p>
            )}
          </div>
        </div>
      </div>

      <SizeGuideDialog open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </>
  );
}
