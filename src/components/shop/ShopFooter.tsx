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
    <footer className="mt-24 border-t border-[#f6e8db] bg-[#fdf5ee] pt-14 text-[#4d4540] [html[data-theme='dark']_&]:border-[#312c26] [html[data-theme='dark']_&]:bg-[#171311] [html[data-theme='dark']_&]:text-[#cfc8c3]">
      <div className="mx-auto mb-10 grid max-w-[1280px] grid-cols-1 gap-10 px-4 text-left sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <Image
            src="/images/logo/skaymax-light.webp"
            alt={brandName}
            width={162}
            height={48}
            className="mb-4 h-12 w-auto [html[data-theme='dark']_&]:hidden"
          />
          <Image
            src="/images/logo/skaymax-dark.webp"
            alt={brandName}
            width={162}
            height={48}
            className="mb-4 hidden h-12 w-auto [html[data-theme='dark']_&]:block"
          />
          <p className="max-w-[34ch] text-base leading-relaxed font-medium text-[#3b322c] [html[data-theme='dark']_&]:text-[#cfc8c3]">
            {footerDescription}
          </p>
          <p className="mt-3">
            <a
              href={`tel:+${whatsappNumber}`}
              className="border-b border-[#1c1714]/40 font-bold text-[#1c1714] no-underline hover:text-[var(--orange)] [html[data-theme='dark']_&]:border-white/40 [html[data-theme='dark']_&]:text-white"
            >
              {phoneDisplay}
            </a>
          </p>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-xs font-extrabold tracking-widest text-[#1c1714] uppercase [html[data-theme='dark']_&]:text-white">
            Shop
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-[15px] font-semibold">
            <li>
              <Link
                href="/new-arrivals"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                New Arrivals
              </Link>
            </li>
            <li>
              <Link
                href="/#collection"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Featured Rack
              </Link>
            </li>
            <li>
              <Link
                href="/products?category=panjabi"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Panjabi
              </Link>
            </li>
            <li>
              <Link
                href="/products?category=emirati-thobe"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Emirati Thobe
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-xs font-extrabold tracking-widest text-[#1c1714] uppercase [html[data-theme='dark']_&]:text-white">
            Support
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-[15px] font-semibold">
            <li>
              <Link
                href="/track"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Track Order
              </Link>
            </li>
            <li>
              <Link
                href="/about"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                About Us
              </Link>
            </li>
            <li>
              <Link
                href="/refund-policy"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Refund &amp; Return Policy
              </Link>
            </li>
            <li>
              <Link
                href="/privacy-policy"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link
                href="/terms"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Terms &amp; Condition
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 inline-block border-b-2 border-[var(--orange)] pb-2 font-[family-name:var(--font-head)] text-xs font-extrabold tracking-widest text-[#1c1714] uppercase [html[data-theme='dark']_&]:text-white">
            Follow Us
          </h4>
          <ul className="grid list-none gap-2.5 p-0 text-[15px] font-semibold">
            <li>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Facebook
              </a>
            </li>
            <li>
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                WhatsApp
              </a>
            </li>
            <li>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Instagram
              </a>
            </li>
            <li>
              <Link
                href="/contact"
                className="text-[#2e2620] hover:text-black hover:underline [html[data-theme='dark']_&]:text-[#d3ccc7] [html[data-theme='dark']_&]:hover:text-white"
              >
                Contact Page
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Full-width crisp white bottom copyright bar matching original HTML */}
      <div className="border-t border-[#ecd2ba] bg-white text-[#4d433c] [html[data-theme='dark']_&]:border-white/10 [html[data-theme='dark']_&]:bg-[#141210] [html[data-theme='dark']_&]:text-[#a69d95]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-3 px-4 py-5 text-sm font-medium sm:px-6 lg:px-8">
          <span>© 2026 {brandName}</span>
          <span>{addressEn} · Cash on Delivery across Bangladesh</span>
        </div>
      </div>
    </footer>
  );
}
