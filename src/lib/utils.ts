import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generates an RFC4122 v4 UUID that works cleanly across both HTTPS and plain HTTP contexts
 * (where `crypto.randomUUID` is unavailable in some browsers).
 */
export function safeUuidV4(): string {
  const gCrypto = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (gCrypto && typeof gCrypto.randomUUID === "function") {
    return gCrypto.randomUUID();
  }
  if (gCrypto && typeof gCrypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    gCrypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Extracts a concise, readable error summary from Drizzle/pg errors without
 * dumping full SQL query ASTs or multi-line stack traces when PostgreSQL is offline.
 */
export function formatDbUnavailableMessage(err: unknown): string {
  if (err && typeof err === "object") {
    const record = err as { cause?: unknown; message?: unknown; code?: unknown };
    if (record.cause && typeof record.cause === "object") {
      const causeMsg = (record.cause as { message?: unknown }).message;
      if (typeof causeMsg === "string" && causeMsg.trim()) {
        return causeMsg.trim();
      }
      const causeCode = (record.cause as { code?: unknown }).code;
      if (typeof causeCode === "string" && causeCode.trim()) {
        return causeCode.trim();
      }
    }
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message.split("\n")[0].trim();
    }
  }
  return String(err);
}
