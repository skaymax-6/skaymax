import { z } from "zod";
import { STORE_INFO } from "@/lib/config/business";

export const LANDING_TEMPLATES = [
  "editorial",
  "campaign",
  "spotlight",
  "collection",
  "convert",
] as const;
export type LandingTemplate = (typeof LANDING_TEMPLATES)[number];

export const LANDING_TEMPLATE_META: Record<
  LandingTemplate,
  { label: string; blurb: string }
> = {
  editorial: {
    label: "Premium Editorial",
    blurb: "Luxury full-bleed lookbook — ads & brand campaigns.",
  },
  campaign: {
    label: "Festival / Offer",
    blurb: "Eid, Jumma, flash sale — high urgency conversion.",
  },
  spotlight: {
    label: "Single Product Ad",
    blurb: "One product, price, Order + WhatsApp — best for Meta ads.",
  },
  collection: {
    label: "Multi Product Drop",
    blurb: "Several products on one ad landing with sticky CTAs.",
  },
  convert: {
    label: "WhatsApp Instant",
    blurb: "Mobile-first one-tap WhatsApp order for boosts.",
  },
};

export const landingHighlightSchema = z.object({
  title: z.string().trim().max(80),
  body: z.string().trim().max(220),
});

export const landingFaqSchema = z.object({
  q: z.string().trim().max(200),
  a: z.string().trim().max(600),
});

/** Per-product ad price — LP only; never writes back to catalog. */
export const landingProductOfferSchema = z.object({
  productId: z.string().uuid(),
  /** Display / ad price on this landing (whole taka). Empty = use catalog price. */
  price: z.number().int().min(1).max(10_000_000).optional(),
  /** Optional strikethrough “before” price for urgency. */
  compareAtPrice: z.number().int().min(1).max(10_000_000).optional(),
});

export type LandingProductOffer = z.infer<typeof landingProductOfferSchema>;

export const landingPageContentSchema = z.object({
  kicker: z.string().trim().max(80).default(""),
  headline: z.string().trim().max(160).default(""),
  subheadline: z.string().trim().max(400).default(""),
  badge: z.string().trim().max(80).default(""),
  heroImageUrl: z.string().trim().max(500).default(""),
  secondaryImageUrl: z.string().trim().max(500).default(""),
  /** YouTube / Vimeo / direct .mp4 URL */
  videoUrl: z.string().trim().max(500).default(""),
  primaryCtaLabel: z.string().trim().max(60).default("এখনই অর্ডার করুন"),
  primaryCtaHref: z.string().trim().max(200).default("#order"),
  secondaryCtaLabel: z.string().trim().max(60).default("WhatsApp-এ অর্ডার"),
  secondaryCtaHref: z.string().trim().max(300).default(""),
  whatsappText: z.string().trim().max(500).default(""),
  /** Optional free-text hero price; if empty, derived from productOffers / catalog */
  priceLabel: z.string().trim().max(40).default(""),
  /** Optional free-text compare/MRP next to hero price */
  compareAtLabel: z.string().trim().max(40).default(""),
  offerLabel: z.string().trim().max(60).default(""),
  /** LP-only prices keyed by product — shop catalog stays untouched */
  productOffers: z.array(landingProductOfferSchema).max(24).default([]),
  highlights: z.array(landingHighlightSchema).max(6).default([]),
  faq: z.array(landingFaqSchema).max(8).default([]),
  showProducts: z.boolean().default(true),
  showWhatsapp: z.boolean().default(true),
  showFaq: z.boolean().default(true),
  showTrust: z.boolean().default(true),
  showStickyBar: z.boolean().default(true),
  showVideo: z.boolean().default(true),
});

export type LandingPageContent = z.infer<typeof landingPageContentSchema>;

export const landingPageWriteSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "URL শুধু ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন।")
    .optional(),
  template: z.enum(LANDING_TEMPLATES).default("spotlight"),
  status: z.enum(["draft", "published"]).optional(),
  seoTitle: z.string().trim().max(80).optional(),
  seoDescription: z.string().trim().max(180).optional(),
  productIds: z.array(z.string().uuid()).max(24).optional(),
  content: landingPageContentSchema.partial().optional(),
});

export function slugifyLandingName(name: string): string {
  const ascii = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (ascii.length >= 2) return ascii;
  return `lp-${Date.now().toString(36)}`;
}

