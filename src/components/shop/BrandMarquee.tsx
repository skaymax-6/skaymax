const ITEMS = [
  "কলার কনট্রাস্ট পাঞ্জাবি · ৳২,৪৫০",
  "প্রিমিয়াম ইমিরাতি থোব · ৳২,৯৫০",
  "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি",
  "৩ দিনে সহজ সাইজ পরিবর্তনের সুবিধা",
  "হবিগঞ্জ সদর, সিলেট থেকে সরাসরি ডেলিভারি",
  "সাইজ: M · L · XL · XXL",
] as const;

export function BrandMarquee() {
  const repeated = [...ITEMS, ...ITEMS];

  return (
    <div
      aria-hidden="true"
      className="overflow-hidden border-y border-white/10 bg-[#161412] py-3 text-[#e8dfd5]"
    >
      <div className="skx-marquee-track flex w-max items-center gap-10 whitespace-nowrap">
        {repeated.map((text, idx) => (
          <span
            key={idx}
            className="inline-flex items-center gap-4 font-[family-name:var(--font-head)] text-xs font-semibold tracking-[0.14em] uppercase"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--orange)]" />
            <span>{text}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
