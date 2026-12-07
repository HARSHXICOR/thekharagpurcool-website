import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  type Actor,
  STAFF_ROLES,
  type UserRole,
  type UserStatus,
  assignDenialReason,
  assignableRoles,
  manageDenialReason,
  removesLastSuperAdmin,
} from './user-roles';
import type { ListUsersQueryDto } from './dto/user-admin.dto';

/** Fields the user management page may see. Never secrets or token data. */
const USER_LIST_SELECT = {
  id: true,
  email: true,
  fullName: true,
  avatarUrl: true,
  defaultRole: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  passwordHash: true, // only to report "has a password"; stripped below
  googleSub: true, // only to report "uses Google"; stripped below
} satisfies Prisma.UserSelect;

type ListedUser = Prisma.UserGetPayload<{ select: typeof USER_LIST_SELECT }>;

/** Serialises role and status changes so two admins cannot both remove the last super admin. */
const USER_ADMIN_LOCK_KEY = 'user-admin-role-status';

export type RequestMeta = { ip?: string; userAgent?: string };

@Injectable()
export class UserAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers(actor: Actor, query: ListUsersQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const search = query.search?.trim();

    const where: Prisma.UserWhereInput = { deletedAt: null };
    if (query.group === 'staff') where.defaultRole = { in: [...STAFF_ROLES] };
    if (query.group === 'clients') where.defaultRole = 'client_user';
    if (query.status) where.status = query.status;
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { fullName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const base: Prisma.UserWhereInput = { deletedAt: null };
    const [total, users, staff, clients, suspended] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        select: USER_LIST_SELECT,
        // Most recently active first; people who never logged in last.
        orderBy: [{ lastLoginAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where: { ...base, defaultRole: { in: [...STAFF_ROLES] } } }),
      this.prisma.user.count({ where: { ...base, defaultRole: 'client_user' } }),
      this.prisma.user.count({ where: { ...base, status: 'suspended' } }),
    ]);

    return {
      data: users.map((user) => this.present(actor, user)),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      counts: { staff, clients, suspended },
      assignableRoles: assignableRoles(actor),
    };
  }

  changeRole(actor: Actor, targetId: string, role: UserRole, meta: RequestMeta) {
    return this.applyChange(actor, targetId, { role }, meta);
  }

  changeStatus(actor: Actor, targetId: string, status: UserStatus, meta: RequestMeta) {
    return this.applyChange(actor, targetId, { status }, meta);
  }

  /**
   * One code path for role and status changes: permission checks, the last-super-admin
   * guard, signing the user out everywhere, and the audit log, all in one locked transaction.
   */
  private async applyChange(
    actor: Actor,
    targetId: string,
    change: { role?: UserRole; status?: UserStatus },
    meta: RequestMeta,
  ) {
    if (change.role) {
      const denied = assignDenialReason(actor, change.role);
      if (denied) throw new ForbiddenException(denied);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${USER_ADMIN_LOCK_KEY}))`;

      const target = await tx.user.findFirst({
        where: { id: targetId, deletedAt: null },
        select: USER_LIST_SELECT,
      });
      if (!target) throw new NotFoundException('User not found.');

      const denied = manageDenialReason(actor, target);
      if (denied) throw new ForbiddenException(denied);

      const roleChanges = change.role !== undefined && change.role !== target.defaultRole;
      const statusChanges = change.status !== undefined && change.status !== target.status;
      if (!roleChanges && !statusChanges) return target; // nothing to do, nothing to log

      const activeSuperAdmins = await tx.user.count({
        where: { defaultRole: 'super_admin', status: 'active', deletedAt: null },
      });
      if (removesLastSuperAdmin(target, change, activeSuperAdmins)) {
        throw new ConflictException('This is the last active super admin. Make someone else a super admin first.');
      }

      const before = roleChanges ? { role: target.defaultRole } : { status: target.status };
      const user = await tx.user.update({
        where: { id: target.id },
        data: {
          ...(roleChanges ? { defaultRole: change.role } : {}),
          ...(statusChanges ? { status: change.status } : {}),
        },
        select: USER_LIST_SELECT,
      });

      // Sign them out everywhere so the change applies to every device straight away.
      const now = new Date();
      await tx.session.updateMany({ where: { userId: target.id, revokedAt: null }, data: { revokedAt: now } });
      await tx.refreshToken.updateMany({ where: { userId: target.id, revokedAt: null }, data: { revokedAt: now } });

      await tx.auditLog.create({
        data: {
          actorUserId: actor.id,
          entityType: 'user',
          entityId: target.id,
          action: roleChanges ? 'user.role_changed' : change.status === 'suspended' ? 'user.suspended' : 'user.reactivated',
          before,
          after: roleChanges ? { role: change.role } : { status: change.status },
          ip: meta.ip?.slice(0, 45),
          userAgent: meta.userAgent?.slice(0, 500),
        },
      });

      return user;
    });

    return this.present(actor, updated);
  }

  private present(actor: Actor, user: ListedUser) {
    const { passwordHash, googleSub, ...rest } = user;
    const denied = manageDenialReason(actor, user);
    return {
      ...rest,
      signIn: { password: Boolean(passwordHash), google: Boolean(googleSub) },
      isSelf: user.id === actor.id,
      canManage: denied === null,
      manageBlockedReason: denied,
    };
  }
}
