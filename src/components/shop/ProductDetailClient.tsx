"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ViewTransition, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  ArrowRight,
  BellRing,
  Check,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { trackAddToCart, trackPurchase, trackViewContent } from "@/lib/analytics/events";
import { launchOrderCelebrationConfetti } from "@/lib/confetti";
import {
  BD_DISTRICTS,
  isDhakaDistrict,
  STORE_INFO,
  type ProductSize,
} from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";
import { safeUuidV4 } from "@/lib/utils";
import { useCartStore } from "@/features/cart/store";
import type { CatalogProductDto } from "@/features/catalog/types";
import type { CreatedOrderSummary } from "@/server/services/orders";
import { FitFinderDialog } from "./FitFinderDialog";
import { SizeGuideDialog } from "./SizeGuideDialog";

interface ProductDetailClientProps {
  product: CatalogProductDto;
  initialSize?: ProductSize;
  deliveryFees?: {
    dhaka: number | null;
    outside: number | null;
    isConfigured: boolean;
    etaDhakaBn?: string;
    etaOutsideBn?: string;
  };
}

export function ProductDetailClient({
  product,
  initialSize,
  deliveryFees = { dhaka: 120, outside: 120, isConfigured: true },
}: ProductDetailClientProps) {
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
  const [fitFinderOpen, setFitFinderOpen] = useState(false);
  const [addedBanner, setAddedBanner] = useState(false);
  const [flyKey, setFlyKey] = useState(0);
  const [waitlistPhone, setWaitlistPhone] = useState("");
  const [waitlistLoading, setWaitlistLoading] = useState(false);
  const [waitlistMsg, setWaitlistMsg] = useState<string | null>(null);
  const [waitlistErr, setWaitlistErr] = useState<string | null>(null);

  // WhatsApp Direct Order Modal (saves to DB + Admin AND opens WhatsApp)
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [waName, setWaName] = useState("");
  const [waPhone, setWaPhone] = useState("");
  const [waDistrict, setWaDistrict] = useState<string>("ঢাকা");
  const [waAddress, setWaAddress] = useState("");
  const [waSubmitting, setWaSubmitting] = useState(false);
  const [waErr, setWaErr] = useState<string | null>(null);
  const [waCompleted, setWaCompleted] = useState<{
    order: CreatedOrderSummary;
    waHref: string;
  } | null>(null);
  const waIdemRef = useRef<{ sig: string; key: string } | null>(null);

  useEffect(() => {
    trackViewContent({
      id: product.id,
      name: product.nameBn,
      price: product.price,
      category: product.categoryNameBn,
    });
  }, [product.id, product.nameBn, product.price, product.categoryNameBn]);

  const galleryUrls =
    product.galleryImages && product.galleryImages.length > 0
      ? product.galleryImages
      : [product.fullImageUrl, product.cardImageUrl].filter(Boolean);

  const gallery = galleryUrls.map((url, idx) => {
    const role =
      url === product.cardImageUrl
        ? "কার্ড"
        : url === product.fullImageUrl
          ? "বিস্তারিত"
          : null;
    return {
      url,
      label:
        idx === 0
          ? "মূল ছবি (প্রথমে দেখাবে)"
          : role
            ? `${role} ভিউ`
            : `ছবি ${idx + 1}`,
      alt: `${product.nameBn} — ${idx === 0 ? "মূল" : `ছবি ${idx + 1}`}`,
    };
  });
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

  function handleExpressOrder() {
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
    router.push("/checkout");
  }

  async function handleStockAlertSubmit(e: React.FormEvent) {
    e.preventDefault();
    setWaitlistErr(null);
    setWaitlistMsg(null);
    setWaitlistLoading(true);
    try {
      const res = await fetch("/api/stock-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          size: selectedSize,
          phone: waitlistPhone,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setWaitlistErr(data.error ?? "সাবস্ক্রিপশন ব্যর্থ হয়েছে।");
        return;
      }
      setWaitlistMsg(data.message ?? "স্টকে আসামাত্রই আমরা আপনাকে জানিয়ে দেব।");
      setWaitlistPhone("");
    } catch {
      setWaitlistErr("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setWaitlistLoading(false);
    }
  }

  function getWaIdemKey(variantId: string): string {
    const sig = `${variantId}:${qty}:${waPhone.trim()}`;
    if (waIdemRef.current && waIdemRef.current.sig === sig) {
      return waIdemRef.current.key;
    }
    const key = safeUuidV4();
    waIdemRef.current = { sig, key };
    return key;
  }

  async function handleWhatsAppOrderSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedVariant || selectedVariant.stock <= 0 || waSubmitting) return;

    const orderQty = Math.min(qty, selectedVariant.stock);
    setWaErr(null);
    setWaSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: waName,
          phone: waPhone,
          district: waDistrict,
          address: waAddress,
          orderChannel: "whatsapp",
          idempotencyKey: getWaIdemKey(selectedVariant.id),
          items: [{ variantId: selectedVariant.id, qty: orderQty }],
        }),
      });
      const data = (await res.json()) as { order?: CreatedOrderSummary; error?: string };
      if (!res.ok || !data.order) {
        setWaErr(data.error ?? "অর্ডার সম্পন্ন করা যায়নি। অনুগ্রহ করে সঠিক তথ্য দিন।");
        return;
      }

      const order = data.order;
      if (!order.replayed) {
        trackPurchase(order.orderNo, order.total, [selectedVariant.id]);
      }

      const feeText = order.deliveryFeeConfigured
        ? formatBdtBn(order.deliveryFee)
        : "কনফার্মেশনের সময় জানানো হবে";
      const lines = [
        `নতুন WhatsApp অর্ডার #${order.orderNo} (${STORE_INFO.brandName})`,
        `পণ্য: ${product.nameBn}`,
        `সাইজ: ${selectedSize} | পরিমাণ: ${toBnDigits(orderQty)}টি`,
        `সাবটোটাল: ${formatBdtBn(order.subtotal)}`,
        `ডেলিভারি চার্জ (${order.district}): ${feeText}`,
        `মোট প্রদেয় (COD): ${formatBdtBn(order.total)}`,
        `নাম: ${order.customerName}`,
        `মোবাইল: ${order.phone}`,
        `ঠিকানা: ${order.address}, ${order.district}`,
      ].join("\n");

      const waHref = `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(lines)}`;
      setWaCompleted({ order, waHref });
      void launchOrderCelebrationConfetti();
      window.open(waHref, "_blank", "noopener,noreferrer");
    } catch {
      setWaErr("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setWaSubmitting(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid grid-cols-1 items-start gap-8 pb-28 lg:grid-cols-2 lg:gap-10 lg:pb-0">
        <div className="flex w-full flex-col-reverse gap-4 sm:flex-row sm:items-start lg:sticky lg:top-28 lg:gap-5">
          {gallery.length > 1 && (
            <div className="flex shrink-0 gap-2.5 overflow-x-auto pb-1 sm:flex-col sm:overflow-visible sm:pb-0">
              {gallery.map((g, idx) => {
                const active = activeImgIdx === idx;
                return (
                  <button
                    key={`${g.url}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveImgIdx(idx);
                      setZoomed(false);
                    }}
                    aria-label={g.label}
                    aria-pressed={active}
                    className={`relative h-[82px] w-[62px] shrink-0 overflow-hidden rounded-xl bg-[#efe8de] shadow-sm transition-all duration-200 sm:h-[88px] sm:w-[66px] ${
                      active
                        ? "ring-2 ring-[var(--orange)] ring-offset-2 ring-offset-[var(--peach-bg)]"
                        : "opacity-75 ring-1 ring-[#e4d8cb] hover:opacity-100 hover:ring-[var(--orange)]/40"
                    }`}
                  >
                    <span className="absolute top-1 left-1 z-10 grid h-5 min-w-5 place-items-center rounded-full bg-black/65 px-1 text-[10px] font-bold text-white">
                      {toBnDigits(idx + 1)}
                    </span>
                    <Image
                      src={g.url}
                      alt={g.alt}
                      width={66}
                      height={88}
                      className="h-full w-full object-cover object-top"
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="min-w-0 flex-1">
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
              className="group/zoom relative aspect-[1000/1094] w-full cursor-zoom-in overflow-hidden rounded-2xl border border-[#e8ddd0] bg-[linear-gradient(165deg,#fdf9f4_0%,#f0e6d8_100%)] shadow-[0_20px_48px_-28px_rgba(60,40,20,0.35)]"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeImg.url}
                  initial={{ opacity: 0.45 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.45 }}
                  transition={{ duration: 0.22, ease: "easeOut" }}
                  className="absolute inset-0"
                >
                  <ViewTransition name={`product-${product.slug}-${activeImgIdx}`}>
                    <Image
                      src={activeImg.url}
                      alt={activeImg.alt}
                      fill
                      priority={activeImgIdx === 0}
                      sizes="(min-width: 1024px) 48vw, 92vw"
                      style={{
                        transformOrigin: zoomOrigin,
                        transform: zoomed ? "scale(1.85)" : "scale(1)",
                        objectFit: "contain",
                        objectPosition: "center top",
                      }}
                      className="h-full w-full object-contain object-top transition-transform duration-200 ease-out"
                    />
                  </ViewTransition>
                </motion.div>
              </AnimatePresence>

              <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 bg-black/55 px-2 py-1 text-[10px] font-medium text-white opacity-0 backdrop-blur-xs transition-opacity duration-200 group-hover/zoom:opacity-100 group-focus-visible/zoom:opacity-100">
                <ZoomIn className="h-3 w-3" />
                {zoomed ? "জুম বন্ধ" : "জুম"}
              </span>

              <AnimatePresence>
                {flyKey > 0 && (
                  <motion.div
                    key={flyKey}
                    initial={{ opacity: 0.95, scale: 0.9, x: 0, y: 0 }}
                    animate={{ opacity: 0, scale: 0.22, x: 240, y: -240 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute top-1/2 left-1/2 z-20 h-20 w-16 -translate-x-1/2 -translate-y-1/2 overflow-hidden border-2 border-[var(--orange)] shadow-2xl"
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
            </div>
          </div>
        </div>

        {/* Right: Atelier Specification & Action Column */}
        <motion.div
          initial={false}
          animate={{ opacity: 1 }}
          className="min-w-0 space-y-6"
        >
          <div className="border-b border-[var(--peach-line)] pb-6">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold tracking-[0.16em] text-[#b85a00] uppercase">
              <span>{product.categoryNameBn}</span>
              {product.isNewArrival && (
                <span className="rounded-full bg-[#161412] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[var(--orange)]">
                  New Arrival
                </span>
              )}
              {product.colorTags.map((tag) => (
                <span
                  key={tag}
                  className="border border-[var(--peach-line)] bg-[var(--peach-surface)] px-2.5 py-0.5 text-[11px] font-semibold tracking-normal text-[var(--peach-muted)] normal-case"
                >
                  {tag}
                </span>
              ))}
            </div>

            <h1 className="mt-2.5 font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,38px)] leading-[1.2] font-bold text-[var(--peach-ink)]">
              {product.nameBn}
            </h1>
            {product.descriptionBn && (
              <p className="mt-2 text-base leading-relaxed text-[var(--peach-muted)]">
                {product.descriptionBn}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <span className="font-[family-name:var(--font-head)] text-3xl font-extrabold text-[var(--peach-ink)]">
                  {formatBdtBn(product.price)}
                </span>
                {!product.inStock ? (
                  <span className="bg-[#c62828] px-3 py-1 font-[family-name:var(--font-head)] text-xs font-bold tracking-wider text-white uppercase">
                    Out of Stock
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#15803d]" />
                    ইন স্টক · ক্যাশ অন ডেলিভারি
                  </span>
                )}
              </div>
              {selectedVariant && (
                <span className="font-[family-name:var(--font-head)] text-xs text-[var(--peach-muted)]">
                  SKU: {selectedVariant.sku}
                </span>
              )}
            </div>
          </div>

          {/* Size Selector & Tools */}
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)]">
                সাইজ নির্বাচন করুন{" "}
                <span className="font-normal text-[var(--peach-muted)]">
                  ({selectedSize})
                </span>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setFitFinderOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 bg-[var(--orange)]/15 px-3 py-1 font-[family-name:var(--font-head)] text-xs font-bold text-[#9c4c00] transition-colors hover:bg-[var(--orange)]/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  সঠিক সাইজ খুঁজুন
                </button>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[var(--peach-ink)] underline underline-offset-4 hover:text-[var(--orange)]"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  সাইজ গাইড
                </button>
              </div>
            </div>

            {variantStock > 0 && variantStock <= 3 && (
              <p className="mb-3 inline-flex items-center gap-2 bg-[#fff3e0] px-3 py-1 text-xs font-bold text-[#9c4c00]">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-[#e67e22]" />
                {selectedSize} সাইজে আর মাত্র {toBnDigits(variantStock)}টি বাকি
              </p>
            )}

            <div className="flex flex-wrap gap-2.5">
              {product.variants.map((v) => {
                const isOos = v.stock <= 0;
                const isSelected = selectedSize === v.size;
                return (
                  <motion.button
                    key={v.id}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedSize(v.size);
                      setQty(1);
                    }}
                    className={`inline-flex min-w-[68px] cursor-pointer items-center justify-center gap-1.5 rounded-full border px-4 py-2 font-[family-name:var(--font-head)] text-sm font-bold tracking-wide transition-all ${
                      isOos
                        ? isSelected
                          ? "border-[#c62828] bg-[#c62828] text-white ring-2 ring-[#c62828]/40 ring-offset-2 ring-offset-[var(--peach-bg)]"
                          : "border-[#c62828]/40 bg-[#fdf2f2] text-[#9b1c1c] hover:border-[#c62828]"
                        : isSelected
                          ? "border-[#161412] bg-[#161412] text-white ring-2 ring-[var(--orange)] ring-offset-2 ring-offset-[var(--peach-bg)]"
                          : "border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-ink)] hover:border-[var(--orange)]"
                    }`}
                  >
                    <span className={isOos ? "line-through opacity-85" : ""}>{v.size}</span>
                    {isOos && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider uppercase ${
                          isSelected
                            ? "bg-white text-[#c62828]"
                            : "bg-[#c62828] text-white"
                        }`}
                      >
                        Out of Stock
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-medium">
              {variantStock > 0 ? (
                <span className="text-[var(--peach-muted)]">
                  {selectedSize} সাইজ · {toBnDigits(variantStock)}টি স্টকে উপলব্ধ
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fdecec] px-2.5 py-0.5 font-bold text-[#c62828]">
                  সাইজ {selectedSize} · Out of Stock (স্টক নেই)
                </span>
              )}
            </div>
          </div>

          {/* Quantity Stepper & Luxury Dual CTA */}
          <div className="space-y-3">
            <div className="flex items-stretch gap-3">
              <div
                aria-label="পরিমাণ"
                className="inline-flex items-center border border-[var(--peach-line)] bg-[var(--peach-surface)]"
              >
                <button
                  type="button"
                  disabled={variantStock <= 0 || qty <= 1}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="পরিমাণ কমান"
                  className="grid h-12 w-11 cursor-pointer place-items-center text-[var(--peach-ink)] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-9 text-center font-[family-name:var(--font-head)] text-base font-bold text-[var(--peach-ink)]">
                  {toBnDigits(qty)}
                </span>
                <button
                  type="button"
                  disabled={variantStock <= 0 || qty >= Math.min(5, variantStock)}
                  onClick={() => setQty((q) => Math.min(5, variantStock, q + 1))}
                  aria-label="পরিমাণ বাড়ান"
                  className="grid h-12 w-11 cursor-pointer place-items-center text-[var(--peach-ink)] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={variantStock <= 0}
                onClick={handleAddToCart}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-2 border px-5 font-[family-name:var(--font-head)] text-sm font-bold transition-all active:scale-[0.99] ${
                  variantStock <= 0
                    ? "cursor-not-allowed border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-muted)] opacity-50"
                    : "border-[var(--peach-ink)] bg-[var(--peach-surface)] text-[var(--peach-ink)] hover:border-[var(--orange)]"
                }`}
              >
                <ShoppingBag className="h-4 w-4" />
                {variantStock <= 0 ? "এই সাইজ স্টকে নেই" : "কার্টে যোগ করুন"}
              </button>
            </div>

            <button
              type="button"
              disabled={variantStock <= 0}
              onClick={handleExpressOrder}
              className={`group flex w-full cursor-pointer items-center justify-center gap-2 border-b-4 py-4 font-[family-name:var(--font-head)] text-base font-bold tracking-wide transition-all active:scale-[0.99] ${
                variantStock <= 0
                  ? "cursor-not-allowed border-[#999] bg-[#b5b0aa] text-[#1c1714]"
                  : "border-[var(--orange)] bg-[#161412] text-white hover:bg-[var(--red)]"
              }`}
            >
              <span>{variantStock <= 0 ? "Out of Stock" : "Buy Now · ক্যাশ অন ডেলিভারি"}</span>
              {variantStock > 0 && (
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              )}
            </button>

            {variantStock > 0 && (
              <button
                type="button"
                onClick={() => {
                  setWaErr(null);
                  setWaCompleted(null);
                  setWaModalOpen(true);
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-sm border border-[#1a9c4b]/35 bg-[#25d366] py-3.5 font-[family-name:var(--font-head)] text-sm font-extrabold tracking-wide text-[#08240f] transition-all hover:bg-[#1fc15c] active:scale-[0.99]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp-এ অর্ডার করুন</span>
              </button>
            )}
          </div>

          <AnimatePresence>
            {addedBanner && (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="flex items-center justify-between gap-3 border-l-4 border-[#15803d] bg-[#e9f9ef] px-4 py-3 text-sm font-semibold text-[#0d4d24]"
              >
                <span className="flex items-center gap-2">
                  <Check className="h-4 w-4" />
                  {product.nameBn} (সাইজ {selectedSize}) কার্টে যোগ হয়েছে।
                </span>
                <Link href="/checkout" className="font-bold underline">
                  চেকআউট →
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Out-of-Stock Waitlist Card */}
          {variantStock <= 0 && (
            <form
              onSubmit={handleStockAlertSubmit}
              className="border border-[var(--peach-line)] bg-[var(--peach-surface)] p-5"
            >
              <div className="flex items-center gap-2 font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)]">
                <BellRing className="h-4 w-4 text-[var(--orange)]" />
                {selectedSize} সাইজ আবার স্টকে এলে জানান
              </div>
              <p className="mt-1 text-xs text-[var(--peach-muted)]">
                আপনার মোবাইল বা WhatsApp নম্বর দিন — রিস্টক হওয়া মাত্রই SMS-এ জানাব।
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="tel"
                  required
                  value={waitlistPhone}
                  onChange={(e) => setWaitlistPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  aria-label="স্টক অ্যালার্ট মোবাইল নম্বর"
                  className="h-11 flex-1 border border-[var(--peach-line)] bg-[var(--peach-bg)] px-3.5 text-sm text-[var(--peach-ink)] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                />
                <button
                  type="submit"
                  disabled={waitlistLoading}
                  className="cursor-pointer border-b-2 border-[var(--orange)] bg-[#161412] px-5 text-xs font-bold text-white hover:bg-[var(--red)] disabled:opacity-60"
                >
                  {waitlistLoading ? "সেভ হচ্ছে..." : "জানান"}
                </button>
              </div>
              {waitlistMsg && (
                <p role="status" className="mt-2 text-xs font-semibold text-[#15803d]">
                  {waitlistMsg}
                </p>
              )}
              {waitlistErr && (
                <p role="alert" className="mt-2 text-xs font-semibold text-[#c62828]">
                  {waitlistErr}
                </p>
              )}
            </form>
          )}

          {/* Guarantees Row */}
          <div className="grid grid-cols-3 gap-2 border-y border-[var(--peach-line)] py-4 text-center text-xs">
            <div className="flex flex-col items-center gap-1.5">
              <Truck className="h-4 w-4 text-[var(--orange)]" />
              <span className="font-semibold text-[var(--peach-ink)]">
                ঢাকায় {STORE_INFO.deliveryEtaDhakaBn}
              </span>
              <span className="text-[11px] text-[var(--peach-muted)]">
                বাইরে {STORE_INFO.deliveryEtaOutsideBn}
              </span>
            </div>
            <div className="flex flex-col items-center gap-1.5 border-x border-[var(--peach-line)] px-1">
              <RefreshCw className="h-4 w-4 text-[var(--orange)]" />
              <span className="font-semibold text-[var(--peach-ink)]">
                {toBnDigits(STORE_INFO.sizeExchangeDays)} দিনে সাইজ বদল
              </span>
              <span className="text-[11px] text-[var(--peach-muted)]">সহজ এক্সচেঞ্জ</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[var(--orange)]" />
              <span className="font-semibold text-[var(--peach-ink)]">১০০% COD</span>
              <span className="text-[11px] text-[var(--peach-muted)]">হাতে পেয়ে পেমেন্ট</span>
            </div>
          </div>

          {/* Editorial Craft Accordions */}
          <div className="divide-y divide-[var(--peach-line)] border-b border-[var(--peach-line)]">
            <details open className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)]">
                <span>কাপড় ও কাটিং বৈশিষ্ট্য</span>
                <span className="text-lg text-[var(--orange)] transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[var(--peach-muted)]">
                বাংলাদেশের আবহাওয়ার উপযোগী শ্বাসপ্রশ্বাসযোগ্য নরম কটন ব্লেন্ড, কলার ও কাফে
                নিখুঁত কনট্রাস্ট ফিনিশ। প্রতিদিনের ব্যবহার, জুম্মা এবং উৎসবের আয়োজনের জন্য
                মানানসই।
              </p>
            </details>

            <details className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)]">
                <span>ডেলিভারি ও সাইজ বদল নীতিমালা</span>
                <span className="text-lg text-[var(--orange)] transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[var(--peach-muted)]">
                অর্ডার কনফার্মের পর ঢাকায় {STORE_INFO.deliveryEtaDhakaBn} ও সারা বাংলাদেশে{" "}
                {STORE_INFO.deliveryEtaOutsideBn}-এর মধ্যে কুরিয়ার ডেলিভারি। অব্যবহৃত ও
                পরিষ্কার অবস্থায় {toBnDigits(STORE_INFO.sizeExchangeDays)} দিনের মধ্যে সাইজ
                বদলযোগ্য।
              </p>
            </details>

            <details className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)]">
                <span>ওয়াশ ও যত্ন নির্দেশিকা</span>
                <span className="text-lg text-[var(--orange)] transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[var(--peach-muted)]">
                হালকা ডিটারজেন্টে ঠান্ডা পানিতে হাতে বা মৃদু সাইকেলে ধুয়ে ছায়ায় শুকান। কলার ও
                কাফের উজ্জ্বলতা ধরে রাখতে সরাসরি কড়া রোদে না শুকানো ভালো।
              </p>
            </details>
          </div>
        </motion.div>
      </div>

      {/* Mobile Sticky Bottom Quick-Order Bar (sits cleanly above MobileBottomNav) */}
      {variantStock > 0 && (
        <div className="fixed right-0 bottom-[60px] left-0 z-30 mb-[env(safe-area-inset-bottom,0px)] flex items-center justify-between gap-3 border-t border-[var(--peach-line)] bg-[var(--peach-surface)]/95 px-4 py-2.5 shadow-[0_-8px_20px_-10px_rgba(0,0,0,0.25)] backdrop-blur-md md:hidden">
          <div className="min-w-0">
            <p className="truncate font-[family-name:var(--font-head)] text-xs font-bold text-[var(--peach-ink)]">
              {product.nameBn} · সাইজ {selectedSize}
            </p>
            <p className="font-[family-name:var(--font-head)] text-sm font-extrabold text-[var(--orange)]">
              {formatBdtBn(product.price)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="WhatsApp-এ অর্ডার"
              onClick={() => {
                setWaErr(null);
                setWaCompleted(null);
                setWaModalOpen(true);
              }}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-[#25d366] text-[#08240f]"
            >
              <MessageCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleExpressOrder}
              className="shrink-0 cursor-pointer rounded-full border-b-2 border-[var(--orange)] bg-[#161412] px-5 py-2.5 font-[family-name:var(--font-head)] text-xs font-extrabold tracking-wide text-white"
            >
              Buy Now
            </button>
          </div>
        </div>
      )}

      {/* WhatsApp Direct Order Modal (Saves order to DB/Admin & opens WhatsApp) */}
      <AnimatePresence>
        {waModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setWaModalOpen(false)}
              className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="WhatsApp ডিরেক্ট অর্ডার"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="relative z-10 max-h-[90vh] w-full max-w-[500px] overflow-y-auto rounded-t-2xl border border-[var(--peach-line)] bg-[var(--peach-surface)] p-6 shadow-2xl sm:rounded-2xl"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--peach-line)] pb-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.16em] text-[#15803d] uppercase">
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp Direct Order
                  </p>
                  <h2 className="mt-0.5 font-[family-name:var(--font-head)] text-xl font-bold text-[var(--peach-ink)]">
                    WhatsApp-এ দ্রুত অর্ডার করুন
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setWaModalOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-full border border-[var(--peach-line)] text-[var(--peach-ink)] hover:border-[var(--orange)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {waCompleted ? (
                <div className="mt-5 space-y-4 text-center">
                  <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#25d366]/20 text-[#15803d]">
                    <Check className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="font-[family-name:var(--font-head)] text-lg font-bold text-[var(--peach-ink)]">
                      অর্ডার #{waCompleted.order.orderNo} কনফার্ম হয়েছে!
                    </h3>
                    <p className="mt-1 text-sm text-[var(--peach-muted)]">
                      অর্ডারটি অ্যাডমিন প্যানেলে সংরক্ষিত হয়েছে। WhatsApp চ্যাট ওপেন না হলে নিচের বাটনে ক্লিক করুন:
                    </p>
                  </div>
                  <div className="flex flex-col gap-2.5 pt-2">
                    <a
                      href={waCompleted.waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25d366] py-3.5 font-[family-name:var(--font-head)] text-sm font-extrabold text-[#08240f]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp-এ অর্ডার পাঠান
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <Link
                      href={`/track?orderNo=${waCompleted.order.orderNo}&phone=${encodeURIComponent(waCompleted.order.phone)}`}
                      className="inline-flex items-center justify-center rounded-xl border border-[var(--peach-line)] py-2.5 text-xs font-bold text-[var(--peach-ink)] hover:border-[var(--orange)]"
                    >
                      অর্ডার ট্র্যাক করুন →
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleWhatsAppOrderSubmit} className="mt-4 space-y-4">
                  {/* Live Order Snapshot */}
                  {(() => {
                    const waFee = isDhakaDistrict(waDistrict)
                      ? deliveryFees.dhaka
                      : deliveryFees.outside;
                    const subtotal = product.price * qty;
                    const estTotal = waFee !== null ? subtotal + waFee : subtotal;
                    return (
                      <div className="rounded-xl border border-[var(--peach-line)] bg-[var(--peach-bg)] p-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2 font-bold text-[var(--peach-ink)]">
                          <span>
                            {product.nameBn} (সাইজ {selectedSize}) × {toBnDigits(qty)}
                          </span>
                          <span>{formatBdtBn(subtotal)}</span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[var(--peach-muted)]">
                          <span>ডেলিভারি চার্জ ({waDistrict})</span>
                          <span>
                            {waFee !== null ? formatBdtBn(waFee) : "কনফার্মেশনে জানানো হবে"}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-[var(--peach-line)] pt-2 font-[family-name:var(--font-head)] text-sm font-extrabold text-[var(--peach-ink)]">
                          <span>মোট প্রদেয় (COD)</span>
                          <span className="text-[var(--orange)]">{formatBdtBn(estTotal)}</span>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-xs font-semibold text-[var(--peach-ink)]">
                      আপনার নাম
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={waName}
                        onChange={(e) => setWaName(e.target.value)}
                        placeholder="পূর্ণ নাম লিখুন"
                        className="h-10 rounded-lg border border-[var(--peach-line)] bg-[var(--peach-bg)] px-3 text-sm font-normal text-[var(--peach-ink)] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                      />
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-[var(--peach-ink)]">
                      মোবাইল নম্বর
                      <input
                        type="tel"
                        required
                        inputMode="tel"
                        value={waPhone}
                        onChange={(e) => setWaPhone(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="h-10 rounded-lg border border-[var(--peach-line)] bg-[var(--peach-bg)] px-3 text-sm font-normal text-[var(--peach-ink)] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                      />
                    </label>
                  </div>

                  <label className="grid gap-1 text-xs font-semibold text-[var(--peach-ink)]">
                    জেলা
                    <select
                      value={waDistrict}
                      onChange={(e) => setWaDistrict(e.target.value)}
                      className="h-10 rounded-lg border border-[var(--peach-line)] bg-[var(--peach-bg)] px-3 text-sm font-normal text-[var(--peach-ink)] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                    >
                      {BD_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="grid gap-1 text-xs font-semibold text-[var(--peach-ink)]">
                    সম্পূর্ণ ডেলিভারি ঠিকানা
                    <textarea
                      required
                      rows={2}
                      minLength={5}
                      value={waAddress}
                      onChange={(e) => setWaAddress(e.target.value)}
                      placeholder="বাড়ি নং, রোড নং, এলাকা, থানা..."
                      className="rounded-lg border border-[var(--peach-line)] bg-[var(--peach-bg)] px-3 py-2 text-sm font-normal text-[var(--peach-ink)] focus-visible:outline-2 focus-visible:outline-[var(--orange)]"
                    />
                  </label>

                  {waErr && (
                    <p
                      role="alert"
                      className="rounded-lg bg-[#fdecec] px-3 py-2 text-xs font-semibold text-[#c4201c]"
                    >
                      {waErr}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={waSubmitting}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25d366] py-3.5 font-[family-name:var(--font-head)] text-sm font-extrabold text-[#08240f] transition-colors hover:bg-[#1fc15c] disabled:opacity-60"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {waSubmitting ? "অর্ডার তৈরি হচ্ছে..." : "অর্ডার কনফার্ম করে WhatsApp-এ যান"}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <SizeGuideDialog open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
      <FitFinderDialog
        open={fitFinderOpen}
        onClose={() => setFitFinderOpen(false)}
        onSelectSize={(size) => {
          setSelectedSize(size);
          setQty(1);
        }}
      />
    </MotionConfig>
  );
}
