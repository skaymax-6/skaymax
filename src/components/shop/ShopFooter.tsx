import Image from "next/image";
import Link from "next/link";
import { STORE_INFO } from "@/lib/config/business";
import type { StorefrontCmsConfig } from "@/features/cms/schema";

interface ShopFooterProps {
  cms?: StorefrontCmsConfig;
}

export function ShopFooter({ cms }: ShopFooterProps) {
  const brandName = cms?.brandName ?? STORE_INFO.brandName;
  const phoneDisplay = cms?.phoneDisplay ?? STORE_INFO.phoneDisplay;
  const whatsappNumber = cms?.whatsappNumber ?? STORE_INFO.whatsappNumber;
  const addressEn = cms?.addressEn ?? STORE_INFO.addressEn;
  const facebookUrl = cms?.facebookUrl ?? STORE_INFO.facebookUrl;
  const instagramUrl = cms?.instagramUrl ?? STORE_INFO.instagramUrl;
  const footerDescription =
    cms?.footerDescription ??
    "Premium Panjabi and Emirati Thobe crafted with breathable cotton blends, clean tailoring, and nationwide Cash on Delivery across Bangladesh.";

  return (
    <footer className="mt-24 bg-[#171311] pt-16 text-[#cfc8c3]">
      <div className="mx-auto mb-12 grid max-w-[1280px] grid-cols-1 gap-10 px-4 text-left sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <Image
            src="/images/logo/skaymax-dark.webp"
            alt={brandName}
            width={162}
            height={48}
            className="mb-4 h-12 w-auto"
          />
          <p className="max-w-[34ch] text-base leading-relaxed text-[#cfc8c3]">
            {footerDescription}
          </p>
          <p className="mt-3">
            <a
              href={`tel:+${whatsappNumber}`}
              className="border-b border-white/40 font-semibold text-white no-underline hover:text-[var(--orange)]"
            >
              {phoneDisplay}
            </a>
          </p>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-xs font-extrabold tracking-widest text-white uppercase">
            Shop
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-[15px] font-medium">
            <li>
              <Link href="/new-arrivals" className="text-[#d3ccc7] hover:text-white hover:underline">
                New Arrivals
              </Link>
            </li>
            <li>
              <Link href="/#collection" className="text-[#d3ccc7] hover:text-white hover:underline">
                Featured Rack
              </Link>
            </li>
            <li>
              <Link href="/products?category=panjabi" className="text-[#d3ccc7] hover:text-white hover:underline">
                Panjabi
              </Link>
            </li>
            <li>
              <Link href="/products?category=emirati-thobe" className="text-[#d3ccc7] hover:text-white hover:underline">
                Emirati Thobe
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-xs font-extrabold tracking-widest text-white uppercase">
            Support
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-[15px] font-medium">
            <li>
              <Link href="/track" className="text-[#d3ccc7] hover:text-white hover:underline">
                Track Order
              </Link>
            </li>
            <li>
              <Link href="/about" className="text-[#d3ccc7] hover:text-white hover:underline">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/refund-policy" className="text-[#d3ccc7] hover:text-white hover:underline">
                Refund &amp; Return Policy
              </Link>
            </li>
            <li>
              <Link href="/privacy-policy" className="text-[#d3ccc7] hover:text-white hover:underline">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-[#d3ccc7] hover:text-white hover:underline">
                Terms &amp; Condition
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-xs font-extrabold tracking-widest text-white uppercase">
            Follow Us
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-[15px] font-medium">
            <li>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d3ccc7] hover:text-white hover:underline"
              >
                Facebook
              </a>
            </li>
            <li>
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d3ccc7] hover:text-white hover:underline"
              >
                WhatsApp
              </a>
            </li>
            <li>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#d3ccc7] hover:text-white hover:underline"
              >
                Instagram
              </a>
            </li>
            <li>
              <Link href="/contact" className="text-[#d3ccc7] hover:text-white hover:underline">
                Contact Page
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-3 border-t border-white/10 px-4 py-6 text-sm text-[#a69d95] sm:px-6 lg:px-8">
        <span>© 2026 {brandName} · Handcrafted Menswear Atelier</span>
        <span>{addressEn} · Cash on Delivery across Bangladesh</span>
      </div>
    </footer>
  );
}
