import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { AnimatedReveal } from "@/components/shop/AnimatedGrid";
import { CATALOG_PRICES_BDT, STORE_INFO } from "@/lib/config/business";
import { formatBdtBn, toBnDigits } from "@/lib/money";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে",
  description:
    "SkayMax — প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব। হবিগঞ্জ, সিলেট থেকে সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
};

const BRAND_PILLARS = [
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
] as const;

export default function AboutPage() {
  return (
    <main>
      {/* Editorial Dark Hero */}
      <section className="bg-[#161412] py-16 text-white md:py-24">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <AnimatedReveal className="max-w-[740px]">
            <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.22em] text-[var(--orange)] uppercase">
              Our Craft &amp; Identity · {STORE_INFO.brandName}
            </p>
            <h1 className="mt-2 font-[family-name:var(--font-head)] text-[clamp(30px,4.5vw,52px)] leading-[1.15] font-bold">
              প্রতিদিনের স্টাইলে{" "}
              <span className="text-[#ffd8b0]">আভিজাত্য ও আরামের</span> সমন্বয়
            </h1>
            <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-[#cfc8c3] md:text-lg">
              {STORE_INFO.addressBn} থেকে শুরু করে আজ সারা বাংলাদেশের ক্রেতাদের কাছে পৌঁছে
              যাচ্ছে SkayMax-এর সিগনেচার পাঞ্জাবি ও ইমিরাতি থোব।
            </p>
            <p className="mt-5 inline-flex items-center gap-2 border border-white/15 px-4 py-2 text-xs font-semibold text-[#e6dfd7]">
              <MapPin className="h-3.5 w-3.5 text-[var(--orange)]" />
              {STORE_INFO.addressBn}
            </p>
          </AnimatedReveal>

          {/* Architectural Specs Strip */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/15 pt-8 sm:grid-cols-4">
            <div>
              <p className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--orange)] md:text-3xl">
                {formatBdtBn(CATALOG_PRICES_BDT.panjabi)}
              </p>
              <p className="mt-1 text-xs text-[#b8b0a7]">সিগনেচার কলার পাঞ্জাবি</p>
            </div>
            <div>
              <p className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-[var(--orange)] md:text-3xl">
                {formatBdtBn(CATALOG_PRICES_BDT.emiratiThobe)}
              </p>
              <p className="mt-1 text-xs text-[#b8b0a7]">প্রিমিয়াম ইমিরাতি থোব</p>
            </div>
            <div>
              <p className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-white md:text-3xl">
                M – XXL
              </p>
              <p className="mt-1 text-xs text-[#b8b0a7]">পরিমাপ-ভিত্তিক সাইজ রেঞ্জ</p>
            </div>
            <div>
              <p className="font-[family-name:var(--font-head)] text-2xl font-extrabold text-white md:text-3xl">
                {toBnDigits(STORE_INFO.sizeExchangeDays)} দিন
              </p>
              <p className="mt-1 text-xs text-[#b8b0a7]">সহজ সাইজ এক্সচেঞ্জ সুবিধা</p>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Craft Visual Story */}
      <section className="mx-auto mt-20 max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,480px)_1fr] md:gap-16">
          <div className="grid aspect-[1/1.05] grid-cols-[1.25fr_1fr] grid-rows-2 gap-3">
            <div className="row-span-2 overflow-hidden bg-[#efe8de]">
              <Image
                src="/images/why/collar-contrast.webp"
                alt="কলারের কনট্রাস্ট টেক্সচার"
                width={313}
                height={233}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.04]"
              />
            </div>
            <div className="overflow-hidden bg-[#efe8de]">
              <Image
                src="/images/why/cuff-detail.webp"
                alt="কাফের ডিটেইল"
                width={235}
                height={233}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.04]"
              />
            </div>
            <div className="overflow-hidden bg-[#efe8de]">
              <Image
                src="/images/why/fabric-texture.webp"
                alt="কাপড়ের টেক্সচার"
                width={235}
                height={221}
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.04]"
              />
            </div>
          </div>

          <div>
            <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.2em] text-[#b85a00] uppercase">
              Tailoring Philosophy
            </p>
            <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,36px)] leading-tight font-bold text-[var(--peach-ink)]">
              পোশাকের আসল সৌন্দর্য ছোট ডিটেইলে
            </h2>
            <div className="mt-4 space-y-4 text-base leading-[1.85] text-[var(--peach-muted)]">
              <p>
                প্রতিটি পাঞ্জাবির কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট কাপড় ব্যবহার করা হয়।
                রং বাছাই করা হয় প্রতিদিনের স্বাচ্ছন্দ্যের কথা ভেবে — যাতে অফিস, জুম্মা কিংবা
                পারিবারিক আড্ডায় সাদা পায়জামার সাথে অনায়াসে মানিয়ে যায়।
              </p>
              <p>
                পাশাপাশি আরব আভিজাত্যের ছোঁয়ায়{" "}
                <strong className="text-[var(--peach-ink)]">প্রিমিয়াম Emirati Thobe</strong>{" "}
                সংগ্রহ করা হয়েছে ঈদ, জুম্মা এবং বিশেষ অনুষ্ঠানের জন্য — যেখানে আরামদায়ক
                কাটিং ও পরিপাটি লুক একসাথে মেলে।
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 border-b-4 border-[var(--orange)] bg-[#161412] px-7 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)]"
              >
                কালেকশন দেখুন <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center border border-[var(--peach-line)] px-6 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-[var(--peach-ink)] transition-colors hover:border-[var(--orange)]"
              >
                যোগাযোগ করুন
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Brand Pillars */}
      <section className="mx-auto mt-20 max-w-[1280px] border-t border-[var(--peach-line)] px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.2em] text-[#b85a00] uppercase">
            SkayMax Standards
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(22px,3vw,32px)] font-bold text-[var(--peach-ink)]">
            কেন ক্রেতারা SkayMax বেছে নেন
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {BRAND_PILLARS.map((item) => (
            <div
              key={item.num}
              className="border-t-2 border-[var(--peach-line)] pt-5 transition-colors hover:border-[var(--orange)]"
            >
              <span className="font-[family-name:var(--font-head)] text-2xl font-bold text-[var(--orange)]">
                {item.num}
              </span>
              <h3 className="mt-2 font-[family-name:var(--font-head)] text-lg font-bold text-[var(--peach-ink)]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--peach-muted)]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
