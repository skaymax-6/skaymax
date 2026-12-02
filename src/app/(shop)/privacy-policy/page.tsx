import type { Metadata } from "next";
import { InfoPageShell } from "@/components/shop/InfoPageShell";

export const metadata: Metadata = {
  title: "প্রাইভেসি পলিসি",
  description: "SkayMax গ্রাহকের নাম, মোবাইল নম্বর ও ঠিকানা সুরক্ষা নীতিমালা।",
};

export default function PrivacyPolicyPage() {
  return (
    <InfoPageShell
      kicker="Privacy Policy"
      title="প্রাইভেসি পলিসি"
      paragraphs={[
        "আপনার নাম, মোবাইল নম্বর ও ঠিকানা আমরা শুধু অর্ডার ডেলিভারি, অর্ডার ট্র্যাকিং ও যোগাযোগের জন্য ব্যবহার করি।",
        "আপনার ব্যক্তিগত তথ্য কখনো তৃতীয় পক্ষের কাছে বিক্রি বা অপ্রয়োজনে শেয়ার করা হয় না।",
      ]}
    />
  );
}
