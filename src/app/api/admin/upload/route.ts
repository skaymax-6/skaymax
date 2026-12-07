import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { isR2Configured, uploadBufferToR2 } from "@/server/storage/r2";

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
      return NextResponse.json({ error: "Please select an image file to upload." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or AVIF images are allowed." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Image size cannot exceed 5 MB." }, { status: 400 });
    }

    const rawBuffer = Buffer.from(await file.arrayBuffer());
    const optimizedWebp = await sharp(rawBuffer)
      .resize({ width: 1400, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();

    const filename = `${crypto.randomUUID()}.webp`;

    if (isR2Configured()) {
      const now = new Date();
      const yyyy = now.getUTCFullYear();
      const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
      const objectKey = `uploads/${yyyy}/${mm}/${filename}`;
      const uploaded = await uploadBufferToR2({
        key: objectKey,
        body: optimizedWebp,
        contentType: "image/webp",
      });

      return NextResponse.json(
        { url: uploaded.url, storage: "r2", key: uploaded.key },
        { status: 201 }
      );
    }

    const uploadDir = path.join(process.cwd(), "public", "images", "uploads");
    fs.mkdirSync(uploadDir, { recursive: true });
    fs.writeFileSync(path.join(uploadDir, filename), optimizedWebp);

    return NextResponse.json(
      { url: `/images/uploads/${filename}`, storage: "local" },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Admin POST /api/admin/upload] Failed:", err);
    return NextResponse.json({ error: "Image upload failed." }, { status: 500 });
  }
}
