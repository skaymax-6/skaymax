import { describe, expect, it } from "vitest";
import {
  buildR2PublicUrl,
  buildR2SignedHeaders,
  getR2ConfigStatus,
  resolveR2Config,
} from "@/server/storage/r2";

describe("Cloudflare R2 storage & SigV4 signing", () => {
  it("resolves R2_* and STORAGE_* credentials cleanly and derives endpoint from accountId", () => {
    const cfg = resolveR2Config({
      NODE_ENV: "test",
      R2_ACCOUNT_ID: "abc123account",
      R2_ACCESS_KEY_ID: "test-access-key",
      R2_SECRET_ACCESS_KEY: "test-secret-key",
      R2_BUCKET_NAME: "skaymax-media",
      R2_PUBLIC_URL: "https://cdn.skaymax.com/",
    } as NodeJS.ProcessEnv);

    expect(cfg.endpoint).toBe("https://abc123account.r2.cloudflarestorage.com");
    expect(cfg.bucket).toBe("skaymax-media");
    expect(cfg.publicUrl).toBe("https://cdn.skaymax.com");

    const status = getR2ConfigStatus({
      NODE_ENV: "test",
      STORAGE_ACCESS_KEY: "legacy-key",
      STORAGE_SECRET_KEY: "legacy-secret",
      STORAGE_BUCKET: "legacy-bucket",
      STORAGE_ENDPOINT: "https://xyz.r2.cloudflarestorage.com/legacy-bucket/",
      STORAGE_PUBLIC_URL: "https://pub-xyz.r2.dev/",
    } as NodeJS.ProcessEnv);

    expect(status.configured).toBe(true);
    expect(status.endpointHost).toBe("xyz.r2.cloudflarestorage.com");
    expect(status.publicUrl).toBe("https://pub-xyz.r2.dev");
  });

  it("reports missing keys when R2 is incomplete", () => {
    const status = getR2ConfigStatus({ NODE_ENV: "test" } as NodeJS.ProcessEnv);
    expect(status.configured).toBe(false);
    expect(status.missingKeys.length).toBeGreaterThan(0);
  });

  it("builds valid AWS4-HMAC-SHA256 SigV4 PUT headers and CDN URL", () => {
    const cfg = {
      endpoint: "https://acct999.r2.cloudflarestorage.com",
      accessKeyId: "AKIDEXAMPLE",
      secretAccessKey: "SECRETEXAMPLEKEY",
      bucket: "skaymax-assets",
      publicUrl: "https://cdn.skaymax.com",
    };

    const signed = buildR2SignedHeaders({
      method: "PUT",
      cfg,
      objectKey: "uploads/2026/12/panjabi-1.webp",
      contentType: "image/webp",
      body: Buffer.from("webp-bytes"),
      now: new Date("2026-12-08T00:00:00.000Z"),
    });

    expect(signed.targetUrl).toBe(
      "https://acct999.r2.cloudflarestorage.com/skaymax-assets/uploads/2026/12/panjabi-1.webp"
    );
    expect(signed.headers["x-amz-date"]).toBe("20261208T000000Z");
    expect(signed.headers.Authorization).toMatch(
      /^AWS4-HMAC-SHA256 Credential=AKIDEXAMPLE\/20261208\/auto\/s3\/aws4_request, SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date, Signature=[a-f0-9]{64}$/
    );
    expect(buildR2PublicUrl("uploads/2026/12/panjabi-1.webp", cfg)).toBe(
      "https://cdn.skaymax.com/uploads/2026/12/panjabi-1.webp"
    );
  });
});
