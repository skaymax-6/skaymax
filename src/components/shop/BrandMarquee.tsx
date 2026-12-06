"use client";

import { useEffect, useRef } from "react";

interface BrandMarqueeProps {
  items: string[];
}

export function BrandMarquee({ items }: BrandMarqueeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (!wrap || !track) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ctxRevert: (() => void) | undefined;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([gsapMod, stMod]) => {
        if (!wrapRef.current || !trackRef.current) return;
        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const ctx = gsap.context(() => {
          const tween = gsap.to(track, {
            xPercent: -50,
            duration: 28,
            repeat: -1,
            ease: "none",
          });

          // React gently to scroll velocity for kinetic responsiveness
          ScrollTrigger.create({
            trigger: document.body,
            start: "top top",
            end: "bottom bottom",
            onUpdate: (self) => {
              const velocityBoost = Math.min(2.8, Math.abs(self.getVelocity()) / 420);
              const direction = self.direction === -1 ? -1 : 1;
              gsap.to(tween, {
                timeScale: direction * (1 + velocityBoost),
                duration: 0.35,
                overwrite: "auto",
                onComplete: () => {
                  gsap.to(tween, { timeScale: 1, duration: 0.8, ease: "power2.out" });
                },
              });
            },
          });

          const onEnter = () => gsap.to(tween, { timeScale: 0.2, duration: 0.35 });
          const onLeave = () => gsap.to(tween, { timeScale: 1, duration: 0.5 });
          wrap.addEventListener("mouseenter", onEnter);
          wrap.addEventListener("mouseleave", onLeave);

          ctx.add(() => {
            wrap.removeEventListener("mouseenter", onEnter);
            wrap.removeEventListener("mouseleave", onLeave);
          });
        }, wrap);

        ctxRevert = () => ctx.revert();
      }
    );

    return () => ctxRevert?.();
  }, [items]);

  if (items.length === 0) return null;
  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="overflow-hidden border-y border-white/10 bg-[#171311] py-3.5 text-[#ece3d9] select-none"
    >
      <div ref={trackRef} className="flex w-max items-center gap-10 whitespace-nowrap will-change-transform">
        {repeated.map((text, idx) => {
          const isOutline = idx % 2 === 1;
          return (
            <span
              key={idx}
              className="inline-flex items-center gap-5 font-[family-name:var(--font-head)] text-xs font-semibold tracking-[0.16em] uppercase"
            >
              <span className="h-1.5 w-1.5 rotate-45 bg-[var(--orange)]" />
              <span
                className={
                  isOutline
                    ? "font-[family-name:var(--font-editorial)] text-sm font-semibold tracking-[0.18em] text-[#ffd8b0] italic"
                    : ""
                }
              >
                {text}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
