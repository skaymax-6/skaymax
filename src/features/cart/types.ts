export interface CartItem {
  variantId: string;
  productId: string;
  slug: string;
  nameBn: string;
  size: "M" | "L" | "XL" | "XXL";
  unitPrice: number;
  qty: number;
  imageUrl: string;
}
