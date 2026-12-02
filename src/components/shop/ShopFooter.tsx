import Image from "next/image";
import Link from "next/link";
import { STORE_INFO } from "@/lib/config/business";

export function ShopFooter() {
  return (
    <footer className="mt-24 border-t border-[#f1d9c5] bg-[#faebdf] pt-14 text-[#4d4540]">
      <div className="mx-auto mb-10 grid max-w-[1100px] grid-cols-1 gap-9 px-[5vw] text-left md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Image
            src="/images/logo/skaymax-light.webp"
            alt="SkayMax"
            width={162}
            height={48}
            className="mb-4 h-12 w-auto"
          />
          <p className="max-w-[34ch] text-base leading-relaxed font-medium text-[#3b322c]">
            Premium Panjabi crafted with quality fabrics, elegant designs, and
            timeless style. Nationwide delivery across Bangladesh.
          </p>
          <p className="mt-3">
            <a
              href={`tel:+${STORE_INFO.whatsappNumber}`}
              className="border-b border-black/40 font-bold text-[#1c1917] no-underline"
            >
              {STORE_INFO.phoneDisplay}
            </a>
          </p>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-[13px] font-extrabold tracking-wider text-[#1c1917] uppercase">
            Shop
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-base font-semibold">
            <li>
              <Link href="/#collection" className="text-[#2e2620] hover:text-black hover:underline">
                New Collection
              </Link>
            </li>
            <li>
              <Link href="/products?category=panjabi" className="text-[#2e2620] hover:text-black hover:underline">
                Panjabi
              </Link>
            </li>
            <li>
              <Link href="/products?category=emirati-thobe" className="text-[#2e2620] hover:text-black hover:underline">
                Emirati Thobe
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-[13px] font-extrabold tracking-wider text-[#1c1917] uppercase">
            Support
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-base font-semibold">
            <li>
              <Link href="/track" className="text-[#2e2620] hover:text-black hover:underline">
                Track Order
              </Link>
            </li>
            <li>
              <Link href="/about" className="text-[#2e2620] hover:text-black hover:underline">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="text-[#2e2620] hover:text-black hover:underline">
                Refund &amp; Return Policy
              </Link>
            </li>
            <li>
              <Link href="/privacy-policy" className="text-[#2e2620] hover:text-black hover:underline">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-[#2e2620] hover:text-black hover:underline">
                Terms &amp; Condition
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-[13px] font-extrabold tracking-wider text-[#1c1917] uppercase">
            Follow Us
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-base font-semibold">
            <li>
              <a
                href={STORE_INFO.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2e2620] hover:text-black hover:underline"
              >
                Facebook
              </a>
            </li>
            <li>
              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2e2620] hover:text-black hover:underline"
              >
                WhatsApp
              </a>
            </li>
            <li>
              <a
                href={STORE_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2e2620] hover:text-black hover:underline"
              >
                Instagram
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#ecd2ba] bg-white px-[5vw] py-5 text-[15px] font-medium text-[#4d433c]">
        <div className="mx-auto flex max-w-[1100px] flex-wrap justify-between gap-3">
          <span>&copy; 2026 {STORE_INFO.brandName} — All Rights Reserved</span>
          <span>{STORE_INFO.addressEn}</span>
        </div>
      </div>
    </footer>
  );
}
