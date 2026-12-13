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
    label: "Editorial Lookbook",
    blurb: "Full photography, quiet type — luxury fashion magazine feel.",
  },
  campaign: {
    label: "Festival Campaign",
    blurb: "Eid / Jumma / offer landing with COD + WhatsApp conversion.",
  },
  spotlight: {
    label: "Product Spotlight",
    blurb: "One hero product, PDP-style story and buy buttons.",
  },
  collection: {
    label: "Collection Grid",
    blurb: "Lookbook images plus a merchandising product grid.",
  },
  convert: {
    label: "WhatsApp Convert",
    blurb: "Mobile-first one-tap order page for ads and boosts.",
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

export const landingPageContentSchema = z.object({
  kicker: z.string().trim().max(80).default(""),
  headline: z.string().trim().max(160).default(""),
  subheadline: z.string().trim().max(400).default(""),
  badge: z.string().trim().max(80).default(""),
  heroImageUrl: z.string().trim().max(500).default(""),
  secondaryImageUrl: z.string().trim().max(500).default(""),
  primaryCtaLabel: z.string().trim().max(60).default("এখনই দেখুন"),
  primaryCtaHref: z.string().trim().max(200).default("/products"),
  secondaryCtaLabel: z.string().trim().max(60).default("WhatsApp-এ অর্ডার"),
  secondaryCtaHref: z.string().trim().max(300).default(""),
  whatsappText: z.string().trim().max(500).default(""),
  highlights: z.array(landingHighlightSchema).max(6).default([]),
  faq: z.array(landingFaqSchema).max(8).default([]),
  showProducts: z.boolean().default(true),
  showWhatsapp: z.boolean().default(true),
  showFaq: z.boolean().default(true),
  showTrust: z.boolean().default(true),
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
  template: z.enum(LANDING_TEMPLATES).default("editorial"),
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
    kicker: "SkayMax Atelier",
    headline: name,
    subheadline:
      "কলার ও কাফে নিখুঁত কনট্রাস্ট। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
    badge: "",
    heroImageUrl: "/images/products/n1-full.webp",
    secondaryImageUrl: "/images/products/n1-card.webp",
    primaryCtaLabel: "কালেকশন দেখুন",
    primaryCtaHref: "/products",
    secondaryCtaLabel: "WhatsApp-এ অর্ডার",
    secondaryCtaHref: "",
    whatsappText: `আসসালামু আলাইকুম, আমি SkayMax (${name}) পেজ থেকে অর্ডার করতে চাই।`,
    highlights: [
      { title: "ক্যাশ অন ডেলিভারি", body: "হাতে পেয়ে পেমেন্ট — আগে কোনো টাকা লাগে না।" },
      {
        title: `ঢাকায় ${STORE_INFO.deliveryEtaDhakaBn}`,
        body: `সারা দেশে ${STORE_INFO.deliveryEtaOutsideBn}-এ কুরিয়ার।`,
      },
      {
        title: `${STORE_INFO.sizeExchangeDays} দিনে সাইজ বদল`,
        body: "অব্যবহৃত ও পরিষ্কার অবস্থায় সাইজ পরিবর্তনযোগ্য।",
      },
    ],
    faq: [],
    showProducts: true,
    showWhatsapp: true,
    showFaq: true,
    showTrust: true,
  };

  if (template === "campaign") {
    return {
      ...base,
      kicker: "Limited Drop",
      badge: "New Arrival",
      primaryCtaLabel: "অফার দেখুন",
    };
  }
  if (template === "spotlight") {
    return {
      ...base,
      kicker: "Signature Piece",
      primaryCtaLabel: "সাইজ বেছে নিন",
      showProducts: true,
    };
  }
  if (template === "convert") {
    return {
      ...base,
      kicker: "WhatsApp Order",
      headline: name,
      primaryCtaLabel: "WhatsApp-এ অর্ডার",
      showFaq: false,
    };
  }
  if (template === "collection") {
    return {
      ...base,
      kicker: "The Rack",
      subheadline: "লুকবুক থেকে সরাসরি সাইজ ও স্টক দেখে অর্ডার করুন।",
    };
  }
  return base;
}
