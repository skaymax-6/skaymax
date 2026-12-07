"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUp } from "lucide-react";

interface InteractiveTiltCardProps {
  children: ReactNode;
  className?: string;
  intensity?: number;
}

/**
 * Pure GPU-composited hover depth wrapper (zero per-card JS pointer/spring overhead).
 */
export function InteractiveTiltCard({
  children,
  className = "",
}: InteractiveTiltCardProps) {
  return (
    <div
      className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:-translate-y-1 ${className}`}
    >
      {children}
    </div>
  );
}

interface MagneticFieldProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Lightweight GPU scale-and-lift spring micro-interaction for primary actions.
 */
export function MagneticField({
  children,
  className = "inline-block",
}: MagneticFieldProps) {
  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.015 }}
      whileTap={{ scale: 0.975 }}
      transition={{ type: "spring", stiffness: 380, damping: 24 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MaskRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Fast GPU-composited opacity + transform reveal (avoids CPU clip-path rasterization lag).
 */
export function MaskReveal({ children, className = "", delay = 0 }: MaskRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StitchDividerProps {
  label?: string;
  className?: string;
}

/**
 * Crisp dashed tailoring divider with lightweight GPU reveal (no GSAP bundle overhead).
 */
export function StitchDivider({ label = "SKAYMAX CRAFT", className = "" }: StitchDividerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scaleX: 0.94 }}
      whileInView={{ opacity: 1, scaleX: 1 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      aria-hidden="true"
      className={`mx-auto my-12 flex max-w-[1280px] items-center gap-4 px-4 sm:px-6 lg:px-8 ${className}`}
    >
      <div className="h-px flex-1 border-t border-dashed border-[var(--peach-line)]" />
      <span className="inline-flex shrink-0 items-center gap-2 font-[family-name:var(--font-head)] text-[11px] font-bold tracking-[0.22em] text-[var(--peach-muted)] uppercase">
        <span className="h-1.5 w-1.5 rotate-45 bg-[var(--orange)]" />
        {label}
        <span className="h-1.5 w-1.5 rotate-45 bg-[var(--orange)]" />
      </span>
      <div className="h-px flex-1 border-t border-dashed border-[var(--peach-line)]" />
    </motion.div>
  );
}

/**
 * Ultra-thin GPU-composited top reading/scroll progress bar synced with scrollYProgress.
 */
export function ScrollProgressRibbon() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-[#e8721a] via-[#f28a1e] to-[#d9342b]"
    />
  );
}

/**
 * Circular scroll-progress return-to-top anchor synced seamlessly with page scroll.
 */
export function BackToTopThread() {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 220, damping: 32 });
  const dashOffset = useTransform(smooth, [0, 1], [113.1, 0]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    return scrollYProgress.on("change", (v) => {
      const next = v > 0.16;
      setVisible((prev) => (prev === next ? prev : next));
    });
  }, [scrollYProgress]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.18 }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="উপরে ফিরে যান"
          className="fixed bottom-[76px] left-3 z-30 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-[var(--peach-surface)] text-[var(--peach-ink)] shadow-lg transition-colors hover:text-[var(--orange)] md:bottom-5 md:left-5"
        >
          <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <circle
              cx="20"
              cy="20"
              r="18"
              fill="none"
              stroke="var(--peach-line)"
              strokeWidth="1.5"
            />
            <motion.circle
              cx="20"
              cy="20"
              r="18"
              fill="none"
              stroke="var(--orange)"
              strokeWidth="2"
              strokeDasharray="113.1"
              style={{ strokeDashoffset: dashOffset }}
            />
          </svg>
          <ArrowUp className="relative z-10 h-4 w-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
