import { Check } from "lucide-react";
import { toBnDigits } from "@/lib/money";

interface CheckoutStepsProps {
  current: 1 | 2 | 3;
}

const STEPS = [
  { num: 1, label: "ব্যাগ পর্যালোচনা" },
  { num: 2, label: "ডেলিভারি তথ্য" },
  { num: 3, label: "অর্ডার সম্পন্ন" },
] as const;

export function CheckoutSteps({ current }: CheckoutStepsProps) {
  return (
    <nav aria-label="অর্ডার ধাপ" className="mb-8 border-b border-[var(--peach-line)] pb-5">
      <ol className="mx-auto flex max-w-[680px] list-none items-center justify-between gap-2 p-0">
        {STEPS.map((step, idx) => {
          const done = step.num < current;
          const active = step.num === current;
          return (
            <li key={step.num} className="flex flex-1 items-center gap-2.5 last:flex-none">
              <div className="flex items-center gap-2.5">
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full font-[family-name:var(--font-head)] text-xs font-bold transition-colors ${
                    done
                      ? "bg-[#15803d] text-white"
                      : active
                        ? "bg-[var(--orange)] text-[#141414]"
                        : "border border-[var(--peach-line)] bg-[var(--peach-surface)] text-[var(--peach-muted)]"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : toBnDigits(step.num)}
                </span>
                <span
                  className={`font-[family-name:var(--font-head)] text-xs font-bold sm:text-sm ${
                    active || done ? "text-[var(--peach-ink)]" : "text-[var(--peach-muted)]"
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`hidden h-[1px] flex-1 sm:block ${
                    done ? "bg-[#15803d]" : "bg-[var(--peach-line)]"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