export function defaultLandingContent(
  name: string,
  template: LandingTemplate
): LandingPageContent {
  const base: LandingPageContent = {
    kicker: "SkayMax Premium",
    headline: name,
    subheadline:
      "কলার ও কাফে নিখুঁত কনট্রাস্ট। হাতে পেয়ে পেমেন্ট — সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
    badge: "COD Available",
    heroImageUrl: "/images/products/n1-full.webp",
    secondaryImageUrl: "/images/products/n1-card.webp",
    videoUrl: "",
    primaryCtaLabel: "এখনই অর্ডার করুন",
    primaryCtaHref: "#order",
    secondaryCtaLabel: "WhatsApp-এ অর্ডার",
    secondaryCtaHref: "",
    whatsappText: `আসসালামু আলাইকুম, আমি SkayMax (${name}) অ্যাড থেকে অর্ডার করতে চাই।`,
    priceLabel: "",
    compareAtLabel: "",
    offerLabel: "",
    productOffers: [],
    highlights: [
      {
        title: "ক্যাশ অন ডেলিভারি",
        body: "হাতে পেয়ে পেমেন্ট — আগে কোনো অগ্রিম টাকা লাগে না।",
      },
      {
        title: `ঢাকায় ${STORE_INFO.deliveryEtaDhakaBn}`,
        body: `সারা দেশে ${STORE_INFO.deliveryEtaOutsideBn}-এ কুরিয়ার।`,
      },
      {
        title: `${STORE_INFO.sizeExchangeDays} দিনে সাইজ বদল`,
        body: "অব্যবহৃত ও পরিষ্কার অবস্থায় সাইজ পরিবর্তনযোগ্য।",
      },
    ],
    faq: [
      {
        q: "পেমেন্ট কীভাবে করব?",
        a: "শুধু ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে টাকা দিবেন।",
      },
      {
        q: "সাইজ মিলবে কিভাবে?",
        a: "পেজে সাইজ গাইড দেখুন অথবা WhatsApp-এ মেজারমেন্ট পাঠান।",
      },
    ],
    showProducts: true,
    showWhatsapp: true,
    showFaq: true,
    showTrust: true,
    showStickyBar: true,
    showVideo: true,
  };

  if (template === "campaign") {
    return {
      ...base,
      kicker: "Limited Drop",
      badge: "Festival Offer",
      primaryCtaLabel: "অফার অর্ডার করুন",
      offerLabel: "সীমিত সময়ের অফার",
    };
  }
  if (template === "spotlight") {
    return {
      ...base,
      kicker: "Signature Piece",
      primaryCtaLabel: "সাইজ বেছে অর্ডার করুন",
      showProducts: true,
      badge: "Best Seller",
    };
  }
  if (template === "convert") {
    return {
      ...base,
      kicker: "WhatsApp Instant Order",
      primaryCtaLabel: "WhatsApp-এ অর্ডার",
      showFaq: false,
      showProducts: false,
    };
  }
  if (template === "collection") {
    return {
      ...base,
      kicker: "The Drop",
      subheadline: "লুকবুক থেকে সরাসরি সাইজ ও স্টক দেখে অর্ডার করুন।",
      primaryCtaLabel: "কালেকশন অর্ডার",
    };
  }
  return base;
}

/** Resolve LP display price for a catalog product (never mutates shop price). */
export function resolveLandingOfferPrice(
  productId: string,
  catalogPrice: number,
  offers: LandingProductOffer[] | undefined
): { price: number; compareAtPrice?: number; isCustom: boolean } {
  const offer = offers?.find((o) => o.productId === productId);
  const price =
    typeof offer?.price === "number" && offer.price > 0 ? offer.price : catalogPrice;
  const compareAtPrice =
    typeof offer?.compareAtPrice === "number" && offer.compareAtPrice > price
      ? offer.compareAtPrice
      : undefined;
  return {
    price,
    compareAtPrice,
    isCustom: typeof offer?.price === "number" && offer.price > 0 && offer.price !== catalogPrice,
  };
}

/** Parse YouTube / Vimeo / direct video for embeds. */
export function resolveLandingVideo(url: string): {
  kind: "youtube" | "vimeo" | "file" | "none";
  embedSrc?: string;
  fileSrc?: string;
} {
  const raw = url.trim();
  if (!raw) return { kind: "none" };

  const yt =
    raw.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
    ) ?? raw.match(/^[A-Za-z0-9_-]{11}$/);
  if (yt) {
    const id = yt[1] ?? yt[0];
    return {
      kind: "youtube",
      embedSrc: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
    };
  }

  const vimeo = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) {
    return {
      kind: "vimeo",
      embedSrc: `https://player.vimeo.com/video/${vimeo[1]}`,
    };
  }

  if (/\.(mp4|webm|ogg)(\?|$)/i.test(raw) || raw.includes("/uploads/")) {
    return { kind: "file", fileSrc: raw };
  }

  return { kind: "none" };
}
