import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

const SAFE_FILENAME_RE = /^[a-z0-9-]+\.(webp|png|jpe?g|avif)$/i;

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/uploads/[filename]">
) {
  const { filename } = await context.params;
  if (!SAFE_FILENAME_RE.test(filename)) {
    return NextResponse.json({ error: "Invalid file name" }, { status: 400 });
  }

  const filePath = path.join(process.cwd(), "public", "images", "uploads", filename);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".avif"
        ? "image/avif"
        : ext === ".jpg" || ext === ".jpeg"
          ? "image/jpeg"
          : "image/webp";

  const bytes = fs.readFileSync(filePath);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
