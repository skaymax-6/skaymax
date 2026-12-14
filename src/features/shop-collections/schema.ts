import { z } from "zod";

export const shopCollectionWriteSchema = z.object({
  name: z.string().trim().min(2).max(120),
  nameBn: z.string().trim().max(120).optional(),
  descriptionBn: z.string().trim().max(500).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "URL শুধু ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন।")
    .optional(),
  status: z.enum(["draft", "published"]).optional(),
  showInNav: z.boolean().optional(),
  navLabel: z.string().trim().max(60).optional(),
  navOrder: z.coerce.number().int().min(0).max(999).optional(),
  heroImageUrl: z.string().trim().max(500).optional(),
  seoTitle: z.string().trim().max(80).optional(),
  seoDescription: z.string().trim().max(180).optional(),
  productIds: z.array(z.string().uuid()).max(80).optional(),
});

export type ShopCollectionWrite = z.infer<typeof shopCollectionWriteSchema>;

export function slugifyCollectionName(name: string): string {
  const ascii = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (ascii.length >= 2) return ascii;
  return `collection-${Date.now().toString(36)}`;
}
