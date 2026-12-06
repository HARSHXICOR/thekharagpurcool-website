import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InstagramAccount } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { EncryptionService } from './encryption.service';
import { META_GRAPH_VERSION, MetaApiError } from './meta-graph';

/**
 * Facebook Page connection (Facebook Login), used to add Facebook views of content
 * cross-posted from Instagram. Instagram Login tokens cannot read Facebook data.
 *
 * Page insights need a Page access token with pages_read_engagement and read_insights
 * (https://developers.facebook.com/docs/platforminsights/page/). `page_media_view`
 * replaced the deprecated page_impressions metric.
 */
export const FACEBOOK_GRAPH_BASE = 'https://graph.facebook.com';
export const FACEBOOK_SCOPES = [
  'pages_show_list',
  'pages_read_engagement',
  'read_insights',
];
export const FACEBOOK_VIEWS_METRIC = 'page_media_view';
const FACEBOOK_VIEWS_WINDOW_DAYS = 30;

type FacebookPage = {
  id: string;
  name?: string;
  access_token?: string;
  instagram_business_account?: { id?: string; username?: string };
};

type PageInsights = {
  data?: { name: string; period?: string; values?: { value?: unknown }[] }[];
};

/** Sums the daily values of one Page insights metric. Returns null when Meta sent nothing. */
export function sumDailyInsightValues(
  response: PageInsights,
  metric: string,
): number | null {
  const series = response.data?.find(
    (item) => item.name === metric && (!item.period || item.period === 'day'),
  );
  if (!series?.values?.length) return null;
  return series.values.reduce(
    (sum, point) => sum + (typeof point.value === 'number' ? point.value : 0),
    0,
  );
}

/** Picks the Page whose linked Instagram account is the one we're connecting. */
export function findPageForInstagram(
  pages: FacebookPage[],
  instagramUsername: string,
): FacebookPage | undefined {
  const wanted = instagramUsername.toLowerCase();
  return pages.find(
    (page) =>
      page.instagram_business_account?.username?.toLowerCase() === wanted,
  );
}

@Injectable()
export class FacebookPageService {
  private readonly logger = new Logger(FacebookPageService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: EncryptionService,
  ) {}

  isConfigured(): boolean {
    return Boolean(
      process.env.FACEBOOK_APP_ID &&
        process.env.FACEBOOK_APP_SECRET &&
        process.env.FACEBOOK_REDIRECT_URI,
    );
  }

  private requireConfig() {
    const appId = process.env.FACEBOOK_APP_ID;
    const appSecret = process.env.FACEBOOK_APP_SECRET;
    const redirectUri = process.env.FACEBOOK_REDIRECT_URI;
    if (!appId || !appSecret || !redirectUri) {
      throw new ServiceUnavailableException(
        'Facebook connection is not configured (FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, FACEBOOK_REDIRECT_URI).',
      );
    }
    return { appId, appSecret, redirectUri };
  }

