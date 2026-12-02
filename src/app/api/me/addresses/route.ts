import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { addresses, db } from "@/server/db";
import {
  CUSTOMER_SESSION_COOKIE,
  getCustomerFromSessionCookie,
} from "@/server/services/otp";

const saveAddressSchema = z.object({
  line: z.string().trim().min(5, "পূর্ণ ঠিকানা লিখুন।").max(400),
  district: z.string().trim().min(2).max(80),
});

export async function POST(request: NextRequest) {
  const customer = await getCustomerFromSessionCookie();
  if (!customer) {
    return NextResponse.json({ error: "লগইন প্রয়োজন।" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = saveAddressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "সঠিক ঠিকানা দিন।" },
      { status: 400 }
    );
  }

  await db
    .update(addresses)
    .set({ isDefault: false })
    .where(eq(addresses.userId, customer.id));

  const [created] = await db
    .insert(addresses)
    .values({
      userId: customer.id,
      line: parsed.data.line,
      district: parsed.data.district,
      isDefault: true,
    })
    .returning();

  return NextResponse.json({ address: created }, { status: 201 });
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(CUSTOMER_SESSION_COOKIE);
  return response;
}
