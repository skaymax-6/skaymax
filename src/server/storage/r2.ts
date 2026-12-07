import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { and, asc, eq, like } from "drizzle-orm";
import sharp from "sharp";
import { db, productImages } from "@/server/db";

export interface R2ResolvedConfig {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
}

export interface R2ConfigStatus {
  configured: boolean;
  bucket: string | null;
  publicUrl: string | null;
  endpointHost: string | null;
  missingKeys: string[];
}

function normalizeEndpoint(raw: string, bucket: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  // Strip trailing /<bucket> if user pasted the bucket-scoped endpoint
  if (bucket && trimmed.endsWith(`/${bucket}`)) {
    return trimmed.slice(0, -(`/${bucket}`.length));
  }
  return trimmed;
}

export function resolveR2Config(env: NodeJS.ProcessEnv = process.env): R2ResolvedConfig {
  const accountId = env.R2_ACCOUNT_ID?.trim() ?? "";
  const bucket = env.R2_BUCKET_NAME?.trim() || env.STORAGE_BUCKET?.trim() || "";
  const rawEndpoint =
    env.R2_ENDPOINT?.trim() ||
    env.STORAGE_ENDPOINT?.trim() ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "");

  return {
    endpoint: normalizeEndpoint(rawEndpoint, bucket),
    accessKeyId: env.R2_ACCESS_KEY_ID?.trim() || env.STORAGE_ACCESS_KEY?.trim() || "",
    secretAccessKey: env.R2_SECRET_ACCESS_KEY?.trim() || env.STORAGE_SECRET_KEY?.trim() || "",
    bucket,
    publicUrl: (env.R2_PUBLIC_URL?.trim() || env.STORAGE_PUBLIC_URL?.trim() || "").replace(
      /\/+$/,
      ""
    ),
  };
}

export function getR2ConfigStatus(env: NodeJS.ProcessEnv = process.env): R2ConfigStatus {
  const cfg = resolveR2Config(env);
  const missingKeys: string[] = [];
  if (!cfg.endpoint) missingKeys.push("R2_ACCOUNT_ID or R2_ENDPOINT");
  if (!cfg.accessKeyId) missingKeys.push("R2_ACCESS_KEY_ID");
  if (!cfg.secretAccessKey) missingKeys.push("R2_SECRET_ACCESS_KEY");
  if (!cfg.bucket) missingKeys.push("R2_BUCKET_NAME");
  if (!cfg.publicUrl) missingKeys.push("R2_PUBLIC_URL");

  let endpointHost: string | null = null;
  if (cfg.endpoint) {
    try {
      endpointHost = new URL(cfg.endpoint).host;
    } catch {
      endpointHost = cfg.endpoint;
    }
  }

  return {
    configured: missingKeys.length === 0,
    bucket: cfg.bucket || null,
    publicUrl: cfg.publicUrl || null,
    endpointHost,
    missingKeys,
  };
}

