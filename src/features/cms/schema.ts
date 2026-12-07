import { z } from "zod";

export const cmsPillarSchema = z.object({
  num: z.string().trim().min(1).max(16),
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(600),
});

export const cmsOrderStepSchema = z.object({
  num: z.string().trim().min(1).max(16),
  title: z.string().trim().min(1).max(120),
  copy: z.string().trim().min(1).max(600),
});

export const cmsFaqSchema = z.object({
  q: z.string().trim().min(1).max(240),
  a: z.string().trim().min(1).max(800),
});

export const storefrontCmsSchema = z.object({
  brandName: z.string().trim().min(1).max(60),
  brandTaglineBn: z.string().trim().min(1).max(120),
  phoneDisplay: z.string().trim().min(6).max(40),
  whatsappNumber: z.string().trim().min(6).max(30),
  addressBn: z.string().trim().min(2).max(240),
  addressEn: z.string().trim().min(2).max(240),
  facebookUrl: z.string().trim().url().max(300),
  instagramUrl: z.string().trim().url().max(300),
  deliveryEtaDhakaBn: z.string().trim().min(1).max(60),
  deliveryEtaOutsideBn: z.string().trim().min(1).max(60),
  deliveryFeeDhaka: z.coerce.number().int().min(0).max(5000).default(120),
  deliveryFeeOutside: z.coerce.number().int().min(0).max(5000).default(120),
  sizeExchangeDays: z.coerce.number().int().min(1).max(60),
  topAnnouncementText: z.string().trim().min(1).max(160),
  marqueeItems: z.array(z.string().trim().min(1).max(160)).min(1).max(16),
  heroEyebrow: z.string().trim().min(1).max(80),
  heroHeadlineLine1: z.string().trim().min(1).max(80),
  heroHeadlineLine2: z.string().trim().min(1).max(80),
  heroSubcopy: z.string().trim().min(1).max(260),
  heroPrimaryCtaLabel: z.string().trim().min(1).max(60),
  hangerKicker: z.string().trim().min(1).max(80),
  hangerTitle: z.string().trim().min(1).max(120),
  hangerSubtitle: z.string().trim().min(1).max(240),
  craftKicker: z.string().trim().min(1).max(80),
  craftTitle: z.string().trim().min(1).max(140),
  craftSubtitle: z.string().trim().min(1).max(400),
  craftPoints: z.array(cmsPillarSchema).min(1).max(6),
  orderSteps: z.array(cmsOrderStepSchema).min(1).max(6),
  faqItems: z.array(cmsFaqSchema).min(1).max(12),
  contactBandKicker: z.string().trim().min(1).max(80),
  contactBandTitle: z.string().trim().min(1).max(140),
  contactBandSubtitle: z.string().trim().min(1).max(260),
  aboutPageTitle: z.string().trim().min(1).max(120),
  aboutKicker: z.string().trim().min(1).max(100),
  aboutHeroHeadlineLead: z.string().trim().min(1).max(120),
  aboutHeroHeadlineAccent: z.string().trim().min(1).max(120),
  aboutHeroHeadlineTail: z.string().trim().max(120),
  aboutHeroBody: z.string().trim().min(1).max(500),
  aboutStoryKicker: z.string().trim().min(1).max(80),
  aboutStoryTitle: z.string().trim().min(1).max(140),
  aboutStoryParagraph1: z.string().trim().min(1).max(800),
  aboutStoryParagraph2: z.string().trim().min(1).max(800),
  aboutPillarsKicker: z.string().trim().min(1).max(80),
  aboutPillarsTitle: z.string().trim().min(1).max(140),
  brandPillars: z.array(cmsPillarSchema).min(1).max(8),
  footerDescription: z.string().trim().min(1).max(400),
});

export type StorefrontCmsConfig = z.infer<typeof storefrontCmsSchema>;

/**
 * Initial database seed values ONLY — stored in PostgreSQL `site_settings` table
 * and editable live from the Admin Content (CMS) panel.
 */