  getConnectUrl(state: string): string {
    const { appId, redirectUri } = this.requireConfig();
    const url = new URL(
      `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`,
    );
    url.searchParams.set('client_id', appId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('state', state);
    // Meta recommends a Facebook Login for Business configuration; scope still works without one.
    const configId = process.env.FACEBOOK_LOGIN_CONFIG_ID;
    if (configId) {
      url.searchParams.set('config_id', configId);
    } else {
      url.searchParams.set('scope', FACEBOOK_SCOPES.join(','));
    }
    return url.toString();
  }

  /** Code -> long-lived user token -> the Page linked to this Instagram account -> stored Page token. */
  async handleCallback(code: string, accountId: string) {
    const { appId, appSecret, redirectUri } = this.requireConfig();
    const account = await this.prisma.instagramAccount.findFirst({
      where: { id: accountId, deletedAt: null },
    });
    if (!account) {
      throw new NotFoundException('Instagram account not found.');
    }

    const shortLived = await this.get<{ access_token: string }>(
      'oauth/access_token',
      {
        client_id: appId,
        client_secret: appSecret,
        redirect_uri: redirectUri,
        code,
      },
    );
    // Page tokens obtained from a long-lived user token do not expire.
    const longLived = await this.get<{ access_token: string }>(
      'oauth/access_token',
      {
        grant_type: 'fb_exchange_token',
        client_id: appId,
        client_secret: appSecret,
        fb_exchange_token: shortLived.access_token,
      },
    );

    const pages = await this.get<{ data?: FacebookPage[] }>('me/accounts', {
      fields: 'id,name,access_token,instagram_business_account{id,username}',
      limit: '100',
      access_token: longLived.access_token,
    });
    // The app-scoped user ID is what Meta sends to our data deletion callback.
    const me = await this.get<{ id?: string }>('me', { fields: 'id', access_token: longLived.access_token });
    const page = findPageForInstagram(pages.data ?? [], account.username);
    if (!page?.access_token) {
      throw new BadRequestException(
        `None of the Facebook Pages you allowed is linked to @${account.username}. Choose the Page connected to this Instagram account.`,
      );
    }

    const encrypted = this.encryption.encrypt(page.access_token);
    await this.prisma.instagramAccount.update({
      where: { id: account.id },
      data: {
        facebookUserId: me.id ?? null,
        facebookPageId: page.id,
        facebookPageName: page.name ?? null,
        facebookPageTokenCiphertext: encrypted.ciphertext,
        facebookPageTokenIv: encrypted.iv,
        facebookPageTokenAuthTag: encrypted.authTag,
        facebookConnectedAt: new Date(),
        facebookSyncError: null,
      },
    });
    await this.syncViews(account.id);
    return { username: account.username, pageName: page.name ?? page.id };
  }

  /** Stores the last-30-days Facebook Page views. Never throws: Instagram sync must not fail because of it. */
  async syncViews(accountId: string) {
    const account = await this.prisma.instagramAccount.findUnique({
      where: { id: accountId },
    });
    if (!account || !this.hasPageToken(account)) return;

    try {
      const token = this.encryption.decrypt(
        account.facebookPageTokenCiphertext!,
        account.facebookPageTokenIv!,
        account.facebookPageTokenAuthTag!,
      );
      const until = Math.floor(Date.now() / 1000);
      const since = until - FACEBOOK_VIEWS_WINDOW_DAYS * 24 * 60 * 60;
      const insights = await this.get<PageInsights>(
        `${account.facebookPageId}/insights`,
        {
          metric: FACEBOOK_VIEWS_METRIC,
          period: 'day',
          since: String(since),
          until: String(until),
          access_token: token,
        },
      );
      await this.prisma.instagramAccount.update({
        where: { id: accountId },
        data: {
          facebookViews30d: sumDailyInsightValues(
            insights,
            FACEBOOK_VIEWS_METRIC,
          ),
          facebookInsightsSyncedAt: new Date(),
          facebookSyncError: null,
        },
      });
    } catch (error) {
      const reconnect = error instanceof MetaApiError && error.requiresReauth;
      const message = reconnect
        ? 'Facebook access expired or was removed. Reconnect the Facebook Page.'
        : (error as Error).message;
      this.logger.warn(
        `Facebook views sync failed for account ${accountId}: ${message}`,
      );
      await this.prisma.instagramAccount.update({
        where: { id: accountId },
        data: { facebookSyncError: message },
      });
    }
  }

  private hasPageToken(account: InstagramAccount) {
    return Boolean(
      account.facebookPageId &&
        account.facebookPageTokenCiphertext &&
        account.facebookPageTokenIv &&
        account.facebookPageTokenAuthTag,
    );
  }

  private async get<T>(path: string, params: Record<string, string>) {
    const url = new URL(`${FACEBOOK_GRAPH_BASE}/${META_GRAPH_VERSION}/${path}`);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
    const response = await fetch(url.toString());
    const body = (await response.json().catch(() => ({}))) as T & {
      error?: { message?: string; code?: number; error_subcode?: number };
    };
    if (!response.ok || body?.error) {
      throw new MetaApiError(
        body?.error?.message || `Facebook API request failed (${response.status})`,
        response.status,
        body?.error?.code,
        body?.error?.error_subcode,
      );
    }
    return body;
  }
}
