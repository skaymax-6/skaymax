import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { isR2Configured, uploadBufferToR2 } from "@/server/storage/r2";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/heic",
  "image/heif",
]);
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp|avif|jfif|gif|heic|heif)$/i;
const MAX_BYTES = 15 * 1024 * 1024;

function isSupportedImageFile(file: File): boolean {
  const mime = (file.type || "").toLowerCase();
  if (ALLOWED_TYPES.has(mime)) return true;
  if (!mime || mime === "application/octet-stream") {
    return ALLOWED_EXT_RE.test(file.name || "");
  }
  return false;
}

async function processAndStoreFile(
  file: File
): Promise<{ url: string; storage: "r2" | "local"; key?: string }> {
  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const optimizedWebp = await sharp(rawBuffer)
    .rotate()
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
    return { url: uploaded.url, storage: "r2", key: uploaded.key };
  }

  const uploadDir = path.join(process.cwd(), "public", "images", "uploads");
  fs.mkdirSync(uploadDir, { recursive: true });
  fs.writeFileSync(path.join(uploadDir, filename), optimizedWebp);

  return {
    url: `/api/uploads/${filename}`,
    storage: "local",
  };
}

export async function POST(request: NextRequest) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const entries = formData.getAll("file").filter((v): v is File => v instanceof File && v.size > 0);

    if (entries.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one image file to upload." },
        { status: 400 }
      );
    }

    for (const file of entries) {
      if (!isSupportedImageFile(file)) {
        return NextResponse.json(
          { error: `Unsupported image format (${file.name || file.type}). Use JPG, PNG, WebP, or AVIF.` },
          { status: 400 }
        );
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json(
          { error: `Image "${file.name}" exceeds the 15 MB upload limit.` },
          { status: 400 }
        );
      }
    }

    const uploaded = await Promise.all(entries.map((file) => processAndStoreFile(file)));
    return NextResponse.json(
      {
        url: uploaded[0].url,
        urls: uploaded.map((u) => u.url),
        storage: uploaded[0].storage,
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Image upload failed.";
    console.error("[Admin POST /api/admin/upload] Failed:", err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
