"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, MessageCircle, ShieldCheck, Truck } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import type { CatalogProductDto } from "@/features/catalog/types";
import type { LandingPageRecord } from "@/features/landing-pages/queries";
import type { StorefrontCmsConfig } from "@/features/cms/schema";

interface LandingPageViewProps {
  page: LandingPageRecord;
  products: CatalogProductDto[];
  cms: StorefrontCmsConfig;
}

function waLink(page: LandingPageRecord, cms: StorefrontCmsConfig): string {
  if (page.content.secondaryCtaHref.startsWith("http")) return page.content.secondaryCtaHref;
  const text = page.content.whatsappText || `আসসালামু আলাইকুম, ${page.name} পেজ থেকে অর্ডার করতে চাই।`;
  return `https://wa.me/${cms.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export function LandingPageView({ page, products, cms }: LandingPageViewProps) {
  const { content, template } = page;
  const hero = content.heroImageUrl || products[0]?.fullImageUrl || "/images/products/n1-full.webp";
  const secondary = content.secondaryImageUrl || products[0]?.cardImageUrl || hero;
  const wa = waLink(page, cms);
  const primaryHref = content.primaryCtaHref || (products[0] ? `/products/${products[0].slug}` : "/products");

  return (
    <article className="bg-[var(--peach-bg)]">
      {template === "spotlight" ? (
        <SpotlightHero
          content={content}
          hero={hero}
          primaryHref={primaryHref}
          wa={wa}
        />
      ) : template === "convert" ? (
        <ConvertHero content={content} hero={hero} primaryHref={primaryHref} wa={wa} />
      ) : template === "collection" ? (
        <CollectionHero content={content} hero={hero} secondary={secondary} primaryHref={primaryHref} />
      ) : template === "campaign" ? (
        <CampaignHero content={content} hero={hero} primaryHref={primaryHref} wa={wa} />
      ) : (
        <EditorialHero content={content} hero={hero} primaryHref={primaryHref} wa={wa} />
      )}

      {content.showTrust && content.highlights.length > 0 && (
        <section className="mx-auto grid max-w-[1100px] grid-cols-1 gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6">
          {content.highlights.map((h) => (
            <div
              key={h.title}
              className="rounded-2xl border border-[var(--peach-line)] bg-[var(--peach-surface)] p-5"
            >
              <p className="font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)]">
                {h.title}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--peach-muted)]">{h.body}</p>
            </div>
          ))}
        </section>
      )}

      {content.showProducts && products.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-4 pb-14 sm:px-6 lg:px-8">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
                Selected Rack
              </p>
              <h2 className="mt-1 font-[family-name:var(--font-head)] text-2xl font-bold text-[var(--peach-ink)]">
                এই পেজের পণ্য
              </h2>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-sm font-bold text-[var(--peach-ink)] hover:text-[var(--orange)]"
            >
              সব দেখুন <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {content.showWhatsapp && (
        <section className="mx-auto max-w-[920px] px-4 pb-14 sm:px-6">
          <div className="overflow-hidden rounded-3xl bg-[#141414] px-6 py-10 text-center text-white sm:px-12">
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[var(--orange)] uppercase">
              Direct Order
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-head)] text-[clamp(22px,3vw,34px)] font-bold">
              WhatsApp-এ এক মেসেজে অর্ডার
            </h2>
            <p className="mx-auto mt-2 max-w-[46ch] text-sm text-white/70">
              সাইজ বলুন, ঠিকানা দিন — আমরা কনফার্ম করে কুরিয়ার করে দেব। {cms.phoneDisplay}
            </p>
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#25d366] px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-[#08240f]"
            >
              <MessageCircle className="h-4 w-4" />
              {content.secondaryCtaLabel || "WhatsApp-এ অর্ডার"}
            </a>
          </div>
        </section>
      )}

      {content.showFaq && content.faq.length > 0 && (
        <section className="mx-auto max-w-[760px] px-4 pb-16 sm:px-6">
          <h2 className="mb-5 font-[family-name:var(--font-head)] text-2xl font-bold text-[var(--peach-ink)]">
            সচরাচর জিজ্ঞাসা
          </h2>
          <div className="space-y-3">
            {content.faq.map((item) => (
              <details
                key={item.q}
                className="rounded-xl border border-[var(--peach-line)] bg-[var(--peach-surface)] px-4 py-3"
              >
                <summary className="cursor-pointer font-[family-name:var(--font-head)] text-sm font-bold">
                  {item.q}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-[var(--peach-muted)]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-center gap-5 px-4 pb-16 text-xs font-semibold text-[var(--peach-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[var(--orange)]" /> 100% COD
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Truck className="h-4 w-4 text-[var(--orange)]" /> {cms.deliveryEtaDhakaBn} ঢাকা
        </span>
      </div>
    </article>
  );
}

function EditorialHero({
  content,
  hero,
  primaryHref,
  wa,
}: {
  content: LandingPageRecord["content"];
  hero: string;
  primaryHref: string;
  wa: string;
}) {
  return (
    <section className="mx-auto grid max-w-[1280px] items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        {content.kicker && (
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#b85a00] uppercase">
            {content.kicker}
          </p>
        )}
        <h1 className="mt-2 font-[family-name:var(--font-head)] text-[clamp(32px,5vw,56px)] leading-[1.08] font-bold text-[var(--peach-ink)]">
          {content.headline}
        </h1>
        {content.subheadline && (
          <p className="mt-4 max-w-[42ch] text-base leading-relaxed text-[var(--peach-muted)] md:text-lg">
            {content.subheadline}
          </p>
        )}
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href={primaryHref}
            className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white"
          >
            {content.primaryCtaLabel} <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--peach-line)] bg-white px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold"
          >
            {content.secondaryCtaLabel}
          </a>
        </div>
      </motion.div>
      <div className="relative aspect-[1000/1094] overflow-hidden rounded-2xl bg-[#efe8de]">
        <Image src={hero} alt={content.headline} fill sizes="(min-width: 1024px) 46vw, 94vw" className="object-contain" />
      </div>
    </section>
  );
}

function CampaignHero({
  content,
  hero,
  primaryHref,
  wa,
}: {
  content: LandingPageRecord["content"];
  hero: string;
  primaryHref: string;
  wa: string;
}) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0">
        <Image src={hero} alt="" fill className="object-cover object-top opacity-30" sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#f7f1ea] via-[#f7f1ea]/90 to-[var(--peach-bg)]" />
      </div>
      <div className="relative mx-auto max-w-[820px] px-4 py-16 text-center sm:py-24">
        {content.badge && (
          <span className="inline-flex rounded-full bg-[#141414] px-3 py-1 text-[11px] font-bold tracking-[0.16em] text-[var(--orange)] uppercase">
            {content.badge}
          </span>
        )}
        <h1 className="mt-4 font-[family-name:var(--font-head)] text-[clamp(34px,6vw,62px)] leading-[1.05] font-bold text-[var(--peach-ink)]">
          {content.headline}
        </h1>
        <p className="mx-auto mt-4 max-w-[46ch] text-base text-[var(--peach-muted)] md:text-lg">
          {content.subheadline}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href={primaryHref}
            className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-7 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white"
          >
            {content.primaryCtaLabel}
          </Link>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#25d366] px-7 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-[#08240f]"
          >
            <MessageCircle className="h-4 w-4" />
            {content.secondaryCtaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}

function SpotlightHero({
  content,
  hero,
  primaryHref,
  wa,
}: {
  content: LandingPageRecord["content"];
  hero: string;
  primaryHref: string;
  wa: string;
}) {
  return (
    <section className="mx-auto grid max-w-[1200px] items-start gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-14">
      <div className="relative aspect-[1000/1094] overflow-hidden rounded-2xl bg-[#efe8de]">
        <Image src={hero} alt={content.headline} fill sizes="(min-width: 1024px) 48vw, 94vw" className="object-contain" />
      </div>
      <div className="lg:sticky lg:top-28 lg:pt-6">
        {content.kicker && (
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
            {content.kicker}
          </p>
        )}
        <h1 className="mt-2 font-[family-name:var(--font-head)] text-[clamp(28px,4vw,44px)] font-bold">
          {content.headline}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--peach-muted)]">{content.subheadline}</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={primaryHref}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#141414] px-5 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white"
          >
            {content.primaryCtaLabel}
          </Link>
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25d366] px-5 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-[#08240f]"
          >
            {content.secondaryCtaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}

function CollectionHero({
  content,
  hero,
  secondary,
  primaryHref,
}: {
  content: LandingPageRecord["content"];
  hero: string;
  secondary: string;
  primaryHref: string;
}) {
  return (
    <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
            {content.kicker}
          </p>
          <h1 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(28px,4vw,44px)] font-bold">
            {content.headline}
          </h1>
          <p className="mt-2 max-w-[50ch] text-[var(--peach-muted)]">{content.subheadline}</p>
        </div>
        <Link
          href={primaryHref}
          className="inline-flex items-center gap-2 rounded-full bg-[#141414] px-5 py-2.5 text-sm font-bold text-white"
        >
          {content.primaryCtaLabel}
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[hero, secondary].map((src) => (
          <div key={src} className="relative aspect-[4/4.3] overflow-hidden rounded-2xl bg-[#efe8de]">
            <Image src={src} alt={content.headline} fill sizes="(min-width: 768px) 46vw, 94vw" className="object-contain" />
          </div>
        ))}
      </div>
    </section>
  );
}

function ConvertHero({
  content,
  hero,
  primaryHref,
  wa,
}: {
  content: LandingPageRecord["content"];
  hero: string;
  primaryHref: string;
  wa: string;
}) {
  return (
    <section className="mx-auto max-w-[520px] px-4 py-8 sm:py-12">
      <div className="relative aspect-[1000/1094] overflow-hidden rounded-2xl bg-[#efe8de]">
        <Image src={hero} alt={content.headline} fill sizes="520px" className="object-contain" />
      </div>
      <div className="mt-6 text-center">
        {content.badge && (
          <span className="text-[11px] font-bold tracking-[0.16em] text-[#b85a00] uppercase">
            {content.badge}
          </span>
        )}
        <h1 className="mt-2 font-[family-name:var(--font-head)] text-[clamp(26px,6vw,36px)] font-bold">
          {content.headline}
        </h1>
        <p className="mt-2 text-sm text-[var(--peach-muted)]">{content.subheadline}</p>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25d366] px-5 py-4 font-[family-name:var(--font-head)] text-base font-bold text-[#08240f]"
        >
          <MessageCircle className="h-5 w-5" />
          {content.primaryCtaLabel}
        </a>
        <Link href={primaryHref} className="mt-3 inline-flex text-sm font-bold underline">
          ওয়েবসাইটে সাইজ দেখুন
        </Link>
      </div>
    </section>
  );
}
