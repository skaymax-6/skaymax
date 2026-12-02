import { headers } from "next/headers";
import { NextResponse } from "next/server";
import type { UserRole } from "@/lib/config/business";
import { getAuth } from "@/server/auth";

export interface AuthenticatedActor {
  id: string;
  name: string | null;
  email: string | null;
  phone: string;
  role: UserRole;
  twoFactorEnabled: boolean;
}

export function hasAdminOrStaffRole(role: string | null | undefined): role is "admin" | "staff" {
  return role === "admin" || role === "staff";
}

export function isAdminRole(role: string | null | undefined): role is "admin" {
  return role === "admin";
}

export function requiresTwoFactorSetup(actor: Pick<AuthenticatedActor, "role" | "twoFactorEnabled">): boolean {
  return actor.role === "admin" && !actor.twoFactorEnabled;
}

export async function getServerAuthSession(): Promise<AuthenticatedActor | null> {
  try {
    const reqHeaders = await headers();
    const session = await getAuth().api.getSession({
      headers: reqHeaders,
    });
    if (!session?.user) return null;

    const u = session.user as Record<string, unknown>;
    const role = (typeof u.role === "string" ? u.role : "customer") as UserRole;
    return {
      id: String(u.id),
      name: typeof u.name === "string" ? u.name : null,
      email: typeof u.email === "string" ? u.email : null,
      phone: typeof u.phone === "string" ? u.phone : "",
      role,
      twoFactorEnabled: Boolean(u.twoFactorEnabled),
    };
  } catch {
    return null;
  }
}

export class AuthGuardError extends Error {
  constructor(
    public readonly statusCode: 401 | 403,
    message: string
  ) {
    super(message);
    this.name = "AuthGuardError";
  }
}

export async function requireStaffOrAdmin(options?: {
  requireAdmin?: boolean;
}): Promise<AuthenticatedActor> {
  const actor = await getServerAuthSession();
  if (!actor) {
    throw new AuthGuardError(401, "অনুমোদিত লগইন প্রয়োজন।");
  }

  if (options?.requireAdmin) {
    if (!isAdminRole(actor.role)) {
      throw new AuthGuardError(403, "শুধুমাত্র অ্যাডমিনের জন্য অনুমোদিত।");
    }
  } else if (!hasAdminOrStaffRole(actor.role)) {
    throw new AuthGuardError(403, "অ্যাডমিন বা স্টাফ অনুমতি প্রয়োজন।");
  }

  return actor;
}

export function authErrorResponse(err: unknown): NextResponse | null {
  if (err instanceof AuthGuardError) {
    return NextResponse.json({ error: err.message }, { status: err.statusCode });
  }
  return null;
}