export const INITIAL_STOREFRONT_CMS_SEED: StorefrontCmsConfig = {
  brandName: "SkayMax",
  brandTaglineBn: "প্রিমিয়াম পাঞ্জাবি",
  phoneDisplay: "01886-444620",
  whatsappNumber: "8801886444620",
  addressBn: "হবিগঞ্জ সদর, হবিগঞ্জ, সিলেট বিভাগ",
  addressEn: "Habiganj Sadar, Habiganj, Sylhet Division, Bangladesh",
  facebookUrl: "https://www.facebook.com/SkayMax.Inc/",
  instagramUrl: "https://www.instagram.com/skaymax.inc/",
  deliveryEtaDhakaBn: "১–২ দিন",
  deliveryEtaOutsideBn: "৩–৪ দিন",
  deliveryFeeDhaka: 120,
  deliveryFeeOutside: 120,
  sizeExchangeDays: 3,
  topAnnouncementText: "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি",
  marqueeItems: [
    "কলার কনট্রাস্ট পাঞ্জাবি · ৳২,৪৫০",
    "প্রিমিয়াম ইমিরাতি থোব · ৳২,৯৫০",
    "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি",
    "৩ দিনে সহজ সাইজ পরিবর্তনের সুবিধা",
    "হবিগঞ্জ সদর, সিলেট থেকে সরাসরি ডেলিভারি",
    "সাইজ: M · L · XL · XXL",
  ],
  heroEyebrow: "নতুন কালেকশন",
  heroHeadlineLine1: "প্রতিদিনের স্টাইল,",
  heroHeadlineLine2: "প্রিমিয়াম পাঞ্জাবি",
  heroSubcopy: "কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
  heroPrimaryCtaLabel: "সব পাঞ্জাবি দেখুন",
  hangerKicker: "Curated Garment Rack",
  hangerTitle: "পাঞ্জাবির নতুন কালেকশন",
  hangerSubtitle: "যেকোনো পাঞ্জাবিতে ক্লিক করলে সরাসরি বিস্তারিত, সাইজ ও লাইভ স্টক দেখতে পারবেন।",
  craftKicker: "কেন SkayMax",
  craftTitle: "ছোট ডিটেইলেই বড় পার্থক্য",
  craftSubtitle:
    "প্রতিটি পাঞ্জাবির কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট কাপড়। রং বাছাই করা হয় রোজকার পরার কথা ভেবে, সাদা পায়জামার সাথে যেকোনো দিন মানিয়ে যায়।",
  craftPoints: [
    {
      num: "০১",
      title: "নরম কটন ফেব্রিক",
      body: "গরমে আরাম, বারবার ধোয়ার পরেও রঙ ও শেপ ঠিক থাকে।",
    },
    {
      num: "০২",
      title: "নিখুঁত ফিটিং ও সাইজ গ্যারান্টি",
      body: "M থেকে XXL পর্যন্ত সাইজ। না লাগলে ৩ দিনের মধ্যে বদল করুন।",
    },
    {
      num: "০৩",
      title: "দ্রুত সারা দেশে ক্যাশ অন ডেলিভারি",
      body: "ঢাকায় ১–২ দিন, সারা দেশে ৩–৪ দিন।",
    },
  ],
  orderSteps: [
    {
      num: "০১",
      title: "পছন্দ করুন",
      copy: "পাঞ্জাবি বা ইমিরাতি থোব থেকে পছন্দের রঙ ও ডিজাইন বেছে নিন।",
    },
    {
      num: "০২",
      title: "সাইজ ও ঠিকানা দিন",
      copy: "M থেকে XXL সাইজ নির্বাচন করে মাত্র ১ মিনিটে অর্ডার ফর্ম পূরণ করুন।",
    },
    {
      num: "০৩",
      title: "দ্রুত কুরিয়ার ডিসপ্যাচ",
      copy: "ঢাকায় ১–২ দিন, সারা দেশে ৩–৪ দিন-এ পৌঁছে যাবে।",
    },
    {
      num: "০৪",
      title: "হাতে পেয়ে পেমেন্ট",
      copy: "পণ্য দেখে ক্যাশ অন ডেলিভারিতে পেমেন্ট করুন। প্রয়োজনে ৩ দিনে সাইজ বদল।",
    },
  ],
  faqItems: [
    {
      q: "ডেলিভারি পেতে কত দিন সময় লাগে?",
      a: "ঢাকার ভেতরে ১–২ দিন এবং ঢাকার বাইরে সারা বাংলাদেশে ৩–৪ দিন-এ ডেলিভারি পৌঁছে যায়।",
    },
    {
      q: "সাইজ না মিললে কি পরিবর্তন করা যাবে?",
      a: "হ্যাঁ। পণ্য হাতে পাওয়ার ৩ দিনের মধ্যে অব্যবহৃত ও পরিষ্কার অবস্থায় সহজেই সাইজ বদলে নিতে পারবেন।",
    },
    {
      q: "আগে কি কোনো টাকা দিতে হবে?",
      a: "না, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি (COD) সুবিধা রয়েছে — পণ্য হাতে পেয়ে মূল্য পরিশোধ করবেন।",
    },
    {
      q: "অর্ডার ট্র্যাক করব কীভাবে?",
      a: "অর্ডার কনফার্ম করার পর পাওয়া অর্ডার নম্বর এবং মোবাইল নম্বর দিয়ে যেকোনো সময় Track Order পেজ থেকে লাইভ অবস্থা দেখা যায়।",
    },
  ],
  contactBandKicker: "Direct Concierge",
  contactBandTitle: "সরাসরি কথা বলুন বা অর্ডার করুন",
  contactBandSubtitle: "সাইজ বা কাপড় নিয়ে কোনো প্রশ্ন থাকলে সরাসরি WhatsApp বা কল করুন।",
  aboutPageTitle: "আমাদের সম্পর্কে",
  aboutKicker: "Our Craft & Identity",
  aboutHeroHeadlineLead: "প্রতিদিনের স্টাইলে",
  aboutHeroHeadlineAccent: "আভিজাত্য ও আরামের",
  aboutHeroHeadlineTail: "সমন্বয়",
  aboutHeroBody:
    "হবিগঞ্জ সদর, হবিগঞ্জ, সিলেট বিভাগ থেকে শুরু করে আজ সারা বাংলাদেশের ক্রেতাদের কাছে পৌঁছে যাচ্ছে SkayMax-এর সিগনেচার পাঞ্জাবি ও ইমিরাতি থোব।",
  aboutStoryKicker: "Tailoring Philosophy",
  aboutStoryTitle: "পোশাকের আসল সৌন্দর্য ছোট ডিটেইলে",
  aboutStoryParagraph1:
    "প্রতিটি পাঞ্জাবির কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট কাপড় ব্যবহার করা হয়। রং বাছাই করা হয় প্রতিদিনের স্বাচ্ছন্দ্যের কথা ভেবে — যাতে অফিস, জুম্মা কিংবা পারিবারিক আড্ডায় সাদা পায়জামার সাথে অনায়াসে মানিয়ে যায়।",
  aboutStoryParagraph2:
    "পাশাপাশি আরব আভিজাত্যের ছোঁয়ায় প্রিমিয়াম Emirati Thobe সংগ্রহ করা হয়েছে ঈদ, জুম্মা এবং বিশেষ অনুষ্ঠানের জন্য — যেখানে আরামদায়ক কাটিং ও পরিপাটি লুক একসাথে মেলে।",
  aboutPillarsKicker: "SkayMax Standards",
  aboutPillarsTitle: "কেন ক্রেতারা SkayMax বেছে নেন",
  brandPillars: [
    {
      num: "০১",
      title: "কলার ও কাফ কনট্রাস্ট",
      body: "প্রতিটি পাঞ্জাবির কলার ও হাতার কাফে আলাদা টেক্সচারের কনট্রাস্ট ফিনিশ দেওয়া হয়, যা সাদা পায়জামার সাথে সহজেই মানিয়ে যায়।",
    },
    {
      num: "০২",
      title: "ব্রিদেবল কটন ফেব্রিক",
      body: "বাংলাদেশের গরম ও আর্দ্র আবহাওয়ার কথা ভেবে বাছাই করা নরম কটন ব্লেন্ড, যা বারবার ধোয়ার পরেও রঙ ও শেপ ঠিক রাখে।",
    },
    {
      num: "০৩",
      title: "নিখুঁত M–XXL ফিটিং",
      body: "প্রতিটি সাইজ ৩৮\" থেকে ৪৪\" পর্যন্ত নির্দিষ্ট মাপে তৈরি এবং ডেলিভারির ৩ দিনের মধ্যে সহজ সাইজ পরিবর্তনের সুযোগ।",
    },
    {
      num: "০৪",
      title: "১০০% ক্যাশ অন ডেলিভারি",
      body: "অগ্রিম কোনো টাকা ছাড়াই সারা দেশে ডেলিভারি — ঢাকায় ১–২ দিন ও দেশের অন্যান্য জেলায় ৩–৪ দিনে পণ্য হাতে পাবেন।",
    },
  ],
  footerDescription:
    "Premium Panjabi and Emirati Thobe crafted with breathable cotton blends, clean tailoring, and nationwide Cash on Delivery across Bangladesh.",
};
