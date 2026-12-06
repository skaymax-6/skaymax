"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useMotionTemplate,
  useMotionValue,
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
 * Smooth spring-physics 3D tilt frame with subtle studio spotlight follow on desktop pointers.
 */
export function InteractiveTiltCard({
  children,
  className = "",
  intensity = 5.5,
}: InteractiveTiltCardProps) {
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const mx = useMotionValue(50);
  const my = useMotionValue(30);
  const glowOpacity = useMotionValue(0);

  const rotateX = useSpring(rx, { stiffness: 210, damping: 24, mass: 0.55 });
  const rotateY = useSpring(ry, { stiffness: 210, damping: 24, mass: 0.55 });
  const sheenBg = useMotionTemplate`radial-gradient(280px circle at ${mx}% ${my}%, rgba(255, 224, 186, 0.22), transparent 68%)`;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * intensity * 2);
    rx.set(-(py - 0.5) * intensity * 2);
    mx.set(px * 100);
    my.set(py * 100);
    glowOpacity.set(1);
  }

  function handlePointerLeave() {
    rx.set(0);
    ry.set(0);
    glowOpacity.set(0);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div style={{ perspective: 900 }} className={className}>
        <motion.div
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          style={{
            rotateX,
            rotateY,
            transformStyle: "preserve-3d",
          }}
          className="relative will-change-transform"
        >
          {children}
          <motion.div
            aria-hidden="true"
            style={{
              opacity: glowOpacity,
              backgroundImage: sheenBg,
            }}
            className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
          />
        </motion.div>
      </div>
    </MotionConfig>
  );
}

interface MagneticFieldProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Tactile spring-magnetic hover envelope for bespoke primary actions.
 */
export function MagneticField({
  children,
  className = "inline-block",
  strength = 10,
}: MagneticFieldProps) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 280, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 280, damping: 18, mass: 0.4 });

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    x.set(dx * strength);
    y.set(dy * strength);
  }

  function onPointerLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        style={{ x: sx, y: sy }}
        className={className}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

interface MaskRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Tailored curtain wipe + gentle settle reveal inspired by editorial atelier films.
 */
export function MaskReveal({ children, className = "", delay = 0 }: MaskRevealProps) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0.35, clipPath: "inset(8% 0% 8% 0%)", scale: 1.035 }}
        whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

interface StitchDividerProps {
  label?: string;
  className?: string;
}

/**
 * Animated tailor's running stitch divider drawn smoothly as it enters the viewport via GSAP ScrollTrigger.
 */
export function StitchDivider({ label = "TAILORED IN SYLHET", className = "" }: StitchDividerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let ctxRevert: (() => void) | undefined;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([gsapMod, stMod]) => {
        if (!wrapRef.current) return;
        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const ctx = gsap.context(() => {
          const paths = gsap.utils.toArray<SVGGeometryElement>(".skx-stitch-path", el);
          paths.forEach((p) => {
            const len = p.getTotalLength?.() ?? 420;
            gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
            gsap.to(p, {
              strokeDashoffset: 0,
              duration: 1.05,
              ease: "power2.out",
              scrollTrigger: {
                trigger: el,
                start: "top 86%",
                once: true,
              },
            });
          });
        }, el);

        ctxRevert = () => ctx.revert();
      }
    );

    return () => ctxRevert?.();
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={`mx-auto my-14 flex max-w-[1280px] items-center gap-4 px-4 sm:px-6 lg:px-8 ${className}`}
    >
      <svg viewBox="0 0 400 8" className="h-2 flex-1 text-[var(--peach-line)]" preserveAspectRatio="none">
        <line
          x1="0"
          y1="4"
          x2="400"
          y2="4"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="6 6"
          className="skx-stitch-path"
        />
      </svg>
      <span className="inline-flex shrink-0 items-center gap-2 font-[family-name:var(--font-editorial)] text-xs font-semibold tracking-[0.26em] text-[var(--peach-muted)] uppercase italic">
        <span className="h-1.5 w-1.5 rotate-45 bg-[var(--orange)]" />
        {label}
        <span className="h-1.5 w-1.5 rotate-45 bg-[var(--orange)]" />
      </span>
      <svg viewBox="0 0 400 8" className="h-2 flex-1 text-[var(--peach-line)]" preserveAspectRatio="none">
        <line
          x1="400"
          y1="4"
          x2="0"
          y2="4"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="6 6"
          className="skx-stitch-path"
        />
      </svg>
    </div>
  );
}

/**
 * Circular scroll-progress return-to-top anchor synced seamlessly with page scroll.
 */
export function BackToTopThread() {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });
  const dashOffset = useTransform(smooth, [0, 1], [113.1, 0]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    return scrollYProgress.on("change", (v) => {
      setVisible(v > 0.14);
    });
  }, [scrollYProgress]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {visible && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.75, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.75, y: 14 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="উপরে ফিরে যান"
            className="fixed bottom-[76px] left-3 z-30 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-[var(--peach-surface)]/92 text-[var(--peach-ink)] shadow-lg backdrop-blur-md transition-colors hover:text-[var(--orange)] md:bottom-5 md:left-5"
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
    </MotionConfig>
  );
}
