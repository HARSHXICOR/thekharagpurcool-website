import {
  buildFollowerPeriods,
  monthlyWindows,
  parseFollowsAndUnfollows,
  weeklyWindows,
} from './meta-graph';

describe('follower history', () => {
  const now = new Date('2026-12-05T10:00:00Z');

  it('builds contiguous weekly windows ending now, newest first', () => {
    const weeks = weeklyWindows(now, 3);
    expect(weeks[0].end).toEqual(now);
    expect(weeks[1].end).toEqual(weeks[0].start);
    expect(weeks[2].end).toEqual(weeks[1].start);
    expect(weeks[0].end.getTime() - weeks[0].start.getTime()).toBe(7 * 24 * 3600 * 1000);
  });

  it('builds calendar months in IST, the current one ending now', () => {
    const months = monthlyWindows(now, 3);
    expect(months.map((m) => m.label)).toEqual(['Dec 26', 'Nov 26', 'Oct 26']);
    // 1 Dec 00:00 IST = 30 Nov 18:30 UTC
    expect(months[0].start.toISOString()).toBe('2026-11-30T18:30:00.000Z');
    expect(months[0].end).toEqual(now);
    expect(months[1].end).toEqual(months[0].start);
  });

  it('handles the January → December year boundary', () => {
    const months = monthlyWindows(new Date('2027-01-10T00:00:00Z'), 2);
    expect(months.map((m) => m.label)).toEqual(['Jan 27', 'Dec 26']);
  });

  it('walks back from the current follower total and returns oldest first', () => {
    const windows = weeklyWindows(now, 3);
    const periods = buildFollowerPeriods(
      windows,
      [
        { gained: 110, lost: 117 }, // newest: net -7
        { gained: 200, lost: 100 }, // net +100
        { gained: 50, lost: 20 }, // oldest: net +30
      ],
      23967,
    );
    expect(periods.map((p) => p.followers)).toEqual([23874, 23974, 23967]);
    expect(periods.map((p) => p.net)).toEqual([30, 100, -7]);
    expect(periods[2].end).toBe(now.toISOString());
  });

  it('reads follows and unfollows from the breakdown', () => {
    expect(
      parseFollowsAndUnfollows({
        data: [
          {
            total_value: {
              breakdowns: [
                {
                  results: [
                    { dimension_values: ['FOLLOWER'], value: 31 },
                    { dimension_values: ['NON_FOLLOWER'], value: 17 },
                  ],
                },
              ],
            },
          },
        ],
      }),
    ).toEqual({ gained: 31, lost: 17 });
    expect(parseFollowsAndUnfollows({})).toEqual({ gained: 0, lost: 0 });
  });
});
