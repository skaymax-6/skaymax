import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

function createAuth() {
  const siteUrl = process.env.SITE_URL?.trim() || "http://localhost:3000";
  const isHttps = siteUrl.startsWith("https://");
  const trustedOrigins = Array.from(
    new Set([
      siteUrl,
      ...(isHttps ? [] : ["http://localhost:3000", "http://127.0.0.1:3000"]),
    ])
  );

  return betterAuth({
    appName: "SkayMax",
    baseURL: siteUrl,
    trustedOrigins,
    secret: process.env.AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
      usePlural: true,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 8,
    },
    user: {
      additionalFields: {
        phone: {
          type: "string",
          required: true,
          input: false,
        },
        role: {
          type: "string",
          required: true,
          defaultValue: "customer",
          input: false,
        },
      },
    },
    advanced: {
      database: {
        generateId: "uuid",
      },
      useSecureCookies: isHttps,
    },
    plugins: [
      twoFactor({
        issuer: "SkayMax",
      }),
      nextCookies(),
    ],
  });
}

const globalForAuth = globalThis as unknown as {
  betterAuthInstance?: ReturnType<typeof createAuth>;
};

export function getAuth() {
  if (!globalForAuth.betterAuthInstance) {
    globalForAuth.betterAuthInstance = createAuth();
  }
  return globalForAuth.betterAuthInstance;
}

export type AuthInstance = ReturnType<typeof createAuth>;
