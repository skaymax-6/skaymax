"use client";

import type { ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";

interface AnimatedRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function AnimatedReveal({ children, className, delay = 0 }: AnimatedRevealProps) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

interface AnimatedStaggerGridProps {
  children: ReactNode[];
  className: string;
}

export function AnimatedStaggerGrid({ children, className }: AnimatedStaggerGridProps) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.08 }}
        variants={{
          hidden: {},
          visible: {
            transition: {
              staggerChildren: 0.055,
            },
          },
        }}
        className={className}
      >
        {children.map((child, idx) => (
          <motion.div
            key={idx}
            variants={{
              hidden: { opacity: 0, y: 16 },
              visible: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
              },
            }}
          >
            {child}
          </motion.div>
        ))}
      </motion.div>
    </MotionConfig>
  );
}
