interface BrandMarqueeProps {
  items: string[];
}

export function BrandMarquee({ items }: BrandMarqueeProps) {
  if (items.length === 0) return null;
  const repeated = [...items, ...items, ...items];

  return (
    <div
      aria-hidden="true"
      className="group overflow-hidden border-y border-[#e3d9cc] bg-[#f4e5d5] py-3 text-[#1c1714] select-none [html[data-theme='dark']_&]:border-white/10 [html[data-theme='dark']_&]:bg-[#171311] [html[data-theme='dark']_&]:text-[#ece3d9]"
    >
      <div className="skx-marquee-track flex w-max items-center gap-10 whitespace-nowrap will-change-transform group-hover:[animation-play-state:paused]">
        {repeated.map((text, idx) => {
          const isAccent = idx % 2 === 1;
          return (
            <span
              key={idx}
              className="inline-flex items-center gap-4 font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.14em] uppercase"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--orange)]" />
              <span className={isAccent ? "text-[#b85a00] [html[data-theme='dark']_&]:text-[#ffd8b0]" : ""}>
                {text}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
