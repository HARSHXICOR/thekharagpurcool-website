import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  assignDenialReason,
  assignableRoles,
  isUserRole,
  manageDenialReason,
  removesLastSuperAdmin,
} from './user-roles';
import { UserAdminService } from './user-admin.service';

const superAdmin = { id: 'sa', defaultRole: 'super_admin' };
const admin = { id: 'ad', defaultRole: 'admin' };
const user = (id: string, defaultRole: string, status = 'active') => ({ id, defaultRole, status });

describe('user role rules', () => {
  it('knows the valid roles', () => {
    expect(isUserRole('content_manager')).toBe(true);
    expect(isUserRole('owner')).toBe(false);
    expect(isUserRole(undefined)).toBe(false);
  });

  it('never lets anyone manage themselves', () => {
    expect(manageDenialReason(superAdmin, user('sa', 'super_admin'))).toMatch(/your own/);
    expect(manageDenialReason(admin, user('ad', 'admin'))).toMatch(/your own/);
  });

  it('lets super admins manage anyone else', () => {
    for (const role of ['super_admin', 'admin', 'content_manager', 'client_user']) {
      expect(manageDenialReason(superAdmin, user('x', role))).toBeNull();
    }
  });

  it('lets admins manage only non-admin roles', () => {
    expect(manageDenialReason(admin, user('x', 'content_manager'))).toBeNull();
    expect(manageDenialReason(admin, user('x', 'client_user'))).toBeNull();
    expect(manageDenialReason(admin, user('x', 'admin'))).toMatch(/super admin/);
    expect(manageDenialReason(admin, user('x', 'super_admin'))).toMatch(/super admin/);
  });

  it('refuses other roles entirely', () => {
    expect(manageDenialReason({ id: 'c', defaultRole: 'content_manager' }, user('x', 'client_user'))).toMatch(/permission/);
  });

  it('lets only super admins grant admin and super admin', () => {
    expect(assignDenialReason(superAdmin, 'super_admin')).toBeNull();
    expect(assignDenialReason(admin, 'admin')).toMatch(/super admin/);
    expect(assignDenialReason(admin, 'super_admin')).toMatch(/super admin/);
    expect(assignDenialReason(admin, 'account_manager')).toBeNull();
    expect(assignableRoles(admin)).toEqual(['content_manager', 'account_manager', 'analyst', 'client_user']);
    expect(assignableRoles(superAdmin)).toHaveLength(6);
  });

  it('detects removing the last active super admin', () => {
    const last = user('x', 'super_admin');
    expect(removesLastSuperAdmin(last, { role: 'admin' }, 1)).toBe(true);
    expect(removesLastSuperAdmin(last, { status: 'suspended' }, 1)).toBe(true);
    expect(removesLastSuperAdmin(last, { role: 'admin' }, 2)).toBe(false);
    expect(removesLastSuperAdmin(last, { role: 'super_admin' }, 1)).toBe(false);
    expect(removesLastSuperAdmin(user('x', 'super_admin', 'suspended'), { role: 'admin' }, 1)).toBe(false);
    expect(removesLastSuperAdmin(user('x', 'admin'), { status: 'suspended' }, 1)).toBe(false);
  });
});

