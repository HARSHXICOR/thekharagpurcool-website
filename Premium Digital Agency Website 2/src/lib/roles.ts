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
