import type { Metadata } from "next";
import { InfoPageShell } from "@/components/shop/InfoPageShell";
import { STORE_INFO } from "@/lib/config/business";

export const metadata: Metadata = {
  title: "যোগাযোগ",
  description: `SkayMax হটলাইন ও WhatsApp: ${STORE_INFO.phoneDisplay}। ঠিকানা: ${STORE_INFO.addressBn}।`,
};

export default function ContactPage() {
  return (
    <InfoPageShell
      kicker="Contact Us"
      title="যোগাযোগ ও সহায়তা"
      paragraphs={[
        "পছন্দ হয়েছে? সরাসরি মেসেজ বা কল করুন, আমরা দ্রুত উত্তর দেব।",
        `ফোন ও WhatsApp: ${STORE_INFO.phoneDisplay}`,
        `ঠিকানা: ${STORE_INFO.addressBn}`,
      ]}
      extra={
        <div className="flex flex-wrap gap-3">
          <a
            href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-[#25d366] px-5 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-[#08240f]"
          >
            WhatsApp-এ মেসেজ করুন
          </a>
          <a
            href={`tel:+${STORE_INFO.whatsappNumber}`}
            className="rounded-lg border-2 border-[#1c1714] px-5 py-3 font-[family-name:var(--font-head)] text-sm font-bold text-[#1c1714]"
          >
            কল করুন: {STORE_INFO.phoneDisplay}
          </a>
        </div>
      }
    />
  );
}
