import type { ReactNode } from "react";

/**
 * Standalone ad shell — no shop chrome.
 * Uses the same peach / brand tokens as the main storefront.
 */
export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--peach-bg)] text-[var(--peach-ink)] antialiased">
      {children}
    </div>
  );
}
