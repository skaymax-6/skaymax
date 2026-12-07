"use client";

import Image from "next/image";
import { motion } from "motion/react";

const STORY_FRAMES = [
  {
    step: "০১ · কলার ক্রাফ্ট",
    title: "কলারের নিখুঁত কনট্রাস্ট টেক্সচার",
    copy: "প্রতিটি পাঞ্জাবির কলারে আলাদা টেক্সচারের কনট্রাস্ট ফিনিশ, যা ফরমাল ও ক্যাজুয়াল দুই লুকেই মানানসই।",
    img: "/images/why/collar-contrast.webp",
    alt: "কলারের কনট্রাস্ট টেক্সচার",
  },
  {
    step: "০২ · কাফ ডিটেইল",
    title: "কাফে সূক্ষ্ম সেলাই ও ব্যালেন্স",
    copy: "হাতের কাফে প্রিমিয়াম কনট্রাস্ট লাইন ও আরামদায়ক কাটিং, সারাদিন পরার উপযোগী।",
    img: "/images/why/cuff-detail.webp",
    alt: "কাফের ডিটেইল",
  },
  {
    step: "০৩ · ব্রিদেবল কটন",
    title: "নরম কটন ফেব্রিক, বারবার ধোয়াতেও রঙ অটুট",
    copy: "বাংলাদেশের আবহাওয়ার জন্য বাছাই করা নরম কটন ব্লেন্ড — গরমে আরামদায়ক ও টেকসই।",
    img: "/images/why/fabric-texture.webp",
    alt: "কাপড়ের টেক্সচার",
  },
] as const;

export function FabricStoryScene() {
  return (
    <section
      aria-label="কাপড় ও ফিনিশিং স্টোরি"
      className="mx-auto mt-20 max-w-[1280px] border-t border-[var(--peach-line)] px-4 pt-14 sm:px-6 lg:px-8"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-[family-name:var(--font-head)] text-[12px] font-bold tracking-[0.2em] text-[#b85a00] uppercase">
            Fabric Close-Up
          </p>
          <h2 className="mt-1 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] font-bold text-[var(--peach-ink)]">
            প্রতিটি সুতায় প্রিমিয়াম ফিনিশিং
          </h2>
        </div>
        <p className="max-w-[38ch] text-sm text-[var(--peach-muted)]">
          কলার, কাফ এবং নরম কটন বুননের নিখুঁত সমন্বয়ে তৈরি প্রতিটি SkayMax পাঞ্জাবি।
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
        {STORY_FRAMES.map((frame, idx) => (
          <motion.article
            key={frame.step}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration: 0.42, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="skx-story-card group"
          >
            <div className="skx-sheen relative overflow-hidden rounded-lg border border-[var(--peach-line)] bg-[#ece5dc]">
              <Image
                src={frame.img}
                alt={frame.alt}
                width={360}
                height={270}
                sizes="(max-width: 768px) 92vw, 380px"
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
              />
            </div>
            <div className="pt-4">
              <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-wider text-[#b85a00]">
                {frame.step}
              </p>
              <h3 className="mt-1 font-[family-name:var(--font-head)] text-lg font-bold text-[var(--peach-ink)] transition-colors group-hover:text-[var(--orange)]">
                {frame.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--peach-muted)]">
                {frame.copy}
              </p>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
