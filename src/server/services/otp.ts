import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { getNotificationQueue } from "@/server/queue";
import { db, sessions, users } from "@/server/db";
import { getRedis, REDIS_KEYS, REDIS_TTL_SECONDS } from "@/server/redis";

const CUSTOMER_SESSION_COOKIE = "skaymax_customer_session";
const MAX_OTP_ATTEMPTS = 5;

export class OtpError extends Error {
  constructor(
    public readonly code:
      | "OTP_DISABLED"
      | "OTP_EXPIRED"
      | "OTP_TOO_MANY_ATTEMPTS"
      | "OTP_INVALID",
    public readonly statusCode: 400 | 403 | 429,
    message: string
  ) {
    super(message);
    this.name = "OtpError";
  }
}

export function isPhoneOtpEnabled(): boolean {
  return process.env.ENABLE_PHONE_OTP === "true";
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET must be set (min 16 characters).");
  }
  return secret;
}

export function hashOtpCode(phone: string, code: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${phone}:${code}`)
    .digest("hex");
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function signSessionToken(token: string): string {
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(token)
    .digest("base64url");
  return `${token}.${sig}`;
}

export function verifySignedSessionToken(signedValue: string): string | null {
  const dotIdx = signedValue.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  const token = signedValue.slice(0, dotIdx);
  const providedSig = signedValue.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(token)
    .digest("base64url");

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return token;
}

interface StoredOtpRecord {
  hash: string;
  attempts: number;
}

export async function requestPhoneOtp(phone: string): Promise<{ expiresInSeconds: number }> {
  if (!isPhoneOtpEnabled()) {
    throw new OtpError(
      "OTP_DISABLED",
      403,
      "ফোন OTP লগইন আপাতত বন্ধ আছে। গেস্ট চেকআউট ব্যবহার করে সহজেই অর্ডার করুন।"
    );
  }

  const code = generateSixDigitOtp();
  const record: StoredOtpRecord = {
    hash: hashOtpCode(phone, code),
    attempts: 0,
  };

  const redis = getRedis();
  await redis.set(
    REDIS_KEYS.otp(phone),
    JSON.stringify(record),
    "EX",
    REDIS_TTL_SECONDS.otp
  );

  const queue = getNotificationQueue();
  await queue.add("otp_sms", {
    type: "otp_sms",
    phone,
    code,
  });

  return { expiresInSeconds: REDIS_TTL_SECONDS.otp };
}

export async function verifyPhoneOtpAndCreateSession(
  phone: string,
  code: string,
  name?: string
): Promise<{
  user: { id: string; phone: string; name: string | null; role: string };
  signedCookieValue: string;
  expiresAt: Date;
}> {
  if (!isPhoneOtpEnabled()) {
    throw new OtpError(
      "OTP_DISABLED",
      403,
      "ফোন OTP লগইন আপাতত বন্ধ আছে। গেস্ট চেকআউট ব্যবহার করে সহজেই অর্ডার করুন।"
    );
  }

  const redis = getRedis();
  const key = REDIS_KEYS.otp(phone);
  const raw = await redis.get(key);
  if (!raw) {
    throw new OtpError("OTP_EXPIRED", 400, "OTP কোডের মেয়াদ শেষ হয়েছে বা পাওয়া যায়নি।");
  }

  const record = JSON.parse(raw) as StoredOtpRecord;
  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    await redis.del(key);
    throw new OtpError(
      "OTP_TOO_MANY_ATTEMPTS",
      429,
      "সর্বোচ্চ ৫ বার ভুল কোড দেওয়া হয়েছে। অনুগ্রহ করে নতুন OTP নিন।"
    );
  }

  const candidateHash = hashOtpCode(phone, code);
  const hashMatches = crypto.timingSafeEqual(
    Buffer.from(candidateHash, "hex"),
    Buffer.from(record.hash, "hex")
  );

  if (!hashMatches) {
    const nextAttempts = record.attempts + 1;
    const ttl = Math.max(1, await redis.ttl(key));
    await redis.set(
      key,
      JSON.stringify({ hash: record.hash, attempts: nextAttempts }),
      "EX",
      ttl
    );
    throw new OtpError("OTP_INVALID", 400, "OTP কোডটি সঠিক নয়।");
  }

  await redis.del(key);

  const sessionToken = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const userRow = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1);

    let user: typeof existing;
    if (existing) {
      const [updated] = await tx
        .update(users)
        .set({
          phoneVerified: true,
          ...(name && !existing.name ? { name } : {}),
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id))
        .returning();
      user = updated;
    } else {
      const [inserted] = await tx
        .insert(users)
        .values({
          phone,
          phoneVerified: true,
          name: name ?? null,
          role: "customer",
        })
        .returning();
      user = inserted;
    }

    await tx.insert(sessions).values({
      userId: user.id,
      token: sessionToken,
      expiresAt,
    });

    return user;
  });

  return {
    user: {
      id: userRow.id,
      phone: userRow.phone,
      name: userRow.name,
      role: userRow.role,
    },
    signedCookieValue: signSessionToken(sessionToken),
    expiresAt,
  };
}

export async function getCustomerFromSessionCookie(): Promise<{
  id: string;
  phone: string;
  name: string | null;
  role: string;
} | null> {
  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
    if (!rawCookie) return null;

    const token = verifySignedSessionToken(rawCookie);
    if (!token) return null;

    const [row] = await db
      .select({
        userId: users.id,
        phone: users.phone,
        name: users.name,
        role: users.role,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(eq(sessions.token, token))
      .limit(1);

    if (!row || row.expiresAt.getTime() <= Date.now()) {
      return null;
    }

    return {
      id: row.userId,
      phone: row.phone,
      name: row.name,
      role: row.role,
    };
  } catch {
    return null;
  }
}

export { CUSTOMER_SESSION_COOKIE };
