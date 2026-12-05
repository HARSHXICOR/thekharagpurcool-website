import { BadRequestException } from '@nestjs/common';
import {
  MetaApiError,
  countReels,
  graphGet,
  parseDemographicBreakdown,
  parseMetricValues,
} from './meta-graph';
import { MetaService } from './meta.service';

describe('meta-graph parsing', () => {
  it('reads lifetime media insights (values[] shape)', () => {
    // Shape verified against the live API in meta_api_reference.md §6
    const response = {
      data: [
        { name: 'reach', values: [{ value: 21450 }] },
        { name: 'saved', values: [{ value: 97 }] },
        { name: 'views', values: [{ value: 32386 }] },
      ],
    };
    expect(parseMetricValues(response)).toEqual({ reach: 21450, saved: 97, views: 32386 });
  });

  it('reads account insights (total_value shape)', () => {
    const response = {
      data: [
        { name: 'reach', total_value: { value: 154389 } },
        { name: 'accounts_engaged', total_value: { value: 17427 } },
      ],
    };
    expect(parseMetricValues(response)).toEqual({ reach: 154389, accounts_engaged: 17427 });
  });

  it('reads a follower_demographics breakdown', () => {
    const response = {
      data: [
        {
          name: 'follower_demographics',
          total_value: {
            breakdowns: [
              {
                dimension_keys: ['age'],
                results: [
                  { dimension_values: ['18-24'], value: 6793 },
                  { dimension_values: ['25-34'], value: 11079 },
                ],
              },
            ],
          },
        },
      ],
    };
    expect(parseDemographicBreakdown(response)).toEqual([
      { key: '18-24', value: 6793 },
      { key: '25-34', value: 11079 },
    ]);
  });

  it('returns nothing for the empty demographics response (< 100 followers)', () => {
    expect(parseDemographicBreakdown({ data: [] })).toEqual([]);
  });

  it('turns Graph errors into MetaApiError and flags expired tokens', async () => {
    const fakeFetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: () =>
        Promise.resolve({ error: { message: 'Error validating access token', code: 190 } }),
    });
    const call = graphGet('me', { fields: 'id' }, 'token', fakeFetch as unknown as typeof fetch);
    await expect(call).rejects.toBeInstanceOf(MetaApiError);
    await expect(call).rejects.toMatchObject({ requiresReauth: true });
  });
});

describe('countReels', () => {
  it('counts only REELS across every page of the media list', async () => {
    const pages = [
      {
        data: [
          { id: '1', media_product_type: 'REELS' },
          { id: '2', media_product_type: 'FEED' },
          { id: '3', media_product_type: 'REELS' },
        ],
        paging: { cursors: { after: 'c1' }, next: 'https://next' },
      },
      { data: [{ id: '4', media_product_type: 'REELS' }], paging: { cursors: { after: 'c2' } } },
    ];
    const fetchPage = jest.fn((_path: string, params: Record<string, string>) =>
      Promise.resolve(params.after === 'c1' ? pages[1] : pages[0]),
    );
    await expect(countReels(fetchPage)).resolves.toBe(3);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });
});

describe('MetaService OAuth state', () => {
  const service = new MetaService({} as never, {} as never, {} as never);

  beforeAll(() => {
    process.env.META_STATE_SECRET = 'test-state-secret';
  });

  it('round-trips a signed state', () => {
    const state = service.createState('org-1', 'user-1');
    expect(service.verifyState(state)).toMatchObject({ orgId: 'org-1', userId: 'user-1' });
  });

  it('rejects a tampered state', () => {
    const [, signature] = service.createState('org-1', 'user-1').split('.');
    const forged = Buffer.from(
      JSON.stringify({ orgId: 'victim-org', userId: 'attacker', iat: Date.now(), nonce: 'x' }),
    ).toString('base64url');
    expect(() => service.verifyState(`${forged}.${signature}`)).toThrow(BadRequestException);
  });

  it('rejects the old unsigned base64 format', () => {
    const legacy = Buffer.from(JSON.stringify({ orgId: 'o', userId: 'u' })).toString('base64');
    expect(() => service.verifyState(legacy)).toThrow(BadRequestException);
  });

  it('rejects an expired state', () => {
    jest.useFakeTimers();
    const state = service.createState('org-1', 'user-1');
    jest.setSystemTime(Date.now() + 16 * 60 * 1000);
    expect(() => service.verifyState(state)).toThrow(BadRequestException);
    jest.useRealTimers();
  });
});
