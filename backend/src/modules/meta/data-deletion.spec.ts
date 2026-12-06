import * as crypto from 'crypto';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { parseSignedRequest } from './signed-request';
import { DataDeletionService } from './data-deletion.service';

function sign(payload: object, secret: string) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');
  return `${signature}.${encodedPayload}`;
}

describe('parseSignedRequest', () => {
  const payload = { algorithm: 'HMAC-SHA256', issued_at: 1, user_id: '178414' };

  it('accepts a request signed with the app secret', () => {
    expect(parseSignedRequest(sign(payload, 'app-secret'), ['app-secret'])).toMatchObject({ user_id: '178414' });
  });

  it('accepts a numeric user_id and returns it as a string', () => {
    expect(parseSignedRequest(sign({ ...payload, user_id: 42 }, 's'), ['s'])?.user_id).toBe('42');
  });

  it('rejects a wrong secret, a tampered payload and malformed input', () => {
    const good = sign(payload, 'app-secret');
    expect(parseSignedRequest(good, ['other-secret'])).toBeNull();
    const tampered = `${good.split('.')[0]}.${Buffer.from(JSON.stringify({ ...payload, user_id: '999' })).toString('base64url')}`;
    expect(parseSignedRequest(tampered, ['app-secret'])).toBeNull();
    expect(parseSignedRequest('not-a-signed-request', ['app-secret'])).toBeNull();
    expect(parseSignedRequest(undefined, ['app-secret'])).toBeNull();
    expect(parseSignedRequest(good, [undefined])).toBeNull();
  });

  it('rejects other algorithms and payloads without user_id', () => {
    expect(parseSignedRequest(sign({ ...payload, algorithm: 'NONE' }, 's'), ['s'])).toBeNull();
    expect(parseSignedRequest(sign({ algorithm: 'HMAC-SHA256' }, 's'), ['s'])).toBeNull();
  });
});

describe('DataDeletionService', () => {
  const env = { ...process.env };
  afterAll(() => {
    process.env = env;
  });

  function makeService() {
    const requests: any[] = [];
    const prisma = {
      dataDeletionRequest: {
        create: jest.fn(async ({ data }: any) => {
          const row = { id: `r${requests.length + 1}`, status: 'received', ...data };
          requests.push(row);
          return row;
        }),
        update: jest.fn(async ({ where, data }: any) => Object.assign(requests.find((r) => r.id === where.id), data)),
        findUnique: jest.fn(async ({ where }: any) => requests.find((r) => r.confirmationCode === where.confirmationCode) ?? null),
      },
      instagramAccount: {
        deleteMany: jest.fn(async () => ({ count: 1 })),
        updateMany: jest.fn(async () => ({ count: 2 })),
      },
    };
    return { service: new DataDeletionService(prisma as any), prisma, requests };
  }

  beforeEach(() => {
    process.env.META_APP_SECRET = 'ig-secret';
    process.env.FACEBOOK_APP_SECRET = 'fb-secret';
    process.env.PUBLIC_SITE_URL = 'https://site.example/';
  });

  it('deletes the Instagram account and returns a status URL and code', async () => {
    const { service, prisma, requests } = makeService();
    const result = await service.handleCallback('instagram', 'deletion', sign({ user_id: '178414' }, 'ig-secret'));

    expect(prisma.instagramAccount.deleteMany).toHaveBeenCalledWith({ where: { instagramUserId: '178414' } });
    expect(result.url).toBe(`https://site.example/data-deletion?code=${result.confirmation_code}`);
    expect(requests[0]).toMatchObject({ platform: 'instagram', kind: 'deletion', status: 'completed', accountsAffected: 1 });
  });

  it('removes Facebook Page data for a Facebook callback, using the Facebook secret', async () => {
    const { service, prisma } = makeService();
    await service.handleCallback('facebook', 'deauthorize', sign({ user_id: '555' }, 'fb-secret'));

    expect(prisma.instagramAccount.deleteMany).not.toHaveBeenCalled();
    const call = (prisma.instagramAccount.updateMany.mock.calls[0] as any)[0];
    expect(call.where).toEqual({ facebookUserId: '555' });
    expect(call.data).toMatchObject({ facebookPageTokenCiphertext: null, facebookPageId: null, facebookUserId: null });
  });

  it('refuses a request signed with the other app secret and deletes nothing', async () => {
    const { service, prisma, requests } = makeService();
    await expect(
      service.handleCallback('instagram', 'deletion', sign({ user_id: '1' }, 'fb-secret')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.instagramAccount.deleteMany).not.toHaveBeenCalled();
    expect(requests).toHaveLength(0);
  });

  it('looks up status by code, case-insensitively, and 404s on unknown codes', async () => {
    const { service } = makeService();
    const { confirmation_code } = await service.handleCallback('instagram', 'deletion', sign({ user_id: '1' }, 'ig-secret'));
    await expect(service.getStatus(confirmation_code.toLowerCase())).resolves.toBeTruthy();
    await expect(service.getStatus('NOPE1234')).rejects.toBeInstanceOf(NotFoundException);
  });
});
