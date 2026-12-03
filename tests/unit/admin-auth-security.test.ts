import { describe, expect, it } from "vitest";
import {
  adminLoginSchema,
  adminRegisterSchema,
  verifyAdminMasterKey,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";
import {
  checkStrictRateLimit,
  clearAuthFailures,
  getAuthLockoutSeconds,
  recordAuthFailure,
} from "@/server/redis/rate-limit";

describe("admin auth security controls", () => {
  it("fails closed when ADMIN_MASTER_KEY is missing or too short", () => {
    expect(verifyAdminMasterKey("SkayMax#MasterKey2026", "")).toEqual({
      configured: false,
      valid: false,
    });
    expect(verifyAdminMasterKey("short", "short")).toEqual({
      configured: false,
      valid: false,
    });
  });

  it("validates matching and mismatched master keys safely", () => {
    const expected = "SkayMax#MasterKey2026";
    expect(verifyAdminMasterKey("SkayMax#MasterKey2026", expected)).toEqual({
      configured: true,
      valid: true,
    });
    expect(verifyAdminMasterKey("SkayMax#MasterKey2027", expected)).toEqual({
      configured: true,
      valid: false,
    });
    expect(verifyAdminMasterKey("", expected)).toEqual({
      configured: true,
      valid: false,
    });
  });

  it("enforces strong password and Bangladesh phone normalization on admin register", () => {
    const weak = adminRegisterSchema.safeParse({
      name: "Admin User",
      email: "Admin@SkayMax.com",
      phone: "01886-444620",
      password: "onlyletters",
      confirmPassword: "onlyletters",
      masterKey: "SkayMax#MasterKey2026",
    });
    expect(weak.success).toBe(false);

    const mismatch = adminRegisterSchema.safeParse({
      name: "Admin User",
      email: "Admin@SkayMax.com",
      phone: "01886-444620",
      password: "Password123",
      confirmPassword: "Password124",
      masterKey: "SkayMax#MasterKey2026",
    });
    expect(mismatch.success).toBe(false);

    const valid = adminRegisterSchema.safeParse({
      name: " মাহাফুজুর রহমান ",
      email: " Admin@SkayMax.com ",
      phone: "+880 1886-444620",
      password: "Password123",
      confirmPassword: "Password123",
      masterKey: "SkayMax#MasterKey2026",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("admin@skaymax.com");
      expect(valid.data.phone).toBe("01886444620");
    }

    const loginOk = adminLoginSchema.safeParse({
      email: " ADMIN@SKAYMAX.LOCAL ",
      password: "SkayMax!Admin2026",
    });
    expect(loginOk.success).toBe(true);
    if (loginOk.success) {
      expect(loginOk.data.email).toBe("admin@skaymax.local");
    }
  });

  it("blocks cross-site and untrusted origins", () => {
    const crossSite = new Request("http://localhost:3000/api/admin/auth/login", {
      method: "POST",
      headers: {
        "sec-fetch-site": "cross-site",
        origin: "https://evil.example",
      },
    });
    expect(verifySameOriginRequest(crossSite)).toBe(false);

    const evilOrigin = new Request("http://localhost:3000/api/admin/auth/login", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://attacker.example",
      },
    });
    expect(verifySameOriginRequest(evilOrigin)).toBe(false);

    const sameOrigin = new Request("http://localhost:3000/api/admin/auth/login", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(verifySameOriginRequest(sameOrigin)).toBe(true);
  });

  it("enforces strict rate limits and brute-force lockouts even without Redis", async () => {
    const origRedis = process.env.REDIS_URL;
    delete process.env.REDIS_URL;

    try {
      const id = `test-ip-${Date.now()}`;
      const r1 = await checkStrictRateLimit("test-admin-rl", id, 2, 60);
      const r2 = await checkStrictRateLimit("test-admin-rl", id, 2, 60);
      const r3 = await checkStrictRateLimit("test-admin-rl", id, 2, 60);

      expect(r1.allowed).toBe(true);
      expect(r2.allowed).toBe(true);
      expect(r3.allowed).toBe(false);
      expect(r3.retryAfterSeconds).toBeGreaterThan(0);

      const scope = `test-lock-${Date.now()}`;
      const f1 = await recordAuthFailure(scope, "user@test.com", 2, 300, 120);
      expect(f1.locked).toBe(false);

      const f2 = await recordAuthFailure(scope, "user@test.com", 2, 300, 120);
      expect(f2.locked).toBe(true);
      expect(await getAuthLockoutSeconds(scope, "user@test.com")).toBeGreaterThan(0);

      await clearAuthFailures(scope, "user@test.com");
      expect(await getAuthLockoutSeconds(scope, "user@test.com")).toBe(0);
    } finally {
      if (origRedis !== undefined) {
        process.env.REDIS_URL = origRedis;
      }
    }
  });
});
