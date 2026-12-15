import type { Metadata } from "next";
import { STORE_INFO } from "@/lib/config/business";
import { formatBdtEn } from "@/lib/money";
import type { CatalogProductDto } from "@/features/catalog/types";
import { getSiteUrl } from "@/app/sitemap";
import type { LandingPageRecord } from "./queries";
import { resolveLandingOfferPrice } from "./schema";

function absolutize(pathOrUrl: string, baseUrl: string): string {
  const raw = pathOrUrl.trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${baseUrl}${raw.startsWith("/") ? "" : "/"}${raw}`;
}

export function landingPageCanonicalUrl(slug: string, baseUrl = getSiteUrl()): string {
  return `${baseUrl}/lp/${slug}`;
}

export function buildLandingKeywords(page: LandingPageRecord): string[] {
  const bits = [
    "SkayMax",
    page.name,
    page.content.headline,
    page.content.badge,
    page.content.offerLabel,
    page.content.kicker,
    "পাঞ্জাবি",
    "প্রিমিয়াম পাঞ্জাবি",
    "ইমিরাতি থোব",
    "Emirati Thobe",
    "ক্যাশ অন ডেলিভারি",
    "COD Bangladesh",
    "Meta ad landing",
  ];
  return Array.from(
    new Set(
      bits
        .flatMap((b) => b.split(/[,|/·•\-–—]+/))
        .map((s) => s.trim())
        .filter((s) => s.length >= 2 && s.length <= 48)
    )
  ).slice(0, 24);
}

export function buildLandingMetadata(page: LandingPageRecord): Metadata {
  const baseUrl = getSiteUrl();
  const canonical = landingPageCanonicalUrl(page.slug, baseUrl);
  const title = (page.seoTitle || page.content.headline || page.name).trim().slice(0, 70);
  const description = (
    page.seoDescription ||
    page.content.subheadline ||
    `${page.name} — SkayMax প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।`
  )
    .trim()
    .slice(0, 160);

  const hero = page.content.heroImageUrl || page.content.secondaryImageUrl;
  const ogImage = hero
    ? {
        url: absolutize(hero, baseUrl),
        width: 1000,
        height: 1094,
        alt: page.content.headline || page.name,
      }
    : undefined;

  const isPublished = page.status === "published";

  return {
    title: { absolute: title },
    description,
    keywords: buildLandingKeywords(page),
    authors: [{ name: STORE_INFO.brandName }],
    creator: STORE_INFO.brandName,
    publisher: STORE_INFO.brandName,
    category: "ecommerce",
    applicationName: STORE_INFO.brandName,
    alternates: {
      canonical,
      languages: {
        "bn-BD": canonical,
        "x-default": canonical,
      },
    },
    robots: isPublished
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        }
      : { index: false, follow: false, nocache: true },
    openGraph: {
      type: "website",
      locale: "bn_BD",
      url: canonical,
      siteName: STORE_INFO.brandName,
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage.url] : undefined,
    },
    other: {
      "geo.region": "BD",
      "geo.placename": "Habiganj",
      "og:locale:alternate": "en_US",
    },
  };
}

export function buildLandingJsonLd(
  page: LandingPageRecord,
  products: CatalogProductDto[]
): Record<string, unknown> {
  const baseUrl = getSiteUrl();
  const canonical = landingPageCanonicalUrl(page.slug, baseUrl);
  const title = page.seoTitle || page.content.headline || page.name;
  const description =
    page.seoDescription ||
    page.content.subheadline ||
    `${page.name} — SkayMax`;
  const hero = absolutize(
    page.content.heroImageUrl ||
      products[0]?.fullImageUrl ||
      products[0]?.cardImageUrl ||
      "/images/products/n1-full.webp",
    baseUrl
  );

  const organization = {
    "@type": "Organization",
    "@id": `${baseUrl}/#organization`,
    name: STORE_INFO.brandName,
    url: baseUrl,
    logo: absolutize("/images/logo/skaymax-logo.png", baseUrl),
    telephone: `+${STORE_INFO.whatsappNumber}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Habiganj",
      addressRegion: "Sylhet",
      addressCountry: "BD",
      streetAddress: STORE_INFO.addressEn,
    },
    sameAs: [STORE_INFO.facebookUrl, STORE_INFO.instagramUrl].filter(Boolean),
  };

  const webPage = {
    "@type": "WebPage",
    "@id": `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    inLanguage: "bn-BD",
    isPartOf: { "@id": `${baseUrl}/#website` },
    about: { "@id": `${baseUrl}/#organization` },
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: hero,
    },
    dateModified: page.updatedAt,
    datePublished: page.createdAt,
  };

  const website = {
    "@type": "WebSite",
    "@id": `${baseUrl}/#website`,
    url: baseUrl,
    name: STORE_INFO.brandName,
    inLanguage: "bn-BD",
    publisher: { "@id": `${baseUrl}/#organization` },
  };

  const breadcrumb = {
    "@type": "BreadcrumbList",
    "@id": `${canonical}#breadcrumb`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "হোম",
        item: baseUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: page.name,
        item: canonical,
      },
    ],
  };

  const productNodes = products.map((product) => {
    const offer = resolveLandingOfferPrice(
      product.id,
      product.price,
      page.content.productOffers
    );
    return {
      "@type": "Product",
      "@id": `${canonical}#product-${product.slug}`,
      name: product.nameBn,
      description: product.descriptionBn ?? description,
      image: [
        absolutize(product.fullImageUrl, baseUrl),
        absolutize(product.cardImageUrl, baseUrl),
      ].filter(Boolean),
      sku: product.slug,
      brand: { "@type": "Brand", name: STORE_INFO.brandName },
      category: product.categoryNameBn,
      offers: {
        "@type": "Offer",
        url: `${baseUrl}/products/${product.slug}`,
        priceCurrency: "BDT",
        price: offer.price,
        availability: product.inStock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        seller: { "@id": `${baseUrl}/#organization` },
      },
    };
  });

  const faq =
    page.content.showFaq && page.content.faq.length > 0
      ? {
          "@type": "FAQPage",
          "@id": `${canonical}#faq`,
          mainEntity: page.content.faq
            .filter((f) => f.q.trim() && f.a.trim())
            .map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: {
                "@type": "Answer",
                text: f.a,
              },
            })),
        }
      : null;

  const offerSummary =
    page.content.priceLabel ||
    (products[0]
      ? formatBdtEn(
          resolveLandingOfferPrice(
            products[0].id,
            products[0].price,
            page.content.productOffers
          ).price
        )
      : "");

  const graph: Record<string, unknown>[] = [
    organization,
    website,
    webPage,
    breadcrumb,
    ...productNodes,
  ];
  if (faq && Array.isArray(faq.mainEntity) && faq.mainEntity.length > 0) {
    graph.push(faq);
  }
  if (offerSummary) {
    graph.push({
      "@type": "Offer",
      "@id": `${canonical}#campaign-offer`,
      name: title,
      description,
      url: canonical,
      priceCurrency: "BDT",
      availability: "https://schema.org/InStock",
      seller: { "@id": `${baseUrl}/#organization` },
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
