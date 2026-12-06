"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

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
  const containerRef = useRef<HTMLElement>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || loadedRef.current) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    let ctxRevert: (() => void) | undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || loadedRef.current) return;
        loadedRef.current = true;
        observer.disconnect();

        void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
          ([gsapMod, stMod]) => {
            if (!containerRef.current) return;
            const gsap = gsapMod.default;
            const { ScrollTrigger } = stMod;
            gsap.registerPlugin(ScrollTrigger);

            const mm = gsap.matchMedia();
            mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
              const cards = gsap.utils.toArray<HTMLElement>(".skx-story-card", containerRef.current);
              const imgs = gsap.utils.toArray<HTMLElement>(".skx-story-img", containerRef.current);

              const tl = gsap.timeline({
                scrollTrigger: {
                  trigger: containerRef.current,
                  start: "top 14%",
                  end: "+=480",
                  pin: true,
                  scrub: 0.6,
                },
              });

              cards.forEach((card, i) => {
                if (i === 0) return;
                tl.fromTo(
                  card,
                  { opacity: 0.35, y: 20 },
                  { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" },
                  i * 0.4
                );
              });

              imgs.forEach((img, i) => {
                tl.fromTo(
                  img,
                  { scale: 1 },
                  { scale: 1.07, duration: 0.6, ease: "none" },
                  i * 0.3
                );
              });
            });

            ctxRevert = () => mm.revert();
          }
        );
      },
      { rootMargin: "200px 0px" }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      ctxRevert?.();
    };
  }, []);

  return (
    <section
      ref={containerRef}
      aria-label="কাপড় ও ফিনিশিং স্টোরি"
      className="mx-auto mt-20 max-w-[1280px] border-t border-[var(--peach-line)] px-[4vw] pt-14"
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
        {STORY_FRAMES.map((frame) => (
          <article key={frame.step} className="skx-story-card group">
            <div className="skx-sheen relative overflow-hidden border border-[var(--peach-line)] bg-[#ece5dc]">
              <Image
                src={frame.img}
                alt={frame.alt}
                width={360}
                height={270}
                className="skx-story-img aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="pt-4">
              <p className="font-[family-name:var(--font-editorial)] text-sm font-bold tracking-wider text-[#9e4c00] italic">
                {frame.step}
              </p>
              <h3 className="mt-1 font-[family-name:var(--font-head)] text-lg font-bold text-[var(--peach-ink)] transition-colors group-hover:text-[var(--orange)]">
                {frame.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--peach-muted)]">
                {frame.copy}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
