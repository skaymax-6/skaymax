"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, MotionConfig } from "motion/react";
import { MapPin, PhoneCall } from "lucide-react";
import { STORE_INFO } from "@/lib/config/business";
import { toBnDigits } from "@/lib/money";

const LazyFabricStoryScene = dynamic(
  () => import("./FabricStoryScene").then((m) => m.FabricStoryScene),
  { ssr: false }
);

const REVEAL_PROPS = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const },
};

const ORDER_STEPS = [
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
    copy: `ঢাকায় ${STORE_INFO.deliveryEtaDhakaBn}, সারা দেশে ${STORE_INFO.deliveryEtaOutsideBn}-এ পৌঁছে যাবে।`,
  },
  {
    num: "০৪",
    title: "হাতে পেয়ে পেমেন্ট",
    copy: `পণ্য দেখে ক্যাশ অন ডেলিভারিতে পেমেন্ট করুন। প্রয়োজনে ${toBnDigits(STORE_INFO.sizeExchangeDays)} দিনে সাইজ বদল।`,
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "ডেলিভারি পেতে কত দিন সময় লাগে?",
    a: `ঢাকার ভেতরে ${STORE_INFO.deliveryEtaDhakaBn} এবং ঢাকার বাইরে সারা বাংলাদেশে ${STORE_INFO.deliveryEtaOutsideBn}-এ ডেলিভারি পৌঁছে যায়।`,
  },
  {
    q: "সাইজ না মিললে কি পরিবর্তন করা যাবে?",
    a: `হ্যাঁ। পণ্য হাতে পাওয়ার ${toBnDigits(STORE_INFO.sizeExchangeDays)} দিনের মধ্যে অব্যবহৃত ও পরিষ্কার অবস্থায় সহজেই সাইজ বদলে নিতে পারবেন।`,
  },
  {
    q: "আগে কি কোনো টাকা দিতে হবে?",
    a: "না, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি (COD) সুবিধা রয়েছে — পণ্য হাতে পেয়ে মূল্য পরিশোধ করবেন।",
  },
  {
    q: "অর্ডার ট্র্যাক করব কীভাবে?",
    a: "অর্ডার কনফার্ম করার পর পাওয়া অর্ডার নম্বর এবং মোবাইল নম্বর দিয়ে যেকোনো সময় Track Order পেজ থেকে লাইভ অবস্থা দেখা যায়।",
  },
] as const;

