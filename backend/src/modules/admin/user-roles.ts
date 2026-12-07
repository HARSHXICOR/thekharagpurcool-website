/**
 * Platform roles (users.default_role) and the rules for who may change whose role or status.
 * Organisation roles (org_owner, org_admin, ...) are separate and not handled here.
 */
export const USER_ROLES = [
  'super_admin',
  'admin',
  'content_manager',
  'account_manager',
  'analyst',
  'client_user',
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['active', 'suspended'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Everyone except clients. */
export const STAFF_ROLES: readonly UserRole[] = USER_ROLES.filter((role) => role !== 'client_user');

/** Roles that can open the user management page at all. */
export const USER_MANAGER_ROLES: readonly UserRole[] = ['super_admin', 'admin'];

/** Only super admins may grant, change or remove these. */
const PRIVILEGED_ROLES: readonly string[] = ['super_admin', 'admin'];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

export type Actor = { id: string; defaultRole: string };
export type Target = { id: string; defaultRole: string; status: string };

/**
 * Why `actor` may not manage `target` at all, or null when they may.
 * Nobody manages themselves; admins cannot manage admins or super admins.
 */
export function manageDenialReason(actor: Actor, target: Target): string | null {
  if (actor.id === target.id) {
    return 'You cannot change your own role or status. Ask another super admin.';
  }
  if (actor.defaultRole === 'super_admin') return null;
  if (actor.defaultRole === 'admin') {
    return PRIVILEGED_ROLES.includes(target.defaultRole)
      ? 'Only a super admin can change admins and super admins.'
      : null;
  }
  return 'You do not have permission to manage users.';
}

/** Why `actor` may not give anyone `role`, or null when they may. */
export function assignDenialReason(actor: Actor, role: UserRole): string | null {
  if (actor.defaultRole === 'super_admin') return null;
  if (actor.defaultRole === 'admin' && !PRIVILEGED_ROLES.includes(role)) return null;
  return 'Only a super admin can make someone an admin or super admin.';
}

/** Roles `actor` may hand out, for the UI. */
export function assignableRoles(actor: Actor): UserRole[] {
  return USER_ROLES.filter((role) => assignDenialReason(actor, role) === null);
}

/**
 * True when the change would leave no active super admin: demoting or suspending the
 * last one. `activeSuperAdmins` counts active super admins before the change.
 */
export function removesLastSuperAdmin(
  target: Target,
  change: { role?: UserRole; status?: UserStatus },
  activeSuperAdmins: number,
) {
  const targetCounts = target.defaultRole === 'super_admin' && target.status === 'active';
  if (!targetCounts) return false;
  const staysSuperAdmin = (change.role ?? target.defaultRole) === 'super_admin';
  const staysActive = (change.status ?? target.status) === 'active';
  return !(staysSuperAdmin && staysActive) && activeSuperAdmins <= 1;
}
