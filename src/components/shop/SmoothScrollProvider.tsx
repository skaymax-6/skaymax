"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

interface SmoothScrollProviderProps {
  children: ReactNode;
}

/**
 * Honors prefers-reduced-motion for all Motion animations.
 * Native CSS `scroll-behavior: smooth` is used instead of Lenis to keep shop JS small.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
