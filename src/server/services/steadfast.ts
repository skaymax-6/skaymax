import type { OrderStatus } from "@/lib/config/business";

export class SteadfastError extends Error {
  constructor(
    public readonly code: "NOT_CONFIGURED" | "API_ERROR" | "INVALID_RESPONSE",
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "SteadfastError";
  }
}

export interface SteadfastCreateOrderInput {
  orderNo: number;
  customerName: string;
  phone: string;
  address: string;
  district: string;
  total: number;
  itemsSummary: string;
}

export interface SteadfastConsignmentResult {
  consignmentId: string;
  trackingCode: string;
  courierStatus: string;
}

function getSteadfastConfig() {
  const apiKey = process.env.STEADFAST_API_KEY?.trim() ?? "";
  const secretKey = process.env.STEADFAST_SECRET_KEY?.trim() ?? "";
  const baseUrl = (
    process.env.STEADFAST_BASE_URL?.trim() || "https://portal.packzy.com/api/v1"
  ).replace(/\/+$/, "");

  return { apiKey, secretKey, baseUrl };
}

export function isSteadfastConfigured(): boolean {
  const { apiKey, secretKey } = getSteadfastConfig();
  return apiKey.length > 0 && secretKey.length > 0;
}

export function buildSteadfastOrderPayload(input: SteadfastCreateOrderInput) {
  return {
    invoice: `SKX-${input.orderNo}`,
    recipient_name: input.customerName.trim().slice(0, 100),
    recipient_phone: input.phone.replace(/\D/g, "").slice(-11),
    recipient_address: `${input.address.trim()}, ${input.district.trim()}`.slice(0, 250),
    cod_amount: Math.max(0, Math.round(input.total)),
    note: input.itemsSummary.trim().slice(0, 500),
  };
}

export function mapSteadfastDeliveryStatus(rawStatus: string): OrderStatus | null {
  const s = rawStatus.trim().toLowerCase();
  if (
    s === "delivered" ||
    s === "delivered_approval_pending" ||
    s === "partial_delivered" ||
    s === "partial_delivered_approval_pending"
  ) {
    return "delivered";
  }
  if (s === "cancelled" || s === "cancelled_approval_pending") {
    return "cancelled";
  }
  if (s === "in_review" || s === "pending" || s === "hold") {
    return "shipped";
  }
  return null;
}

export async function createSteadfastOrder(
  input: SteadfastCreateOrderInput,
  fetchImpl: typeof fetch = fetch
): Promise<SteadfastConsignmentResult> {
  const { apiKey, secretKey, baseUrl } = getSteadfastConfig();
  if (!apiKey || !secretKey) {
    throw new SteadfastError(
      "NOT_CONFIGURED",
      503,
      "সার্ভারে STEADFAST_API_KEY ও STEADFAST_SECRET_KEY কনফিগার করা নেই (.env ফাইলে যুক্ত করুন)।"
    );
  }

  const payload = buildSteadfastOrderPayload(input);
  let res: Response;
  try {
    res = await fetchImpl(`${baseUrl}/create_order`, {
      method: "POST",
      headers: {
        "Api-Key": apiKey,
        "Secret-Key": secretKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });
  } catch (err) {
    throw new SteadfastError(
      "API_ERROR",
      502,
      `Steadfast সার্ভারে সংযোগ করা যায়নি: ${(err as Error).message}`
    );
  }

  const data = (await res.json().catch(() => null)) as {
    status?: number;
    message?: string;
    errors?: Record<string, string[]>;
    consignment?: {
      consignment_id?: number | string;
      tracking_code?: string;
      status?: string;
    };
  } | null;

  if (!res.ok || !data || data.status !== 200 || !data.consignment) {
    const firstFieldError = data?.errors
      ? Object.values(data.errors).flat()[0]
      : undefined;
    throw new SteadfastError(
      "API_ERROR",
      res.status >= 400 ? res.status : 502,
      firstFieldError ||
        data?.message ||
        "Steadfast কুরিয়ারে অর্ডার অ্যাসাইন করা যায়নি।"
    );
  }

  const consignmentId = String(data.consignment.consignment_id ?? "").trim();
  const trackingCode = String(data.consignment.tracking_code ?? "").trim();
  if (!consignmentId || !trackingCode) {
    throw new SteadfastError(
      "INVALID_RESPONSE",
      502,
      "Steadfast থেকে বৈধ Tracking Code পাওয়া যায়নি।"
    );
  }

  return {
    consignmentId,
    trackingCode,
    courierStatus: String(data.consignment.status ?? "in_review").trim() || "in_review",
  };
}

export async function fetchSteadfastDeliveryStatus(
  params: { trackingCode?: string | null; consignmentId?: string | null },
  fetchImpl: typeof fetch = fetch
): Promise<{ courierStatus: string; mappedOrderStatus: OrderStatus | null }> {
  const { apiKey, secretKey, baseUrl } = getSteadfastConfig();
  if (!apiKey || !secretKey) {
    throw new SteadfastError(
      "NOT_CONFIGURED",
      503,
      "সার্ভারে STEADFAST_API_KEY ও STEADFAST_SECRET_KEY কনফিগার করা নেই।"
    );
  }

  const path = params.trackingCode
    ? `/status_by_trackingcode/${encodeURIComponent(params.trackingCode)}`
    : params.consignmentId
      ? `/status_by_cid/${encodeURIComponent(params.consignmentId)}`
      : null;

  if (!path) {
    throw new SteadfastError("INVALID_RESPONSE", 400, "Tracking Code বা Consignment ID নেই।");
  }

  let res: Response;
  try {
    res = await fetchImpl(`${baseUrl}${path}`, {
      method: "GET",
      headers: {
        "Api-Key": apiKey,
        "Secret-Key": secretKey,
      },
      signal: AbortSignal.timeout(12000),
    });
  } catch (err) {
    throw new SteadfastError(
      "API_ERROR",
      502,
      `Steadfast স্ট্যাটাস যাচাই করা যায়নি: ${(err as Error).message}`
    );
  }

  const data = (await res.json().catch(() => null)) as {
    status?: number;
    delivery_status?: string;
    message?: string;
  } | null;

  if (!res.ok || !data || !data.delivery_status) {
    throw new SteadfastError(
      "API_ERROR",
      res.status >= 400 ? res.status : 502,
      data?.message ?? "Steadfast থেকে ডেলিভারি স্ট্যাটাস পাওয়া যায়নি।"
    );
  }

  const courierStatus = data.delivery_status.trim();
  return {
    courierStatus,
    mappedOrderStatus: mapSteadfastDeliveryStatus(courierStatus),
  };
}
