import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "অনুগ্রহ করে একটি ছবি নির্বাচন করুন।" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "শুধু JPG, PNG, WebP বা AVIF ছবি আপলোড করা যাবে।" },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "ছবির সাইজ ৫ এমবি-এর বেশি হতে পারবে না।" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadDir = path.join(process.cwd(), "public", "images", "uploads");
    fs.mkdirSync(uploadDir, { recursive: true });

    const filename = `${crypto.randomUUID()}.webp`;
    const outputPath = path.join(uploadDir, filename);

    await sharp(buffer)
      .resize({ width: 1400, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(outputPath);

    return NextResponse.json({ url: `/images/uploads/${filename}` }, { status: 201 });
  } catch (err) {
    console.error("[Admin POST /api/admin/upload] Failed:", err);
    return NextResponse.json({ error: "ছবি আপলোড করা যায়নি।" }, { status: 500 });
  }
}
