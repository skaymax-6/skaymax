"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, MotionConfig } from "motion/react";
import { Ruler, Truck, Waves } from "lucide-react";
import { STORE_INFO } from "@/lib/config/business";

const LazyFabricStoryScene = dynamic(
  () => import("./FabricStoryScene").then((m) => m.FabricStoryScene),
  { ssr: false }
);

const REVEAL_PROPS = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.45, ease: "easeOut" as const },
};

export function HomeEditorialSections() {
  return (
    <MotionConfig reducedMotion="user">
      {/* Why SkayMax */}
      <motion.section
        id="about"
        {...REVEAL_PROPS}
        className="mx-auto mt-20 grid max-w-[1100px] grid-cols-1 items-center gap-8 px-[5vw] md:grid-cols-[minmax(0,420px)_1fr] md:gap-16"
      >
        <div className="mx-auto grid aspect-[1/1.05] w-full max-w-[420px] grid-cols-[1.25fr_1fr] grid-rows-2 gap-3">
          <div className="row-span-2 overflow-hidden rounded-[14px]">
            <Image
              src="/images/why/collar-contrast.webp"
              alt="কলারের কনট্রাস্ট টেক্সচার"
              width={313}
              height={233}
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04]"
            />
          </div>
          <div className="overflow-hidden rounded-[14px]">
            <Image
              src="/images/why/cuff-detail.webp"
              alt="কাফের ডিটেইল"
              width={235}
              height={233}
              className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.04]"
            />
          </div>
          <div className="overflow-hidden rounded-[14px]">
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
          <p className="mb-2 font-[family-name:var(--font-head)] text-[13px] font-bold tracking-[0.08em] text-[#b85a00]">
            কেন SkayMax
          </p>
          <h2 className="mb-3.5 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] leading-[1.3] font-bold">
            ছোট ডিটেইলেই বড় পার্থক্য
          </h2>
          <p className="mb-6 text-lg text-[var(--peach-muted)]">
            প্রতিটি পাঞ্জাবির কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট কাপড়। রং বাছাই করা হয়
            রোজকার পরার কথা ভেবে, সাদা পায়জামার সাথে যেকোনো দিন মানিয়ে যায়।
          </p>
          <ul className="grid list-none gap-5 p-0">
            <li className="flex items-start gap-4">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-[#f28a1e]/15 text-[#b85a00]">
                <Waves className="h-6 w-6" />
              </span>
              <div>
                <strong className="mb-0.5 block font-[family-name:var(--font-head)] text-[17px]">
                  নরম কটন ফেব্রিক
                </strong>
                <span className="text-base text-[var(--peach-muted)]">
                  গরমে আরাম, বারবার ধোয়ার পরেও রঙ ও শেপ ঠিক থাকে।
                </span>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-[#f28a1e]/15 text-[#b85a00]">
                <Ruler className="h-6 w-6" />
              </span>
              <div>
                <strong className="mb-0.5 block font-[family-name:var(--font-head)] text-[17px]">
                  নিখুঁত ফিটিং
                </strong>
                <span className="text-base text-[var(--peach-muted)]">
                  M থেকে XXL পর্যন্ত সাইজ। না লাগলে ৩ দিনের মধ্যে বদল করুন।
                </span>
              </div>
            </li>
            <li className="flex items-start gap-4">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-[#f28a1e]/15 text-[#b85a00]">
                <Truck className="h-6 w-6" />
              </span>
              <div>
                <strong className="mb-0.5 block font-[family-name:var(--font-head)] text-[17px]">
                  দ্রুত ডেলিভারি
                </strong>
                <span className="text-base text-[var(--peach-muted)]">
                  ঢাকায় 1–2 দিন, সারা দেশে 3–4 দিন। ক্যাশ অন ডেলিভারি আছে।
                </span>
              </div>
            </li>
          </ul>
        </div>
      </motion.section>

      <LazyFabricStoryScene />

      {/* Trust Band */}
      <motion.section
        id="how"
        aria-label="আমাদের সুবিধা"
        {...REVEAL_PROPS}
        className="mx-auto mt-16 max-w-[1240px] px-[3vw]"
      >
        <div className="grid grid-cols-2 gap-2.5 rounded-[14px] border border-[#edcfb6] bg-[#f7e4d3] p-4.5 md:grid-cols-4">
          {[
            { icon: "✅", bg: "bg-[#d9f0e0]", title: "সেরা মানের পণ্য", sub: "যত্নসহকারে বাছাই করা" },
            { icon: "🚚", bg: "bg-[#dbe9f7]", title: "সারা বাংলাদেশে", sub: "দ্রুত ডেলিভারি" },
            { icon: "💵", bg: "bg-[#fbe2c8]", title: "ক্যাশ অন ডেলিভারি", sub: "পণ্য দেখে পেমেন্ট" },
            { icon: "🎧", bg: "bg-[#d6eee7]", title: "কাস্টমার সাপোর্ট", sub: "সবসময় পাশে আছি" },
          ].map((card, idx) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.36, delay: idx * 0.06, ease: "easeOut" }}
              whileHover={{ y: -5 }}
              className="skx-trust-card flex flex-col items-center rounded-[10px] border border-[#f1d9c4] bg-white px-3.5 py-5 text-center shadow-xs transition-shadow duration-200 hover:shadow-lg"
            >
              <span
                className={`skx-trust-icon mb-2 grid h-10 w-10 place-items-center rounded-full text-xl ${card.bg}`}
              >
                {card.icon}
              </span>
              <strong className="font-[family-name:var(--font-head)] text-base text-[#1c1714]">
                {card.title}
              </strong>
              <span className="text-sm text-[#5a4a3e]">{card.sub}</span>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Contact Band */}
      <motion.section
        id="contact"
        {...REVEAL_PROPS}
        className="relative mx-5 mt-16 max-w-[1100px] overflow-hidden rounded-[24px] border border-[#f3e2d2] bg-[radial-gradient(520px_300px_at_94%_0%,rgba(255,255,255,0.7),transparent_62%),#faf0e6] shadow-[0_22px_44px_-32px_rgba(160,90,40,0.28)] md:mx-auto"
      >
        <Image
          src="/images/logo/skaymax-light.webp"
          alt=""
          aria-hidden="true"
          width={300}
          height={90}
          className="pointer-events-none absolute -right-5 -bottom-7 h-[150px] w-auto opacity-[0.07]"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5 px-6 py-7 md:px-12">
          <div>
            <p className="mb-1 font-[family-name:var(--font-head)] text-[13px] font-bold tracking-[0.08em] text-[#b85a00]">
              যোগাযোগ
            </p>
            <h2 className="mb-1 font-[family-name:var(--font-head)] text-[clamp(20px,2.4vw,28px)] font-bold text-[#1c1714]">
              পছন্দ হয়েছে? এখনই অর্ডার করুন
            </h2>
            <p className="text-base text-[#5a4a3e]">
              সরাসরি মেসেজ বা কল করুন, আমরা দ্রুত উত্তর দেব।
            </p>
            <span className="mt-2.5 inline-block rounded-full bg-[#f6e6d8] px-3 py-1 text-sm text-[#4a3a2e]">
              📍 {STORE_INFO.addressBn}
            </span>
          </div>

          <div className="flex w-full flex-col gap-2.5 md:w-auto md:flex-row">
            <a
              href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2.5 rounded-[10px] bg-[#25d366] px-5.5 py-3.5 font-[family-name:var(--font-head)] text-[15px] font-bold text-[#08240f] shadow-[0_12px_26px_-12px_rgba(37,211,102,0.75)] transition-transform hover:-translate-y-0.5"
            >
              WhatsApp-এ মেসেজ করুন
            </a>
            <a
              href={`tel:+${STORE_INFO.whatsappNumber}`}
              className="flex items-center justify-center gap-2.5 rounded-[10px] border-2 border-[#1c1714] px-5.5 py-3.5 font-[family-name:var(--font-head)] text-[15px] font-bold text-[#1c1714] transition-colors hover:bg-[#1c1714] hover:text-white"
            >
              কল: {STORE_INFO.phoneDisplay}
            </a>
          </div>
        </div>
      </motion.section>
    </MotionConfig>
  );
}
