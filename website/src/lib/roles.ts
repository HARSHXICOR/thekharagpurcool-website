/** Roles that may write, publish and delete blog posts. Mirrors the backend @Roles('admin') (+ super_admin). */
export const BLOG_ADMIN_ROLES = ["super_admin", "admin"] as const;

export function isBlogAdmin(role?: string | null): boolean {
  return !!role && (BLOG_ADMIN_ROLES as readonly string[]).includes(role);
}

/** Roles that may edit pricing plans, add-ons and FAQs. Mirrors the backend pricing @Roles. */
export const PRICING_EDITOR_ROLES = ["super_admin", "admin", "content_manager"] as const;

export function isPricingEditor(role?: string | null): boolean {
  return !!role && (PRICING_EDITOR_ROLES as readonly string[]).includes(role);
}

/** Platform roles, mirroring backend/src/modules/admin/user-roles.ts. */
export const USER_ROLES = ["super_admin", "admin", "content_manager", "account_manager", "analyst", "client_user"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  content_manager: "Content manager",
  account_manager: "Account manager",
  analyst: "Analyst",
  client_user: "Client",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  super_admin: "Everything, including making and removing admins.",
  admin: "Runs the site: blog, pricing, leads, campaigns, reviews, newsletter and team (not admins).",
  content_manager: "Edits pricing, plans, add-ons and FAQs.",
  account_manager: "Manages clients and campaigns, and sees the admin summary.",
  analyst: "Read-only access to campaign analytics.",
  client_user: "Their own dashboard, and can leave a review.",
};

export const roleLabel = (role?: string | null) =>
  (role && ROLE_LABELS[role as UserRole]) || role || "Unknown";

/** Roles that can open Team & users. Mirrors the backend @Roles('super_admin', 'admin'). */
export function isUserManager(role?: string | null): boolean {
  return role === "super_admin" || role === "admin";
}
