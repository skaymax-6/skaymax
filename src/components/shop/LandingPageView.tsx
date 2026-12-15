"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  MessageCircle,
  Play,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import { formatBdtBn } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import type { StorefrontCmsConfig } from "@/features/cms/schema";
import type { LandingPageRecord } from "@/features/landing-pages/queries";
import {
  resolveLandingOfferPrice,
  resolveLandingVideo,
} from "@/features/landing-pages/schema";
import {
  LandingOrderForm,
  type LandingDeliveryFees,
} from "@/components/shop/LandingOrderForm";

interface LandingPageViewProps {
  page: LandingPageRecord;
  products: CatalogProductDto[];
  cms: StorefrontCmsConfig;
  deliveryFees: LandingDeliveryFees;
}

function scrollToOrder() {
  document.getElementById("order")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function waLink(
  page: LandingPageRecord,
  cms: StorefrontCmsConfig,
  product?: CatalogProductDto,
  displayPrice?: number
): string {
  if (page.content.secondaryCtaHref.startsWith("http")) return page.content.secondaryCtaHref;
  const name = product?.nameBn ?? page.name;
  const priceBit =
    typeof displayPrice === "number" && displayPrice > 0
      ? ` — দাম ${formatBdtBn(displayPrice)}`
      : "";
  const text =
    page.content.whatsappText ||
    `আসসালামু আলাইকুম, আমি SkayMax অ্যাড (${name}${priceBit}) থেকে অর্ডার করতে চাই।`;
  return `https://wa.me/${cms.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function LandingPageView({
  page,
  products,
  cms,
  deliveryFees,
}: LandingPageViewProps) {
  const { content } = page;
  const heroProduct = products[0];
  const heroOffer = heroProduct
    ? resolveLandingOfferPrice(heroProduct.id, heroProduct.price, content.productOffers)
    : null;

  const hero =
    content.heroImageUrl ||
    heroProduct?.fullImageUrl ||
    heroProduct?.cardImageUrl ||
    "/images/products/n1-full.webp";

  const gallery = Array.from(
    new Set(
      [hero, content.secondaryImageUrl, ...(heroProduct?.galleryImages ?? [])].filter(
        Boolean
      ) as string[]
    )
  ).slice(0, 5);

  const priceLabel =
    content.priceLabel || (heroOffer ? formatBdtBn(heroOffer.price) : "");
  const compareAtLabel =
    content.compareAtLabel ||
    (heroOffer?.compareAtPrice ? formatBdtBn(heroOffer.compareAtPrice) : "");
  const wa = waLink(page, cms, heroProduct, heroOffer?.price);
  const video = resolveLandingVideo(content.videoUrl);
  const [activeImg, setActiveImg] = useState(0);
  const [videoOpen, setVideoOpen] = useState(false);
  const [orderProductId, setOrderProductId] = useState(heroProduct?.id ?? "");
  const sticky = content.showStickyBar !== false;
  const mainSrc = gallery[activeImg] ?? hero;

  return (
    <MotionConfig reducedMotion="user">
      <article className="relative min-h-dvh overflow-x-clip bg-[var(--peach-bg)] text-[var(--peach-ink)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[40vh] bg-[radial-gradient(ellipse_at_50%_0%,rgba(232,114,26,0.12),transparent_58%)]"
        />

        <header className="relative mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 py-4 sm:px-8 lg:px-10 lg:py-5">
          <Image
            src="/images/logo/skaymax-light.webp"
            alt="SkayMax"
            width={202}
            height={58}
            priority
            className="h-10 w-auto sm:h-12"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--peach-line)] bg-[var(--peach-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--peach-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--orange)]" />
            100% COD
          </span>
        </header>

        <section className="relative mx-auto grid w-full max-w-[1280px] gap-6 px-5 pb-8 sm:gap-8 sm:px-8 lg:grid-cols-2 lg:items-start lg:gap-12 lg:px-10 lg:pb-12 xl:gap-16">
          {/* Media — large center stage */}
          <div className="lg:sticky lg:top-5">
            <div className="overflow-hidden rounded-[1.35rem] border border-[var(--peach-line)] bg-[var(--peach-surface)] shadow-[0_28px_70px_-36px_rgba(28,23,20,0.5)] sm:rounded-[1.6rem]">
              <div className="relative aspect-[4/5] w-full sm:aspect-[1000/1094] lg:min-h-[560px] xl:min-h-[640px]">
                <Image
                  src={mainSrc}
                  alt={content.headline || page.name}
                  fill
                  priority
                  sizes="(min-width: 1280px) 560px, (min-width: 1024px) 48vw, 94vw"
                  className="object-contain object-top"
                />
                {content.badge ? (
                  <span className="absolute top-4 right-4 rounded-full bg-[var(--orange)] px-3.5 py-1.5 text-[11px] font-extrabold tracking-wide text-white uppercase">
                    {content.badge}
                  </span>
                ) : null}
                {video.kind !== "none" && content.showVideo ? (
                  <button
                    type="button"
                    onClick={() => setVideoOpen(true)}
                    className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full border border-[var(--peach-line)] bg-[var(--peach-surface)]/95 px-4 py-2 text-sm font-bold shadow-sm"
                  >
                    <Play className="h-4 w-4 fill-[var(--orange)] text-[var(--orange)]" />
                    ভিডিও দেখুন
                  </button>
                ) : null}
              </div>
              {gallery.length > 1 ? (
                <div className="flex gap-2.5 overflow-x-auto border-t border-[var(--peach-line)] p-3 sm:p-4">
                  {gallery.map((src, idx) => (
                    <button
                      key={`${src}-${idx}`}
                      type="button"
                      onClick={() => setActiveImg(idx)}
                      className={`relative h-16 w-12 shrink-0 overflow-hidden rounded-xl sm:h-[4.5rem] sm:w-14 ${
                        activeImg === idx
                          ? "ring-2 ring-[var(--orange)] ring-offset-2"
                          : "opacity-75 ring-1 ring-[var(--peach-line)] hover:opacity-100"
                      }`}
                    >
                      <Image src={src} alt="" fill className="object-cover object-top" sizes="56px" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Copy + order — big readable column */}
          <div className="space-y-5 lg:space-y-6 lg:pt-2">
            {content.offerLabel ? (
              <p className="inline-flex rounded-full border border-[var(--orange)]/35 bg-[var(--orange)]/10 px-3.5 py-1 text-xs font-bold text-[var(--orange)] sm:text-sm">
                {content.offerLabel}
              </p>
            ) : content.kicker ? (
              <p className="text-xs font-bold tracking-[0.2em] text-[var(--orange)] uppercase sm:text-[13px]">
                {content.kicker}
              </p>
            ) : null}

            <h1 className="font-[family-name:var(--font-head)] text-[clamp(30px,4.2vw,48px)] leading-[1.08] font-bold tracking-[-0.02em]">
              {content.headline || page.name}
            </h1>

            {content.subheadline ? (
              <p className="max-w-[42ch] text-[15px] leading-[1.7] text-[var(--peach-muted)] sm:text-base lg:max-w-[46ch]">
                {content.subheadline}
              </p>
            ) : null}

            <div className="flex flex-wrap items-end gap-3">
              {priceLabel ? (
                <p className="font-[family-name:var(--font-head)] text-4xl font-bold text-[var(--orange)] sm:text-[2.75rem]">
                  {priceLabel}
                </p>
              ) : null}
              {compareAtLabel ? (
                <p className="mb-1.5 text-lg font-semibold text-[var(--peach-muted)] line-through">
                  {compareAtLabel}
                </p>
              ) : null}
              <p className="mb-2 text-sm font-semibold text-[var(--peach-muted)]">
                {cms.deliveryEtaDhakaBn} ঢাকা · COD
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={scrollToOrder}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border-b-4 border-[var(--orange)] bg-[#141414] font-[family-name:var(--font-head)] text-sm font-bold text-white sm:text-base"
              >
                <ShoppingBag className="h-4 w-4 text-[var(--orange)]" />
                {content.primaryCtaLabel || "অর্ডার করুন"}
              </button>
              {content.showWhatsapp !== false ? (
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#25d366] font-[family-name:var(--font-head)] text-sm font-bold text-[#08240f] sm:text-base"
                >
                  <MessageCircle className="h-4 w-4" />
                  {content.secondaryCtaLabel || "WhatsApp"}
                </a>
              ) : null}
            </div>

            {content.showProducts && products.length > 1 ? (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {products.map((product) => {
                  const offer = resolveLandingOfferPrice(
                    product.id,
                    product.price,
                    content.productOffers
                  );
                  const on = orderProductId === product.id;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        setOrderProductId(product.id);
                        scrollToOrder();
                      }}
                      className={`flex min-w-[11rem] items-center gap-3 rounded-2xl border p-2.5 text-left transition-colors ${
                        on
                          ? "border-[var(--orange)] bg-[var(--orange)]/8"
                          : "border-[var(--peach-line)] bg-[var(--peach-surface)] hover:border-[var(--orange)]/50"
                      }`}
                    >
                      <span className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-[#efe8de]">
                        <Image
                          src={product.cardImageUrl || product.fullImageUrl}
                          alt=""
                          fill
                          className="object-cover object-top"
                          sizes="48px"
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{product.nameBn}</span>
                        <span className="text-sm font-bold text-[var(--orange)]">
                          {formatBdtBn(offer.price)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <LandingOrderForm
              key={orderProductId || "default"}
              page={page}
              products={products}
              deliveryFees={deliveryFees}
              initialProductId={orderProductId}
              compact={false}
            />

            {content.showVideo && video.kind !== "none" ? (
              <div className="overflow-hidden rounded-2xl border border-[var(--peach-line)]">
                <VideoFrame video={video} open />
              </div>
            ) : null}

            {content.showFaq && content.faq.length > 0 ? (
              <div className="space-y-2">
                {content.faq.slice(0, 5).map((item) => (
                  <details
                    key={item.q}
                    className="rounded-xl border border-[var(--peach-line)] bg-[var(--peach-surface)] px-4 py-3"
                  >
                    <summary className="cursor-pointer list-none text-sm font-bold marker:content-none">
                      {item.q}
                    </summary>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--peach-muted)]">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <footer className="px-5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] pt-4 text-center text-xs text-[var(--peach-muted)] sm:px-8 lg:pb-10">
          <Image
            src="/images/logo/skaymax-light.webp"
            alt="SkayMax"
            width={140}
            height={40}
            className="mx-auto h-8 w-auto opacity-90"
          />
          <p className="mt-2">Premium COD · Ad Landing</p>
        </footer>

        {sticky ? (
          <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--peach-line)] bg-[var(--peach-surface)]/95 px-4 pt-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
            <div className="mx-auto grid max-w-[480px] grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={scrollToOrder}
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border-b-4 border-[var(--orange)] bg-[#141414] text-sm font-bold text-white"
              >
                <ShoppingBag className="h-4 w-4 text-[var(--orange)]" />
                অর্ডার
              </button>
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-[#25d366] text-sm font-bold text-[#08240f]"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            </div>
          </div>
        ) : null}

        <AnimatePresence>
          {videoOpen && video.kind !== "none" ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1c1714]/80 p-4 sm:p-8"
              onClick={() => setVideoOpen(false)}
            >
              <button
                type="button"
                aria-label="Close"
                className="absolute top-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white"
                onClick={() => setVideoOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
              <div className="w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
                <VideoFrame video={video} open />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </article>
    </MotionConfig>
  );
}

function VideoFrame({
  video,
  open,
}: {
  video: ReturnType<typeof resolveLandingVideo>;
  open?: boolean;
}) {
  if (video.kind === "none") return null;
  if (video.kind === "file" && video.fileSrc) {
    return (
      <video
        src={video.fileSrc}
        controls
        playsInline
        className="aspect-video w-full bg-black"
      />
    );
  }
  if ((video.kind === "youtube" || video.kind === "vimeo") && video.embedSrc) {
    return (
      <div className="aspect-video bg-black">
        {(open ?? true) && (
          <iframe
            src={video.embedSrc}
            title="Landing video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        )}
      </div>
    );
  }
  return null;
}
