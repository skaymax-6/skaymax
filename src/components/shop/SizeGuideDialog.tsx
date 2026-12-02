"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { SIZE_GUIDE_INCHES } from "@/lib/config/business";
import { toBnDigits } from "@/lib/money";

interface SizeGuideDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SizeGuideDialog({ open, onClose }: SizeGuideDialogProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="সাইজ গাইড"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
    >
      <div className="relative w-full max-w-[540px] rounded-xl bg-[var(--bg)] p-6 text-[var(--ink)] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-3 right-3 grid h-10 w-10 cursor-pointer place-items-center rounded-full hover:bg-[var(--surface)]"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="mb-4 font-[family-name:var(--font-head)] text-2xl font-bold">
          সাইজ গাইড (ইঞ্চি)
        </h2>

        <table className="mb-3 w-full border-collapse text-center font-[family-name:var(--font-head)]">
          <thead>
            <tr className="bg-[var(--surface)]">
              <th className="border-b border-[var(--line)] p-3">সাইজ</th>
              <th className="border-b border-[var(--line)] p-3">বুক</th>
              <th className="border-b border-[var(--line)] p-3">লম্বা</th>
              <th className="border-b border-[var(--line)] p-3">হাতা</th>
            </tr>
          </thead>
          <tbody>
            {SIZE_GUIDE_INCHES.map((row) => (
              <tr key={row.size}>
                <td className="border-b border-[var(--line)] p-3 font-semibold">{row.size}</td>
                <td className="border-b border-[var(--line)] p-3">{toBnDigits(row.chestInches)}</td>
                <td className="border-b border-[var(--line)] p-3">{toBnDigits(row.lengthInches)}</td>
                <td className="border-b border-[var(--line)] p-3">{toBnDigits(row.sleeveInches)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="text-center text-[15px] text-[var(--muted)]">
          দুই সাইজের মাঝামাঝি হলে বড়টি নিন।
        </p>
      </div>
    </div>
  );
}
