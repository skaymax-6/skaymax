import { ImageResponse } from "next/og";
import { getProductBySlug } from "@/features/catalog/queries";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function ProductOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let title = "SkayMax প্রিমিয়াম পাঞ্জাবি";
  let subtitle = "কলার ও কাফে আলাদা টেক্সচারের কনট্রাস্ট · সারা বাংলাদেশে ক্যাশ অন ডেলিভারি";
  let priceText = "৳2,450";
  let badge = "SKAYMAX BANGLADESH";

  try {
    const result = await getProductBySlug(slug);
    if (result) {
      title = result.product.nameBn;
      subtitle =
        result.product.descriptionBn ??
        "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি · ৩ দিনে সাইজ বদল";
      priceText = `৳${result.product.price.toLocaleString("en-IN")}`;
      badge = result.product.categorySlug === "emirati-thobe" ? "EMIRATI THOBE" : "PREMIUM PANJABI";
    }
  } catch {
    // Fallback cleanly if DB is offline during OG image generation
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #161616 0%, #261c14 60%, #3a2312 100%)",
          color: "#f2f2f0",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "28px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#f28a1e",
            }}
          >
            {badge}
          </div>
          <div
            style={{
              background: "#f28a1e",
              color: "#141414",
              padding: "10px 22px",
              borderRadius: "999px",
              fontSize: "22px",
              fontWeight: 800,
            }}
          >
            Cash on Delivery
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.15 }}>{title}</div>
          <div style={{ fontSize: "30px", color: "#d6cbc0" }}>{subtitle}</div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid rgba(242, 138, 30, 0.35)",
            paddingTop: "28px",
          }}
        >
          <div style={{ fontSize: "52px", fontWeight: 900, color: "#f28a1e" }}>{priceText}</div>
          <div style={{ fontSize: "24px", color: "#f2f2f0" }}>
            SkayMax · হবিগঞ্জ, বাংলাদেশ · 01886-444620
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
