import type { Metadata } from "next";
import { Hind_Siliguri, Montserrat, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-montserrat",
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

export const metadata: Metadata = {
  title: {
    default: "SkayMax | প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব",
    template: "%s | SkayMax",
  },
  description:
    "SkayMax — বাংলাদেশে প্রিমিয়াম পাঞ্জাবি ও ইমিরাতি থোব। সারা দেশে দ্রুত ক্যাশ অন ডেলিভারি ও ৩ দিনে সাইজ বদলের সুবিধা।",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="bn"
      className={`${montserrat.variable} ${notoSansBengali.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
