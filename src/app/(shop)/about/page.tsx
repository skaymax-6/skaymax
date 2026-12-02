import type { Metadata } from "next";
import { InfoPageShell } from "@/components/shop/InfoPageShell";
import { STORE_INFO } from "@/lib/config/business";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে",
  description: "SkayMax — প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব। হবিগঞ্জ, সিলেট থেকে সারা বাংলাদেশে ডেলিভারি।",
};

export default function AboutPage() {
  return (
    <InfoPageShell
      kicker="About SkayMax"
      title="আমাদের সম্পর্কে"
      paragraphs={[
        "প্রতিটি পাঞ্জাবির কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট কাপড়। রং বাছাই করা হয় রোজকার পরার কথা ভেবে, সাদা পায়জামার সাথে যেকোনো দিন মানিয়ে যায়।",
        "আরব আভিজাত্যের ছোঁয়ায় প্রিমিয়াম Emirati Thobe এখন SkayMax-এ। আরামদায়ক ফিটিং এবং ক্লাসি লুক — ঈদ, জুম্মা আর বিশেষ অনুষ্ঠানের জন্য সেরা পছন্দ।",
        `আমাদের ঠিকানা: ${STORE_INFO.addressBn}। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি (ঢাকায় ${STORE_INFO.deliveryEtaDhakaBn}, দেশের অন্যান্য স্থানে ${STORE_INFO.deliveryEtaOutsideBn}) এবং ৩ দিনের মধ্যে সাইজ বদলের সুবিধা রয়েছে।`,
      ]}
    />
  );
}
