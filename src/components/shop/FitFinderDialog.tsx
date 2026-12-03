"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { Sparkles, X } from "lucide-react";
import { SIZE_GUIDE_INCHES, type ProductSize } from "@/lib/config/business";
import { recommendPanjabiSize, type FitPreference } from "@/lib/config/fit-finder";
import { toBnDigits } from "@/lib/money";

interface FitFinderDialogProps {
  open: boolean;
  onClose: () => void;
  onSelectSize: (size: ProductSize) => void;
}

export function FitFinderDialog({ open, onClose, onSelectSize }: FitFinderDialogProps) {
  const [heightFt, setHeightFt] = useState(5);
  const [heightIn, setHeightIn] = useState(7);
  const [weightKg, setWeightKg] = useState(68);
  const [preference, setPreference] = useState<FitPreference>("regular");

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const recommendation = recommendPanjabiSize({
    heightFt,
    heightIn,
    weightKg,
    preference,
  });

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="স্মার্ট সাইজ ফাইন্ডার"
            className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-xs"
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[460px] rounded-2xl border border-[var(--peach-line)] bg-[var(--peach-bg)] p-6 text-[var(--peach-ink)] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--peach-line)] pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[var(--orange)]" />
                  <h2 className="font-[family-name:var(--font-head)] text-lg font-bold">
                    আপনার সঠিক সাইজ খুঁজুন
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="বন্ধ করুন"
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full hover:bg-black/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="grid gap-1 text-xs font-semibold">
                    উচ্চতা (ফুট)
                    <select
                      value={heightFt}
                      onChange={(e) => setHeightFt(Number(e.target.value))}
                      className="rounded-lg border border-[var(--peach-line)] bg-[var(--peach-surface)] px-3 py-2 text-sm text-[var(--peach-ink)]"
                    >
                      {[5, 6].map((ft) => (
                        <option key={ft} value={ft}>
                          {toBnDigits(ft)} ফুট
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="grid gap-1 text-xs font-semibold">
                    উচ্চতা (ইঞ্চি)
                    <select
                      value={heightIn}
                      onChange={(e) => setHeightIn(Number(e.target.value))}
                      className="rounded-lg border border-[var(--peach-line)] bg-[var(--peach-surface)] px-3 py-2 text-sm text-[var(--peach-ink)]"
                    >
                      {Array.from({ length: 12 }).map((_, inch) => (
                        <option key={inch} value={inch}>
                          {toBnDigits(inch)} ইঞ্চি
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="grid gap-1 text-xs font-semibold">
                  ওজন: <span className="text-sm font-bold text-[var(--orange)]">{toBnDigits(weightKg)} কেজি</span>
                  <input
                    type="range"
                    min={45}
                    max={115}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="accent-[var(--orange)]"
                  />
                </label>

                <div>
                  <span className="mb-1.5 block text-xs font-semibold">পছন্দের ফিটিং</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "slim", label: "স্লিম" },
                      { id: "regular", label: "রেগুলার" },
                      { id: "relaxed", label: "লুজ" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPreference(opt.id as FitPreference)}
                        className={`cursor-pointer rounded-lg border py-2 text-xs font-bold transition-colors ${
                          preference === opt.id
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                            : "border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-ink)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[var(--orange)] bg-[var(--peach-surface)] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--peach-muted)] uppercase">
                      প্রস্তাবিত সাইজ
                    </span>
                    <span className="rounded-full bg-[var(--orange)] px-3 py-0.5 font-[family-name:var(--font-head)] text-base font-extrabold text-[#141414]">
                      {recommendation.size}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--peach-muted)]">
                    {recommendation.reasonBn}
                  </p>
                  <div className="mt-2.5 flex gap-2 text-[11px] text-[var(--peach-muted)]">
                    {SIZE_GUIDE_INCHES.map((row) => (
                      <span
                        key={row.size}
                        className={`rounded px-1.5 py-0.5 ${
                          row.size === recommendation.size
                            ? "bg-[var(--orange)]/20 font-bold text-[var(--peach-ink)]"
                            : ""
                        }`}
                      >
                        {row.size}: {row.chestInches}&Prime;
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectSize(recommendation.size);
                    onClose();
                  }}
                  className="w-full cursor-pointer rounded-lg border-b-4 border-[var(--orange)] bg-[#1c1714] py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-transform hover:bg-[var(--red)] active:scale-[0.98]"
                >
                  {recommendation.size} সাইজ বেছে নিন
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
