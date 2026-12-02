import type { Metadata } from "next";
import { InfoPageShell } from "@/components/shop/InfoPageShell";
import { STORE_INFO } from "@/lib/config/business";

export const metadata: Metadata = {
  title: "রিফান্ড ও রিটার্ন পলিসি",
  description: "SkayMax ডেলিভারির ৩ দিনের মধ্যে সাইজ বদল ও রিটার্ন নীতিমালা।",
};

export default function RefundPolicyPage() {
  return (
    <InfoPageShell
      kicker="Refund & Return Policy"
      title="রিফান্ড ও রিটার্ন পলিসি"
      paragraphs={[
        "ডেলিভারির ৩ দিনের মধ্যে সাইজ বদল করা যাবে।",
        "পাঞ্জাবি অবশ্যই অব্যবহৃত ও পরিষ্কার থাকতে হবে।",
        "ভুল বা ত্রুটিপূর্ণ পণ্য পেলে ছবিসহ WhatsApp-এ জানান, আমরা বদলে দেব।",
        `বদল বা রিটার্নের আগে WhatsApp বা ফোনে যোগাযোগ করুন (${STORE_INFO.phoneDisplay})।`,
      ]}
    />
  );
}
