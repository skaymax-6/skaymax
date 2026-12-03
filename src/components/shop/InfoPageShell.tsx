import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface InfoPageShellProps {
  kicker: string;
  title: string;
  paragraphs: string[];
  extra?: React.ReactNode;
}

export function InfoPageShell({ kicker, title, paragraphs, extra }: InfoPageShellProps) {
  return (
    <main>
      <section className="bg-[#161412] py-12 text-white md:py-16">
        <div className="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-8">
          <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.22em] text-[var(--orange)] uppercase">
            {kicker}
          </p>
          <h1 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(26px,3.6vw,40px)] font-bold">
            {title}
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-[900px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-5 border-b border-[var(--peach-line)] pb-10 text-base leading-[1.85] text-[var(--peach-muted)]">
          {paragraphs.map((text, idx) => (
            <p key={idx}>{text}</p>
          ))}
        </div>

        {extra && <div className="mt-8">{extra}</div>}

        <div className="mt-8">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 border-b-4 border-[var(--orange)] bg-[#161412] px-7 py-3.5 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)]"
          >
            সব কালেকশন দেখুন <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
