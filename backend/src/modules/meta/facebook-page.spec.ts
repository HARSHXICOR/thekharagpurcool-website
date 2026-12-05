import {
  FacebookPageService,
  findPageForInstagram,
  sumDailyInsightValues,
} from './facebook-page.service';

describe('Facebook Page views', () => {
  it('sums the daily page_media_view values', () => {
    const response = {
      data: [
        {
          name: 'page_media_view',
          period: 'day',
          values: [{ value: 20000 }, { value: 23050 }, { value: 600000 }],
        },
      ],
    };
    expect(sumDailyInsightValues(response, 'page_media_view')).toBe(643050);
  });

  it('returns null when Meta sends no data (not zero)', () => {
    expect(sumDailyInsightValues({ data: [] }, 'page_media_view')).toBeNull();
  });

  it('ignores non-daily periods of the same metric', () => {
    const response = {
      data: [
        { name: 'page_media_view', period: 'days_28', values: [{ value: 999 }] },
        { name: 'page_media_view', period: 'day', values: [{ value: 5 }] },
      ],
    };
    expect(sumDailyInsightValues(response, 'page_media_view')).toBe(5);
  });

  it('picks the Page linked to the Instagram account, case-insensitively', () => {
    const pages = [
      { id: '1', instagram_business_account: { username: 'someone_else' } },
      { id: '2', instagram_business_account: { username: 'The_Kharagpur_Wala_' } },
      { id: '3' },
    ];
    expect(findPageForInstagram(pages, 'the_kharagpur_wala_')?.id).toBe('2');
    expect(findPageForInstagram(pages, 'missing')).toBeUndefined();
  });

  it('builds a Facebook Login URL with the Page insights permissions', () => {
    process.env.FACEBOOK_APP_ID = 'app-id';
    process.env.FACEBOOK_APP_SECRET = 'secret';
    process.env.FACEBOOK_REDIRECT_URI = 'https://example.test/api/v1/meta/facebook/callback';
    delete process.env.FACEBOOK_LOGIN_CONFIG_ID;
    const url = new URL(
      new FacebookPageService({} as never, {} as never).getConnectUrl('signed-state'),
    );
    expect(url.hostname).toBe('www.facebook.com');
    expect(url.searchParams.get('scope')).toBe(
      'pages_show_list,pages_read_engagement,read_insights',
    );
    expect(url.searchParams.get('state')).toBe('signed-state');
    expect(url.searchParams.has('client_secret')).toBe(false);
  });
});
