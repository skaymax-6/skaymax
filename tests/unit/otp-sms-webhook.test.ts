import crypto from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  hashOtpCode,
  isPhoneOtpEnabled,
  OtpError,
  requestPhoneOtp,
  signSessionToken,
  verifyPhoneOtpAndCreateSession,
  verifySignedSessionToken,
} from "@/server/services/otp";
import { ConsoleSmsProvider, getSmsProvider, HttpSmsProvider } from "@/server/services/sms";
import {
  mapProviderStatusToOrderStatus,
  verifyWebhookHmacSignature,
} from "@/server/services/webhook";

describe("Phase 5: gated OTP, session signing, SMS provider, and webhook verification", () => {
  const origOtpFlag = process.env.ENABLE_PHONE_OTP;
  const origSecret = process.env.AUTH_SECRET;

  afterEach(() => {
    process.env.ENABLE_PHONE_OTP = origOtpFlag;
    process.env.AUTH_SECRET = origSecret;
  });

  it("keeps Phone OTP disabled when ENABLE_PHONE_OTP is false or unset", async () => {
    process.env.ENABLE_PHONE_OTP = "false";
    expect(isPhoneOtpEnabled()).toBe(false);

    await expect(requestPhoneOtp("01886444620")).rejects.toThrow(OtpError);
    await expect(verifyPhoneOtpAndCreateSession("01886444620", "123456")).rejects.toMatchObject({
      code: "OTP_DISABLED",
      statusCode: 403,
    });
  });

  it("hashes OTP codes and signs/verifies customer session cookies securely", () => {
    process.env.AUTH_SECRET = "test-secret-key-with-plenty-of-length";

    const h1 = hashOtpCode("01886444620", "123456");
    const h2 = hashOtpCode("01886444620", "123456");
    const h3 = hashOtpCode("01886444620", "654321");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);

    const signed = signSessionToken("tok_abc123");
    expect(verifySignedSessionToken(signed)).toBe("tok_abc123");
    expect(verifySignedSessionToken(`${signed}tampered`)).toBeNull();
  });

  it("delivers messages through ConsoleSmsProvider", async () => {
    const sms = new ConsoleSmsProvider();
    const res = await sms.send({ to: "01886444620", body: "SkayMax test" });
    expect(res.accepted).toBe(true);
    expect(res.provider).toBe("console");
  });

  it("uses console SMS unless SMS_PROVIDER=custom", () => {
    const orig = process.env.SMS_PROVIDER;
    process.env.SMS_PROVIDER = "console";
    expect(getSmsProvider().name).toBe("console");
    process.env.SMS_PROVIDER = orig;
  });

  it("posts to the configured HTTP SMS gateway", async () => {
    const fetchMock = (async () =>
      new Response("ok", { status: 200, headers: { "x-message-id": "gw-1" } })) as typeof fetch;
    const sms = new HttpSmsProvider(fetchMock, {
      SMS_API_URL: "https://sms.example.test/send",
      SMS_API_KEY: "test-key",
      SMS_SENDER: "SkayMax",
    });
    const res = await sms.send({ to: "01886444620", body: "SkayMax test" });
    expect(res).toEqual({ provider: "custom", messageId: "gw-1", accepted: true });
  });

  it("rejects custom SMS when URL or key is missing", async () => {
    const sms = new HttpSmsProvider(fetch, {});
    await expect(sms.send({ to: "01886444620", body: "x" })).rejects.toThrow(/SMS_API_URL/);
  });

  it("verifies HMAC-SHA256 webhook signatures and maps courier statuses", () => {
    const body = JSON.stringify({ orderNo: 42, status: "delivered" });
    const secret = "webhook-secret-xyz";
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");

    expect(verifyWebhookHmacSignature(body, sig, secret)).toBe(true);
    expect(verifyWebhookHmacSignature(body, `sha256=${sig}`, secret)).toBe(true);
    expect(verifyWebhookHmacSignature(body, "bad-signature", secret)).toBe(false);
    expect(verifyWebhookHmacSignature(body, null, secret)).toBe(false);

    expect(mapProviderStatusToOrderStatus("in_transit")).toBe("shipped");
    expect(mapProviderStatusToOrderStatus("delivered")).toBe("delivered");
    expect(mapProviderStatusToOrderStatus("return")).toBe("returned");
    expect(mapProviderStatusToOrderStatus("unknown_status")).toBeNull();
  });
});
