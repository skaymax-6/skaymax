import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildSteadfastOrderPayload,
  createSteadfastOrder,
  fetchSteadfastDeliveryStatus,
  isSteadfastConfigured,
  mapSteadfastDeliveryStatus,
  SteadfastError,
} from "@/server/services/steadfast";

describe("Steadfast Courier integration", () => {
  const origKey = process.env.STEADFAST_API_KEY;
  const origSecret = process.env.STEADFAST_SECRET_KEY;
  const origUrl = process.env.STEADFAST_BASE_URL;

  afterEach(() => {
    if (origKey !== undefined) process.env.STEADFAST_API_KEY = origKey;
    else delete process.env.STEADFAST_API_KEY;
    if (origSecret !== undefined) process.env.STEADFAST_SECRET_KEY = origSecret;
    else delete process.env.STEADFAST_SECRET_KEY;
    if (origUrl !== undefined) process.env.STEADFAST_BASE_URL = origUrl;
    else delete process.env.STEADFAST_BASE_URL;
  });

  it("builds normalized Steadfast order payload", () => {
    const payload = buildSteadfastOrderPayload({
      orderNo: 42,
      customerName: "মাহাফুজ",
      phone: "+8801886444620",
      address: "হাউজ ১২, রোড ৫",
      district: "ঢাকা",
      total: 2520,
      itemsSummary: "ব্ল্যাক পাঞ্জাবি (L) x1",
    });

    expect(payload).toEqual({
      invoice: "SKX-42",
      recipient_name: "মাহাফুজ",
      recipient_phone: "01886444620",
      recipient_address: "হাউজ ১২, রোড ৫, ঢাকা",
      cod_amount: 2520,
      note: "ব্ল্যাক পাঞ্জাবি (L) x1",
    });
  });

  it("fails cleanly when Steadfast credentials are missing", async () => {
    delete process.env.STEADFAST_API_KEY;
    delete process.env.STEADFAST_SECRET_KEY;
    expect(isSteadfastConfigured()).toBe(false);

    await expect(
      createSteadfastOrder({
        orderNo: 1,
        customerName: "Test",
        phone: "01886444620",
        address: "Dhaka",
        district: "ঢাকা",
        total: 2450,
        itemsSummary: "Test",
      })
    ).rejects.toMatchObject({
      name: "SteadfastError",
      code: "NOT_CONFIGURED",
      statusCode: 503,
    });
  });

  it("books a parcel with Packzy API and parses consignment tracking code", async () => {
    process.env.STEADFAST_API_KEY = "sf-test-key";
    process.env.STEADFAST_SECRET_KEY = "sf-test-secret";
    process.env.STEADFAST_BASE_URL = "https://portal.packzy.com/api/v1";

    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          status: 200,
          message: "Consignment has been created successfully.",
          consignment: {
            consignment_id: 1424107,
            invoice: "SKX-12",
            tracking_code: "15BADC64",
            status: "in_review",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    ) as unknown as typeof fetch;

    const result = await createSteadfastOrder(
      {
        orderNo: 12,
        customerName: "Rahim",
        phone: "01886444620",
        address: "Dhanmondi",
        district: "ঢাকা",
        total: 2500,
        itemsSummary: "Panjabi (L) x1",
      },
      mockFetch
    );

    expect(result).toEqual({
      consignmentId: "1424107",
      trackingCode: "15BADC64",
      courierStatus: "in_review",
    });
  });

  it("syncs live Steadfast delivery statuses and maps to order status", async () => {
    process.env.STEADFAST_API_KEY = "sf-test-key";
    process.env.STEADFAST_SECRET_KEY = "sf-test-secret";

    const mockFetch = vi.fn(async () =>
      new Response(JSON.stringify({ status: 200, delivery_status: "delivered" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    ) as unknown as typeof fetch;

    const status = await fetchSteadfastDeliveryStatus({ trackingCode: "15BADC64" }, mockFetch);
    expect(status).toEqual({
      courierStatus: "delivered",
      mappedOrderStatus: "delivered",
    });

    expect(mapSteadfastDeliveryStatus("in_review")).toBe("shipped");
    expect(mapSteadfastDeliveryStatus("cancelled_approval_pending")).toBe("cancelled");
    expect(mapSteadfastDeliveryStatus("partial_delivered")).toBe("delivered");
    expect(SteadfastError).toBeDefined();
  });
});
