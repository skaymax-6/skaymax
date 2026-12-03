import crypto from "node:crypto";
import type { NextResponse } from "next/server";
import { z } from "zod";
import { bdPhoneSchema } from "@/lib/validation";

export const adminLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("সঠিক ইমেইল ঠিকানা দিন।").max(160),
  password: z.string().min(1, "পাসওয়ার্ড দিন।").max(200),
});

export const adminRegisterSchema = z
  .object({
    name: z.string().trim().min(2, "পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে।").max(80),
    email: z.string().trim().toLowerCase().email("সঠিক ইমেইল ঠিকানা দিন।").max(160),
    phone: bdPhoneSchema,
    password: z
      .string()
      .min(8, "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।")
      .max(128, "পাসওয়ার্ড ১২৮ অক্ষরের বেশি হতে পারবে না।")
      .refine(
        (val) => /[A-Za-z]/.test(val) && /\d/.test(val),
        "পাসওয়ার্ডে অন্তত একটি ইংরেজি অক্ষর এবং একটি সংখ্যা থাকতে হবে।"
      ),
    confirmPassword: z.string().min(1, "পাসওয়ার্ড নিশ্চিত করুন।").max(128),
    masterKey: z.string().trim().min(1, "মাস্টার কী প্রদান করুন।").max(200),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "দুটি পাসওয়ার্ড মেলেনি।",
  });

export const adminVerifyTotpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "অথেনটিকেটর অ্যাপের ৬-অঙ্কের কোড দিন।"),
});

export function getRequestClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = request.headers.get("x-forwarded-for");
  const firstHop = forwarded?.split(",")[0]?.trim();
  return firstHop || "unknown";
}

export function verifySameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (fetchSite === "cross-site") {
    return false;
  }

  const originHeader = request.headers.get("origin")?.trim();
  if (!originHeader) {
    // Non-browser curl/API tools may omit Origin when calling explicitly, unless Sec-Fetch-Site triggered above.
    // Enforce Origin match whenever a browser sends one.
    return fetchSite !== "same-site";
  }

  const allowedOrigins = new Set<string>();
  const siteUrl = process.env.SITE_URL?.trim();
  if (siteUrl) {
    try {
      const parsed = new URL(siteUrl);
      allowedOrigins.add(parsed.origin);
      if (parsed.hostname.startsWith("www.")) {
        allowedOrigins.add(`${parsed.protocol}//${parsed.hostname.slice(4)}${parsed.port ? `:${parsed.port}` : ""}`);
      } else if (!parsed.hostname.includes("localhost") && !parsed.hostname.startsWith("127.")) {
        allowedOrigins.add(`${parsed.protocol}//www.${parsed.hostname}${parsed.port ? `:${parsed.port}` : ""}`);
      }
    } catch {
      // Ignore malformed env
    }
  }

  const host = request.headers.get("host")?.trim();
  if (host) {
    const proto =
      request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
      (siteUrl?.startsWith("https://") ? "https" : "http");
    allowedOrigins.add(`${proto}://${host}`);
  }

  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:3000");
    allowedOrigins.add("http://127.0.0.1:3000");
  }

  try {
    return allowedOrigins.has(new URL(originHeader).origin);
  } catch {
    return false;
  }
}

export function verifyAdminMasterKey(
  providedKey: string,
  expectedKey = process.env.ADMIN_MASTER_KEY
): { configured: boolean; valid: boolean } {
  const expected = expectedKey?.trim() ?? "";
  if (expected.length < 12) {
    return { configured: false, valid: false };
  }

  const provided = providedKey.trim();
  if (!provided) {
    return { configured: true, valid: false };
  }

  const providedDigest = crypto.createHash("sha256").update(provided, "utf8").digest();
  const expectedDigest = crypto.createHash("sha256").update(expected, "utf8").digest();
  return {
    configured: true,
    valid: crypto.timingSafeEqual(providedDigest, expectedDigest),
  };
}

export function applyNoStoreSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.headers.set("Pragma", "no-cache");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export function forwardAuthCookies(from: Response, to: NextResponse): void {
  const headersWithGetSetCookie = from.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const cookies =
    typeof headersWithGetSetCookie.getSetCookie === "function"
      ? headersWithGetSetCookie.getSetCookie()
      : (() => {
          const single = from.headers.get("set-cookie");
          return single ? [single] : [];
        })();

  for (const cookie of cookies) {
    to.headers.append("set-cookie", cookie);
  }
}

export function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