export function isR2Configured(env: NodeJS.ProcessEnv = process.env): boolean {
  return getR2ConfigStatus(env).configured;
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function encodeRfc3986Segment(seg: string): string {
  return encodeURIComponent(seg).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

export function encodeR2ObjectKey(key: string): string {
  return key
    .replace(/^\/+/, "")
    .split("/")
    .filter(Boolean)
    .map(encodeRfc3986Segment)
    .join("/");
}

/**
 * Computes AWS Signature Version 4 Authorization & required headers for Cloudflare R2 S3 API.
 */
export function buildR2SignedHeaders(params: {
  method: "PUT" | "DELETE" | "HEAD";
  cfg: R2ResolvedConfig;
  objectKey: string;
  contentType?: string;
  body?: Buffer;
  now?: Date;
}): { targetUrl: string; headers: Record<string, string> } {
  const { method, cfg, objectKey, contentType, body = Buffer.alloc(0), now = new Date() } = params;
  const endpointUrl = new URL(cfg.endpoint);
  const encodedKey = encodeR2ObjectKey(objectKey);
  const canonicalUri = `/${encodeRfc3986Segment(cfg.bucket)}/${encodedKey}`;
  const targetUrl = `${cfg.endpoint}${canonicalUri}`;

  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(body);

  const canonicalHeadersMap: Record<string, string> = {
    host: endpointUrl.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (contentType) {
    canonicalHeadersMap["content-type"] = contentType;
  }

  const sortedHeaderNames = Object.keys(canonicalHeadersMap).sort();
  const canonicalHeaders = sortedHeaderNames
    .map((k) => `${k}:${canonicalHeadersMap[k]}\n`)
    .join("");
  const signedHeaders = sortedHeaderNames.join(";");

  const canonicalRequest = [
    method,
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, "auto");
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  const headers: Record<string, string> = {
    Host: endpointUrl.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (contentType) {
    headers["Content-Type"] = contentType;
  }

  return { targetUrl, headers };
}

export function buildR2PublicUrl(objectKey: string, cfg = resolveR2Config()): string {
  const cleanKey = objectKey.replace(/^\/+/, "");
  return `${cfg.publicUrl}/${cleanKey}`;
}

export async function uploadBufferToR2(params: {
  key: string;
  body: Buffer;
  contentType?: string;
  cacheControl?: string;
}): Promise<{ key: string; url: string }> {
  const cfg = resolveR2Config();
  if (!isR2Configured()) {
    throw new Error("Cloudflare R2 storage environment variables are incomplete.");
  }

  const contentType = params.contentType ?? "image/webp";
  const cacheControl = params.cacheControl ?? "public, max-age=31536000, immutable";
  const { targetUrl, headers } = buildR2SignedHeaders({
    method: "PUT",
    cfg,
    objectKey: params.key,
    contentType,
    body: params.body,
  });

  const response = await fetch(targetUrl, {
    method: "PUT",
    headers: {
      ...headers,
      "Cache-Control": cacheControl,
      "Content-Length": String(params.body.length),
    },
    body: new Uint8Array(params.body),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`R2 upload failed (${response.status}): ${errText.slice(0, 220)}`);
  }

  return {
    key: params.key,
    url: buildR2PublicUrl(params.key, cfg),
  };
}

/**
 * Migrates all local `/images/...` rows in `product_images` to Cloudflare R2
 * (optimizing to WebP when needed) and updates PostgreSQL URLs cleanly.
 */
export async function syncLocalProductImagesToR2(): Promise<{
  uploadedCount: number;
  skippedCount: number;
  totalScanned: number;
}> {
  if (!isR2Configured()) {
    throw new Error("Cloudflare R2 credentials are not configured.");
  }

  const localRows = await db
    .select()
    .from(productImages)
    .where(like(productImages.url, "/images/%"))
    .orderBy(asc(productImages.id));

  let uploadedCount = 0;
  let skippedCount = 0;
  const cacheByLocalPath = new Map<string, string>();

  for (const row of localRows) {
    const cleanRel = row.url.replace(/^\/+/, "");
    const absPath = path.join(process.cwd(), "public", cleanRel);

    let r2Url = cacheByLocalPath.get(row.url);
    if (!r2Url) {
      if (!fs.existsSync(absPath)) {
        skippedCount++;
        continue;
      }
      const rawBuffer = fs.readFileSync(absPath);
      const webpBuffer = absPath.endsWith(".webp")
        ? rawBuffer
        : await sharp(rawBuffer).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();

      const key = cleanRel
        .replace(/^images\//, "products/")
        .replace(/\.(png|jpe?g|avif)$/i, ".webp");
      const uploaded = await uploadBufferToR2({
        key,
        body: webpBuffer,
        contentType: "image/webp",
      });
      r2Url = uploaded.url;
      cacheByLocalPath.set(row.url, r2Url);
    }

    await db
      .update(productImages)
      .set({ url: r2Url })
      .where(and(eq(productImages.id, row.id), eq(productImages.url, row.url)));
    uploadedCount++;
  }

  return {
    uploadedCount,
    skippedCount,
    totalScanned: localRows.length,
  };
}
