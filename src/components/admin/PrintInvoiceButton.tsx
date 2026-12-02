"use client";

import { Printer } from "lucide-react";

export function PrintInvoiceButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-b-4 border-[var(--orange)] bg-[#141414] px-5 py-2.5 font-[family-name:var(--font-head)] text-sm font-bold text-white print:hidden"
    >
      <Printer className="h-4 w-4" />
      প্রিন্ট করুন
    </button>
  );
}
