import Link from "next/link";

interface InfoPageShellProps {
  kicker: string;
  title: string;
  paragraphs: string[];
  extra?: React.ReactNode;
}

export function InfoPageShell({ kicker, title, paragraphs, extra }: InfoPageShellProps) {
  return (
    <main className="mx-auto max-w-[840px] px-[5vw] py-12">
      <div className="rounded-2xl border border-[#e3d9cc] bg-[var(--peach-surface)] p-7 shadow-xs md:p-10">
        <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-widest text-[#b85a00] uppercase">
          {kicker}
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-head)] text-[clamp(24px,3.2vw,34px)] font-bold">
          {title}
        </h1>

        <div className="mt-6 space-y-4 text-base leading-[1.8] text-[var(--peach-muted)]">
          {paragraphs.map((text, idx) => (
            <p key={idx}>{text}</p>
          ))}
        </div>

        {extra && <div className="mt-8">{extra}</div>}

        <div className="mt-8 border-t border-[#e3d9cc] pt-6">
          <Link
            href="/products"
            className="inline-block rounded-md border-b-4 border-[var(--orange)] bg-[#1c1714] px-6 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-white transition-colors hover:bg-[var(--red)]"
          >
            সব কালেকশন দেখুন
          </Link>
        </div>
      </div>
    </main>
  );
}
