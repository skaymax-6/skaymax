import { describe, expect, it } from "vitest";
import {
  authErrorResponse,
  AuthGuardError,
  hasAdminOrStaffRole,
  isAdminRole,
  requiresTwoFactorSetup,
} from "@/features/auth/server";

describe("admin & staff RBAC and 2FA enforcement helpers", () => {
  it("allows only admin and staff roles for admin panel access", () => {
    expect(hasAdminOrStaffRole("admin")).toBe(true);
    expect(hasAdminOrStaffRole("staff")).toBe(true);
    expect(hasAdminOrStaffRole("customer")).toBe(false);
    expect(hasAdminOrStaffRole(null)).toBe(false);
    expect(hasAdminOrStaffRole(undefined)).toBe(false);
  });

  it("restricts admin-only actions to admin role", () => {
    expect(isAdminRole("admin")).toBe(true);
    expect(isAdminRole("staff")).toBe(false);
    expect(isAdminRole("customer")).toBe(false);
  });

  it("flags admins without 2FA enabled for mandatory setup", () => {
    expect(requiresTwoFactorSetup({ role: "admin", twoFactorEnabled: false })).toBe(true);
    expect(requiresTwoFactorSetup({ role: "admin", twoFactorEnabled: true })).toBe(false);
    expect(requiresTwoFactorSetup({ role: "staff", twoFactorEnabled: false })).toBe(false);
  });

  it("maps AuthGuardError to 401/403 HTTP responses", () => {
    const res401 = authErrorResponse(new AuthGuardError(401, "Login required"));
    expect(res401?.status).toBe(401);

    const res403 = authErrorResponse(new AuthGuardError(403, "Forbidden"));
    expect(res403?.status).toBe(403);

    expect(authErrorResponse(new Error("other"))).toBeNull();
  });
});
