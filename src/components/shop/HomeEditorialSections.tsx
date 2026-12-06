"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { MapPin, PhoneCall, Plus } from "lucide-react";
import type { StorefrontCmsConfig } from "@/features/cms/schema";
import { MagneticField, MaskReveal, StitchDivider } from "./AtelierMotion";

const LazyFabricStoryScene = dynamic(
  () => import("./FabricStoryScene").then((m) => m.FabricStoryScene),
  { ssr: false }
);

const REVEAL_PROPS = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.14 },
  transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] as const },
};

interface HomeEditorialSectionsProps {
  cms: StorefrontCmsConfig;
}

export function HomeEditorialSections({ cms }: HomeEditorialSectionsProps) {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  return (
    <MotionConfig reducedMotion="user">
      <StitchDivider label="Craftsmanship" />

      {/* Craftsmanship Editorial Split */}
      <motion.section
        id="about"
        {...REVEAL_PROPS}
        className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 sm:px-6 md:grid-cols-[minmax(0,460px)_1fr] md:gap-16 lg:px-8"
      >
        <div className="mx-auto grid aspect-[1/1.05] w-full max-w-[460px] grid-cols-[1.25fr_1fr] grid-rows-2 gap-3.5">
          <MaskReveal className="row-span-2">
            <div className="skx-sheen group relative h-full overflow-hidden border border-[var(--peach-line)] bg-[#ece5dc]">
              <Image
                src="/images/why/collar-contrast.webp"
                alt="কলারের কনট্রাস্ট টেক্সচার"
                width={313}
                height={233}
                className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
              />
            </div>
          </MaskReveal>
          <MaskReveal delay={0.08}>
            <div className="skx-sheen group relative h-full overflow-hidden border border-[var(--peach-line)] bg-[#ece5dc]">
              <Image
                src="/images/why/cuff-detail.webp"
                alt="কাফের ডিটেইল"
                width={235}
                height={233}
                className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
              />
            </div>
          </MaskReveal>
          <MaskReveal delay={0.14}>
            <div className="skx-sheen group relative h-full overflow-hidden border border-[var(--peach-line)] bg-[#ece5dc]">
              <Image
                src="/images/why/fabric-texture.webp"
                alt="কাপড়ের টেক্সচার"
                width={235}
                height={221}
                className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
              />
            </div>
          </MaskReveal>
        </div>

        <div>
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#9e4c00] uppercase">
            {cms.craftKicker}
          </p>
          <h2 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,36px)] leading-[1.28] font-bold text-[var(--peach-ink)]">
            {cms.craftTitle}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--peach-muted)] md:text-lg">
            {cms.craftSubtitle}
          </p>

          <dl className="mt-7 divide-y divide-[var(--peach-line)] border-t border-[var(--peach-line)]">
            {cms.craftPoints.map((pt, idx) => (
              <motion.div
                key={`${pt.num}-${pt.title}`}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.44, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="group grid grid-cols-[56px_1fr] gap-3 py-4 transition-colors hover:bg-[var(--peach-surface)]/70"
              >
                <dt className="font-[family-name:var(--font-editorial)] text-lg font-bold text-[#9e4c00] italic transition-transform duration-200 group-hover:translate-x-1">
                  {pt.num}
                </dt>
                <dd>
                  <strong className="block font-[family-name:var(--font-head)] text-base text-[var(--peach-ink)]">
                    {pt.title}
                  </strong>
                  <span className="text-sm text-[var(--peach-muted)]">{pt.body}</span>
                </dd>
              </motion.div>
            ))}
          </dl>
        </div>
      </motion.section>

      <LazyFabricStoryScene />

      {/* Numbered 4-Step Ordering Strip */}
      <motion.section
        id="how"
        aria-label="অর্ডার প্রক্রিয়া"
        {...REVEAL_PROPS}
        className="mx-auto mt-20 max-w-[1280px] border-t border-[var(--peach-line)] px-4 pt-14 sm:px-6 lg:px-8"
      >
        <div className="mb-10 text-left md:flex md:items-end md:justify-between">
          <div>
            <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#9e4c00] uppercase">
              Simple Process
            </p>
            <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] font-bold text-[var(--peach-ink)]">
              ১ মিনিটে সহজ অর্ডার প্রক্রিয়া
            </h2>
          </div>
          <p className="mt-2 font-[family-name:var(--font-editorial)] text-sm text-[var(--peach-muted)] italic md:mt-0 md:text-base">
            কোনো অ্যাকাউন্ট বা পাসওয়ার্ডের ঝামেলা নেই
          </p>
        </div>

        <ol className="grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {cms.orderSteps.map((step, idx) => (
            <motion.li
              key={`${step.num}-${step.title}`}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="group border-t-2 border-[var(--peach-line)] pt-5 transition-colors hover:border-[var(--orange)]"
            >
              <span className="inline-block font-[family-name:var(--font-editorial)] text-3xl font-bold text-[var(--orange)] italic transition-transform duration-300 group-hover:translate-x-1">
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

      <StitchDivider label="Atelier FAQ" />

      {/* Interactive Spring-Animated Bengali FAQ Accordion (100% from DB CMS) */}
      <motion.section
        aria-label="সচরাচর জিজ্ঞাসা"
        {...REVEAL_PROPS}
        className="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-8 text-center">
          <p className="font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[#9e4c00] uppercase">
            Questions &amp; Answers
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(22px,3vw,32px)] font-bold text-[var(--peach-ink)]">
            সচরাচর জিজ্ঞাসা
          </h2>
        </div>

        <div className="divide-y divide-[var(--peach-line)] border-y border-[var(--peach-line)]">
          {cms.faqItems.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div key={item.q} className="py-1">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left font-[family-name:var(--font-head)] text-base font-semibold text-[var(--peach-ink)] transition-colors hover:text-[var(--orange)]"
                >
                  <span>{item.q}</span>
                  <motion.span
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    className="grid h-7 w-7 shrink-0 place-items-center border border-[var(--peach-line)] text-[var(--orange)]"
                    aria-hidden="true"
                  >
                    <Plus className="h-4 w-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-4 text-sm leading-relaxed text-[var(--peach-muted)]">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </motion.section>

      {/* Signature Obsidian Contact Band */}
      <div className="mx-auto mt-20 max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.section
          id="contact"
          {...REVEAL_PROPS}
          className="relative overflow-hidden border-l-[6px] border-[var(--orange)] bg-[#171311] text-white shadow-[0_28px_52px_-24px_rgba(0,0,0,0.6)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-12 h-64 w-64 rounded-full bg-[var(--orange)]/10 blur-3xl"
          />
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
              <p className="mb-1 font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[var(--orange)] uppercase">
                {cms.contactBandKicker}
              </p>
              <h2 className="font-[family-name:var(--font-head)] text-[clamp(22px,3vw,32px)] font-bold text-white">
                {cms.contactBandTitle}
              </h2>
              <p className="mt-1.5 text-base text-[#d2c9c0]">{cms.contactBandSubtitle}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-[#e7dfd7]">
                <MapPin className="h-4 w-4 text-[var(--orange)]" />
                {cms.addressBn}
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row">
              <MagneticField strength={8}>
                <a
                  href={`https://wa.me/${cms.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-[#25d366] px-6 py-3.5 font-[family-name:var(--font-head)] text-[15px] font-bold text-[#08240f] transition-transform hover:-translate-y-0.5"
                >
                  WhatsApp-এ মেসেজ করুন
                </a>
              </MagneticField>
              <MagneticField strength={8}>
                <a
                  href={`tel:+${cms.whatsappNumber}`}
                  className="flex items-center justify-center gap-2 border border-white/30 bg-white px-6 py-3.5 font-[family-name:var(--font-head)] text-[15px] font-bold text-[#171311] transition-colors hover:border-[var(--orange)] hover:bg-[var(--orange)]"
                >
                  <PhoneCall className="h-4 w-4" />
                  কল: {cms.phoneDisplay}
                </a>
              </MagneticField>
            </div>
          </div>
        </motion.section>
      </div>
    </MotionConfig>
  );
}