export function HomeEditorialSections() {
  return (
    <MotionConfig reducedMotion="user">
      {/* Craftsmanship Editorial Split */}
      <motion.section
        id="about"
        {...REVEAL_PROPS}
        className="mx-auto mt-20 grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 sm:px-6 md:grid-cols-[minmax(0,460px)_1fr] md:gap-16 lg:px-8"
      >
        <div className="mx-auto grid aspect-[1/1.05] w-full max-w-[460px] grid-cols-[1.25fr_1fr] grid-rows-2 gap-3">
          <div className="row-span-2 overflow-hidden bg-[#ece5dc]">
            <Image
              src="/images/why/collar-contrast.webp"
              alt="কলারের কনট্রাস্ট টেক্সচার"
              width={313}
              height={233}
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04]"
            />
          </div>
          <div className="overflow-hidden bg-[#ece5dc]">
            <Image
              src="/images/why/cuff-detail.webp"
              alt="কাফের ডিটেইল"
              width={235}
              height={233}
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04]"
            />
          </div>
          <div className="overflow-hidden bg-[#ece5dc]">
            <Image
              src="/images/why/fabric-texture.webp"
              alt="কাপড়ের টেক্সচার"
              width={235}
              height={221}
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04]"
            />
          </div>
        </div>

        <div>
          <p className="font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
            কেন SkayMax
          </p>
          <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,36px)] leading-[1.28] font-bold text-[var(--peach-ink)]">
            ছোট ডিটেইলেই বড় পার্থক্য
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--peach-muted)] md:text-lg">
            প্রতিটি পাঞ্জাবির কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট কাপড়। রং বাছাই করা হয়
            রোজকার পরার কথা ভেবে, সাদা পায়জামার সাথে যেকোনো দিন মানিয়ে যায়।
          </p>

          <dl className="mt-7 divide-y divide-[var(--peach-line)] border-t border-[var(--peach-line)]">
            <div className="grid grid-cols-[52px_1fr] gap-3 py-4">
              <dt className="font-[family-name:var(--font-head)] text-sm font-bold text-[#b85a00]">
                ০১
              </dt>
              <dd>
                <strong className="block font-[family-name:var(--font-head)] text-base text-[var(--peach-ink)]">
                  নরম কটন ফেব্রিক
                </strong>
                <span className="text-sm text-[var(--peach-muted)]">
                  গরমে আরাম, বারবার ধোয়ার পরেও রঙ ও শেপ ঠিক থাকে।
                </span>
              </dd>
            </div>
            <div className="grid grid-cols-[52px_1fr] gap-3 py-4">
              <dt className="font-[family-name:var(--font-head)] text-sm font-bold text-[#b85a00]">
                ০২
              </dt>
              <dd>
                <strong className="block font-[family-name:var(--font-head)] text-base text-[var(--peach-ink)]">
                  নিখুঁত ফিটিং ও সাইজ গ্যারান্টি
                </strong>
                <span className="text-sm text-[var(--peach-muted)]">
                  M থেকে XXL পর্যন্ত সাইজ। না লাগলে {toBnDigits(STORE_INFO.sizeExchangeDays)} দিনের মধ্যে বদল করুন।
                </span>
              </dd>
            </div>
            <div className="grid grid-cols-[52px_1fr] gap-3 py-4">
              <dt className="font-[family-name:var(--font-head)] text-sm font-bold text-[#b85a00]">
                ০৩
              </dt>
              <dd>
                <strong className="block font-[family-name:var(--font-head)] text-base text-[var(--peach-ink)]">
                  দ্রুত সারা দেশে ক্যাশ অন ডেলিভারি
                </strong>
                <span className="text-sm text-[var(--peach-muted)]">
                  ঢাকায় {STORE_INFO.deliveryEtaDhakaBn}, সারা দেশে {STORE_INFO.deliveryEtaOutsideBn}।
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </motion.section>

      <LazyFabricStoryScene />

      {/* Numbered 4-Step Ordering Strip (Clean editorial, zero emoji boxes) */}
      <motion.section
        id="how"
        aria-label="অর্ডার প্রক্রিয়া"
        {...REVEAL_PROPS}
        className="mx-auto mt-20 max-w-[1280px] border-t border-[var(--peach-line)] px-4 pt-14 sm:px-6 lg:px-8"
      >
        <div className="mb-10 text-left md:flex md:items-end md:justify-between">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
              Simple Process
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] font-bold text-[var(--peach-ink)]">
              ১ মিনিটে সহজ অর্ডার প্রক্রিয়া
            </h2>
          </div>
          <p className="mt-2 text-sm text-[var(--peach-muted)] md:mt-0">
            কোনো অ্যাকাউন্ট বা পাসওয়ার্ডের ঝামেলা নেই
          </p>
        </div>

        <ol className="grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {ORDER_STEPS.map((step, idx) => (
            <motion.li
              key={step.num}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.06, ease: "easeOut" }}
              className="border-t-2 border-[var(--peach-line)] pt-5 transition-colors hover:border-[var(--orange)]"
            >
              <span className="font-[family-name:var(--font-head)] text-2xl font-bold text-[var(--orange)]">
                {step.num}
              </span>
              <h3 className="mt-2 font-[family-name:var(--font-head)] text-lg font-bold text-[var(--peach-ink)]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--peach-muted)]">
                {step.copy}
              </p>
            </motion.li>
          ))}
        </ol>
      </motion.section>

      {/* Interactive Bengali FAQ Accordion */}
      <motion.section
        aria-label="সচরাচর জিজ্ঞাসা"
        {...REVEAL_PROPS}
        className="mx-auto mt-20 max-w-[900px] px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-8 text-center">
          <p className="font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
            Questions &amp; Answers
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(22px,3vw,32px)] font-bold text-[var(--peach-ink)]">
            সচরাচর জিজ্ঞাসা
          </h2>
        </div>

        <div className="divide-y divide-[var(--peach-line)] border-y border-[var(--peach-line)]">
          {FAQ_ITEMS.map((item) => (
            <details key={item.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-[family-name:var(--font-head)] text-base font-semibold text-[var(--peach-ink)] transition-colors hover:text-[var(--orange)]">
                <span>{item.q}</span>
                <span className="text-xl leading-none font-bold text-[var(--orange)] transition-transform duration-200 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-[var(--peach-muted)]">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </motion.section>

      {/* Signature Obsidian Contact Band */}
      <div className="mx-auto mt-20 max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.section
          id="contact"
          {...REVEAL_PROPS}
          className="relative overflow-hidden border-l-[8px] border-[var(--orange)] bg-[#171311] text-white shadow-[0_24px_48px_-24px_rgba(0,0,0,0.55)]"
        >
          <Image
            src="/images/logo/skaymax-dark.webp"
            alt=""
            aria-hidden="true"
            width={300}
            height={90}
            className="pointer-events-none absolute -right-4 -bottom-6 h-[150px] w-auto opacity-[0.06]"
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-6 px-6 py-10 md:px-14">
            <div className="max-w-[540px]">
              <p className="mb-1 font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.2em] text-[var(--orange)] uppercase">
                Direct Concierge
              </p>
              <h2 className="font-[family-name:var(--font-head)] text-[clamp(22px,3vw,32px)] font-bold text-white">
                সরাসরি কথা বলুন বা অর্ডার করুন
              </h2>
              <p className="mt-1.5 text-base text-[#d2c9c0]">
                সাইজ বা কাপড় নিয়ে কোনো প্রশ্ন থাকলে সরাসরি WhatsApp বা কল করুন।
              </p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-[#e7dfd7]">
                <MapPin className="h-4 w-4 text-[var(--orange)]" />
                {STORE_INFO.addressBn}
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row">
              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-[#25d366] px-6 py-3.5 font-[family-name:var(--font-head)] text-[15px] font-bold text-[#08240f] transition-transform hover:-translate-y-0.5"
              >
                WhatsApp-এ মেসেজ করুন
              </a>
              <a
                href={`tel:+${STORE_INFO.whatsappNumber}`}
                className="flex items-center justify-center gap-2 border border-white/30 bg-white px-6 py-3.5 font-[family-name:var(--font-head)] text-[15px] font-bold text-[#171311] transition-colors hover:border-[var(--orange)] hover:bg-[var(--orange)]"
              >
                <PhoneCall className="h-4 w-4" />
                কল: {STORE_INFO.phoneDisplay}
              </a>
            </div>
          </div>
        </motion.section>
      </div>
    </MotionConfig>
  );
}
