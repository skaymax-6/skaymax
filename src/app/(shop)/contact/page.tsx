import type { Metadata } from "next";
import { ContactConciergeClient } from "@/components/shop/ContactConciergeClient";
import { STORE_INFO } from "@/lib/config/business";

export const metadata: Metadata = {
  title: "যোগাযোগ",
  description: `SkayMax হটলাইন ও WhatsApp: ${STORE_INFO.phoneDisplay}। ঠিকানা: ${STORE_INFO.addressBn}।`,
};

export default function ContactPage() {
  return (
    <main>
      <section className="bg-[#161412] py-14 text-white md:py-18">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <p className="font-[family-name:var(--font-head)] text-xs font-bold tracking-[0.22em] text-[var(--orange)] uppercase">
            Contact &amp; Concierge
          </p>
          <h1 className="mt-1.5 font-[family-name:var(--font-head)] text-[clamp(28px,4vw,44px)] leading-tight font-bold">
            যোগাযোগ ও কাস্টমার সহায়তা
          </h1>
          <p className="mt-2 max-w-[52ch] text-base text-[#cfc8c3]">
            পণ্য, সাইজ নির্বাচন বা ডেলিভারি সংক্রান্ত যেকোনো প্রয়োজনে সরাসরি কথা বলুন।
          </p>
        </div>
      </section>

      <ContactConciergeClient />
    </main>
  );
}
