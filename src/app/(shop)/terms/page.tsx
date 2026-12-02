import type { Metadata } from "next";
import { InfoPageShell } from "@/components/shop/InfoPageShell";

export const metadata: Metadata = {
  title: "শর্তাবলী",
  description: "SkayMax অর্ডার ও ডেলিভারি সংক্রান্ত শর্তাবলী।",
};

export default function TermsPage() {
  return (
    <InfoPageShell
      kicker="Terms & Conditions"
      title="শর্তাবলী"
      paragraphs={[
        "অর্ডার কনফার্মের আগে দাম ও পণ্যের প্রাপ্যতা পরিবর্তন হতে পারে।",
        "স্ক্রিনের কারণে পণ্যের রং সামান্য আলাদা লাগতে পারে।",
        "ভুল ঠিকানা বা মোবাইল নম্বর দিলে ডেলিভারি বিলম্ব বা বাতিলের দায় আমরা নিই না।",
        "পেমেন্ট ক্যাশ অন ডেলিভারিতে, পণ্য হাতে পেয়ে দিতে হবে।",
      ]}
    />
  );
}
