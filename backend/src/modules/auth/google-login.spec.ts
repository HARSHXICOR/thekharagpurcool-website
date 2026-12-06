import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

type Row = Record<string, any>;

/** In-memory stand-in for the Prisma calls loginWithGoogle and issueSession make. */
function makePrisma(users: Row[]) {
  const findBy = (where: Row) =>
    users.find((u) => Object.entries(where).every(([k, v]) => u[k] === v)) ?? null;
  return {
    users,
    user: {
      findUnique: jest.fn(async ({ where }: any) => findBy(where)),
      update: jest.fn(async ({ where, data }: any) => {
        const u = findBy(where)!;
        Object.assign(u, data);
        return u;
      }),
      create: jest.fn(async ({ data }: any) => {
        const u = { id: `user-${users.length + 1}`, passwordHash: null, avatarUrl: null, emailVerifiedAt: null, ...data };
        users.push(u);
        return u;
      }),
    },
    session: { create: jest.fn(async () => ({ id: 'session-1' })) },
    refreshToken: { create: jest.fn(async () => ({})) },
  };
}

function makeService(users: Row[], payload: Row | Error) {
  const prisma = makePrisma(users);
  const jwt = { signAsync: jest.fn(async () => 'access-token'), sign: jest.fn(() => 'access-token') };
  const service = new AuthService(prisma as any, jwt as any);
  (service as any).googleClient = {
    verifyIdToken: jest.fn(async () => {
      if (payload instanceof Error) throw payload;
      return { getPayload: () => payload };
    }),
  };
  return { service, prisma };
}

const login = (service: AuthService) => service.loginWithGoogle('x'.repeat(40), '127.0.0.1', 'jest');

describe('AuthService.loginWithGoogle', () => {
  const original = process.env.GOOGLE_CLIENT_ID;
  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = 'test-client.apps.googleusercontent.com';
  });
  afterAll(() => {
    process.env.GOOGLE_CLIENT_ID = original;
  });

  it('refuses when Google sign-in is not configured', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    const { service } = makeService([], { sub: '1', email: 'a@gmail.com', email_verified: true });
    await expect(login(service)).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('rejects a token Google does not verify', async () => {
    const { service } = makeService([], new Error('bad signature'));
    await expect(login(service)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an unverified Google email', async () => {
    const { service } = makeService([], { sub: '1', email: 'a@gmail.com', email_verified: false });
    await expect(login(service)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('creates a verified client account for a new Google user and hides googleSub', async () => {
    const { service, prisma } = makeService([], {
      sub: 'g-1',
      email: 'New.Person@Gmail.com',
      email_verified: true,
      name: 'New Person',
      picture: 'https://example.com/p.png',
    });
    const result = await login(service);
    expect(prisma.users).toHaveLength(1);
    expect(prisma.users[0]).toMatchObject({
      email: 'new.person@gmail.com',
      googleSub: 'g-1',
      defaultRole: 'client_user',
      fullName: 'New Person',
    });
    expect(prisma.users[0].emailVerifiedAt).toBeInstanceOf(Date);
    expect(result.accessToken).toBe('access-token');
    expect(result.user).not.toHaveProperty('googleSub');
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('links Google to an existing Gmail account', async () => {
    const users = [{ id: 'u1', email: 'owner@gmail.com', passwordHash: 'hash', status: 'active', defaultRole: 'super_admin', googleSub: null }];
    const { service } = makeService(users, { sub: 'g-2', email: 'owner@gmail.com', email_verified: true });
    const result = await login(service);
    expect(users[0].googleSub).toBe('g-2');
    expect(result.user.id).toBe('u1');
  });

  it('links a Google Workspace account (hd claim) to an existing account', async () => {
    const users = [{ id: 'u1', email: 'team@brand.in', status: 'active', defaultRole: 'client_user', googleSub: null }];
    const { service } = makeService(users, { sub: 'g-3', email: 'team@brand.in', email_verified: true, hd: 'brand.in' });
    await login(service);
    expect(users[0].googleSub).toBe('g-3');
  });

  it('does not link a non-Gmail address without a Workspace domain', async () => {
    const users = [{ id: 'u1', email: 'team@brand.in', status: 'active', defaultRole: 'client_user', googleSub: null }];
    const { service } = makeService(users, { sub: 'g-4', email: 'team@brand.in', email_verified: true });
    await expect(login(service)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(users[0].googleSub).toBeNull();
  });

  it('does not let a second Google account take over an already linked account', async () => {
    const users = [{ id: 'u1', email: 'owner@gmail.com', status: 'active', defaultRole: 'client_user', googleSub: 'g-original' }];
    const { service } = makeService(users, { sub: 'g-other', email: 'owner@gmail.com', email_verified: true });
    await expect(login(service)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(users[0].googleSub).toBe('g-original');
  });

  it('blocks suspended accounts', async () => {
    const users = [{ id: 'u1', email: 'x@gmail.com', status: 'suspended', defaultRole: 'client_user', googleSub: 'g-5' }];
    const { service } = makeService(users, { sub: 'g-5', email: 'x@gmail.com', email_verified: true });
    await expect(login(service)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