describe('UserAdminService', () => {
  type Row = Record<string, any>;

  function makeService(rows: Row[]) {
    const audit: Row[] = [];
    const sessionsRevoked: string[] = [];
    const tx = {
      $executeRaw: jest.fn(async () => 1),
      user: {
        findFirst: jest.fn(async ({ where }: any) => rows.find((r) => r.id === where.id && !r.deletedAt) ?? null),
        count: jest.fn(
          async ({ where }: any) =>
            rows.filter((r) => r.defaultRole === where.defaultRole && r.status === where.status && !r.deletedAt).length,
        ),
        update: jest.fn(async ({ where, data }: any) => Object.assign(rows.find((r) => r.id === where.id)!, data)),
      },
      session: { updateMany: jest.fn(async ({ where }: any) => (sessionsRevoked.push(where.userId), { count: 1 })) },
      refreshToken: { updateMany: jest.fn(async () => ({ count: 1 })) },
      auditLog: { create: jest.fn(async ({ data }: any) => (audit.push(data), data)) },
    };
    const prisma = { $transaction: jest.fn(async (fn: any) => fn(tx)) };
    return { service: new UserAdminService(prisma as any), tx, audit, sessionsRevoked };
  }

  const people = (): Row[] => [
    { id: 'sa', email: 'sa@x.in', defaultRole: 'super_admin', status: 'active', passwordHash: 'h', googleSub: null },
    { id: 'ad', email: 'ad@x.in', defaultRole: 'admin', status: 'active', passwordHash: 'h', googleSub: null },
    { id: 'cl', email: 'cl@gmail.com', defaultRole: 'client_user', status: 'active', passwordHash: null, googleSub: 'g' },
  ];
  const meta = { ip: '1.2.3.4', userAgent: 'jest' };

  it('promotes a client, signs them out everywhere and writes the audit log', async () => {
    const rows = people();
    const { service, audit, sessionsRevoked, tx } = makeService(rows);
    const result = await service.changeRole(superAdmin, 'cl', 'content_manager', meta);

    expect(tx.$executeRaw).toHaveBeenCalled(); // took the lock
    expect(rows[2].defaultRole).toBe('content_manager');
    expect(sessionsRevoked).toEqual(['cl']);
    expect(tx.refreshToken.updateMany).toHaveBeenCalled();
    expect(audit[0]).toMatchObject({
      actorUserId: 'sa',
      entityType: 'user',
      entityId: 'cl',
      action: 'user.role_changed',
      before: { role: 'client_user' },
      after: { role: 'content_manager' },
      ip: '1.2.3.4',
    });
    expect(result).toMatchObject({ signIn: { password: false, google: true }, canManage: true });
    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('googleSub');
  });

  it('does nothing and logs nothing when the role is unchanged', async () => {
    const { service, audit, sessionsRevoked } = makeService(people());
    await service.changeRole(superAdmin, 'cl', 'client_user', meta);
    expect(audit).toHaveLength(0);
    expect(sessionsRevoked).toHaveLength(0);
  });

  it('stops admins granting admin, before touching the database', async () => {
    const { service, tx } = makeService(people());
    await expect(service.changeRole(admin, 'cl', 'admin', meta)).rejects.toBeInstanceOf(ForbiddenException);
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it('stops admins changing or suspending a super admin', async () => {
    const { service, tx } = makeService(people());
    await expect(service.changeRole(admin, 'sa', 'client_user', meta)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.changeStatus(admin, 'sa', 'suspended', meta)).rejects.toBeInstanceOf(ForbiddenException);
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it('stops anyone changing themselves', async () => {
    const { service } = makeService(people());
    await expect(service.changeRole(superAdmin, 'sa', 'admin', meta)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('refuses to demote or suspend the last active super admin', async () => {
    const rows = [...people(), { id: 'sa2', email: 's2@x.in', defaultRole: 'super_admin', status: 'active' }];
    rows[0].status = 'suspended'; // only sa2 is an active super admin now
    const { service } = makeService(rows);
    await expect(service.changeRole({ id: 'sa', defaultRole: 'super_admin' }, 'sa2', 'admin', meta)).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(
      service.changeStatus({ id: 'sa', defaultRole: 'super_admin' }, 'sa2', 'suspended', meta),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(rows[3]).toMatchObject({ defaultRole: 'super_admin', status: 'active' });
  });

  it('suspends and reactivates, logging each', async () => {
    const rows = people();
    const { service, audit } = makeService(rows);
    await service.changeStatus(admin, 'cl', 'suspended', meta);
    expect(rows[2].status).toBe('suspended');
    await service.changeStatus(admin, 'cl', 'active', meta);
    expect(audit.map((a) => a.action)).toEqual(['user.suspended', 'user.reactivated']);
  });

  it('404s for unknown or deleted users', async () => {
    const rows = [...people(), { id: 'gone', defaultRole: 'client_user', status: 'active', deletedAt: new Date() }];
    const { service } = makeService(rows);
    await expect(service.changeRole(superAdmin, 'nope', 'analyst', meta)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.changeRole(superAdmin, 'gone', 'analyst', meta)).rejects.toBeInstanceOf(NotFoundException);
  });
});
