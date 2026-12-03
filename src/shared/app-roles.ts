export const FULL_ACCESS_ROLES = ["SUPER_ADMIN", "TENANT_ADMIN"];

export function isFullAccessRoleId(id?: string | null): boolean {
  const value = String(id ?? "").trim().toUpperCase();
  return value !== "" && FULL_ACCESS_ROLES.some((role) => value.includes(role));
}
