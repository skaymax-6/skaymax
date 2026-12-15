import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Hind_Siliguri,
  Montserrat,
  Noto_Sans_Bengali,
} from "next/font/google";
import { connection } from "next/server";
import { AnalyticsScripts } from "@/components/analytics/AnalyticsScripts";
import { getAnalyticsSettings } from "@/features/analytics/queries";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-montserrat",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["400", "500", "600"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const siteUrl = process.env.SITE_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SkayMax | প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব",
    template: "%s | SkayMax",
  },
  description:
    "SkayMax — বাংলাদেশে প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব। সারা দেশে দ্রুত ক্যাশ অন ডেলিভারি ও ৩ দিনে সাইজ বদলের সুবিধা।",
  keywords: [
    "SkayMax",
    "পাঞ্জাবি",
    "প্রিমিয়াম পাঞ্জাবি",
    "ইমিরাতি থোব",
    "Emirati Thobe",
    "Bangladesh Panjabi",
  ],
  icons: {
    icon: [
      { url: "/images/logo/skaymax-mark.png", type: "image/png", sizes: "1024x1024" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    siteName: "SkayMax",
    title: "SkayMax | প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব",
    description:
      "কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।",
    images: [
      {
        url: "/images/logo/skaymax-logo.png",
        width: 621,
        height: 177,
        alt: "SkayMax",
      },
      {
        url: "/images/products/n1-full.webp",
        width: 1000,
        height: 1094,
        alt: "SkayMax প্রিমিয়াম পাঞ্জাবি",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SkayMax | প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব",
    images: ["/images/logo/skaymax-logo.png"],
  },
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  await connection();
  const analytics = await getAnalyticsSettings();

  return (
    <html
      lang="bn"
      className={`${montserrat.variable} ${cormorant.variable} ${notoSansBengali.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <AnalyticsScripts config={analytics} />
      </body>
    </html>
  );
}
