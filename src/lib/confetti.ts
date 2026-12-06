/**
 * Triggers a refined terracotta, ivory, and emerald confetti burst on order confirmation.
 * Respects `prefers-reduced-motion: reduce`.
 */
export async function launchOrderCelebrationConfetti(): Promise<void> {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  try {
    const mod = await import("canvas-confetti");
    const confetti = mod.default;
    const colors = ["#f28a1e", "#ffd8b0", "#25d366", "#171311"];

    void confetti({
      particleCount: 55,
      spread: 68,
      origin: { y: 0.62 },
      colors,
      ticks: 180,
      scalar: 0.95,
    });
  } catch {
    // Graceful no-op if canvas is unavailable
  }
}
