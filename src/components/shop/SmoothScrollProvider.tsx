"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

interface SmoothScrollProviderProps {
  children: ReactNode;
}

/**
 * Integrates Lenis inertia scrolling with GSAP ScrollTrigger across all shop pages.
 * Respects `prefers-reduced-motion: reduce` by leaving native scrolling active.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let destroyed = false;
    let cleanup: (() => void) | undefined;

    void Promise.all([
      import("lenis"),
      import("gsap"),
      import("gsap/ScrollTrigger"),
    ]).then(([lenisMod, gsapMod, stMod]) => {
      if (destroyed) return;
      const Lenis = lenisMod.default;
      const gsap = gsapMod.default;
      const { ScrollTrigger } = stMod;

      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.4,
      });

      lenis.on("scroll", ScrollTrigger.update);

      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };

      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      cleanup = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });

    return () => {
      destroyed = true;
      cleanup?.();
    };
  }, []);

  return <>{children}</>;
}
