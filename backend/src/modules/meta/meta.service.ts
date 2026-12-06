import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  AudienceBreakdownType,
  InstagramAccount,
  InstagramToken,
  Prisma,
  SyncStatus,
} from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { EncryptionService } from './encryption.service';
import { FacebookPageService } from './facebook-page.service';
import {
  ACCOUNT_METRICS,
  AccountMetric,
  DEMOGRAPHIC_BREAKDOWNS,
  DemographicBreakdown,
  GENDER_LABELS,
  GRAPH_BASE,
  INSTAGRAM_SCOPES,
  InsightsResponse,
  MEDIA_FIELDS,
  MEDIA_METRICS,
  MEDIA_METRICS_FALLBACK,
  MetaApiError,
  PROFILE_FIELDS,
  graphGet,
  parseDemographicBreakdown,
  parseMetricValues,
  summarizeMedia,
  weeklyWindows,
  monthlyWindows,
  buildFollowerPeriods,
  parseFollowsAndUnfollows,
  FollowerHistory,
  FollowerWindow,
  MediaPage,
} from './meta-graph';

const SYNC_INTERVAL_MS = 60 * 60 * 1000;
const OAUTH_STATE_TTL_MS = 15 * 60 * 1000;
const TOKEN_REFRESH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000; // refresh when < 7 days left
const TOKEN_MIN_AGE_FOR_REFRESH_MS = 24 * 60 * 60 * 1000; // Meta requires >= 24h old
// Matches the "Last 30 days" view in the Instagram app; 30 days is also the API maximum.
const ACCOUNT_INSIGHTS_WINDOW_DAYS = 30;
const MEDIA_SYNC_LIMIT = 25;
const PORTFOLIO_MEDIA_LIMIT = 24;
const REELS_COUNT_INTERVAL_MS = 6 * 60 * 60 * 1000;
/** Follower history needs 24 Meta calls, so it refreshes at most every 6 hours too. */
const FOLLOWER_HISTORY_INTERVAL_MS = 6 * 60 * 60 * 1000;
const STAFF_ROLES = [
  'super_admin',
  'admin',
  'account_manager',
  'analyst',
  'content_manager',
];

type OAuthState = {
  orgId: string;
  userId: string;
  iat: number;
  nonce: string;
  /** Set for the Facebook Page flow: the Instagram account the Page is attached to. */
  accountId?: string;
};

type GraphProfile = {
  id?: string;
  user_id?: string | number;
  username: string;
  name?: string;
  biography?: string;
  profile_picture_url?: string;
  followers_count?: number;
  follows_count?: number;
  media_count?: number;
  website?: string;
  account_type?: string;
};

type GraphMedia = {
  id: string;
  caption?: string;
  media_type?: string;
  media_product_type?: string;
  media_url?: string;
  permalink?: string;
  thumbnail_url?: string;
  timestamp?: string;
  shortcode?: string;
  like_count?: number;
  comments_count?: number;
};

type RequestUser = {
  id: string;
  defaultRole: string;
  memberships?: { organizationId: string }[];
};

type AccountWithToken = InstagramAccount & { tokens: InstagramToken[] };

/** Never send stored token material to clients, even encrypted. */
const PUBLIC_ACCOUNT_OMIT = {
  facebookPageTokenCiphertext: true,
  facebookPageTokenIv: true,
  facebookPageTokenAuthTag: true,
} as const;

@Injectable()
export class MetaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MetaService.name);
  private syncTimer?: NodeJS.Timeout;
  private startupTimer?: NodeJS.Timeout;
  private syncInProgress = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly encryption: EncryptionService,
    private readonly facebookPages: FacebookPageService,
  ) {}

  onModuleInit() {
    // On Vercel there is no always-on process; a daily cron calls the sync endpoint instead.
    if (process.env.META_SYNC_DISABLED === 'true' || process.env.VERCEL) return;
    this.startupTimer = setTimeout(
      () => void this.syncRecentMediaAndInsights(),
      15_000,
    );
    this.syncTimer = setInterval(
      () => void this.syncRecentMediaAndInsights(),
      SYNC_INTERVAL_MS,
    );
  }

  onModuleDestroy() {
    clearTimeout(this.startupTimer);
    clearInterval(this.syncTimer);
  }

  // ==========================================
  // Configuration & OAuth state
  // ==========================================

  private requireConfig() {
    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.META_REDIRECT_URI;
    if (!appId || !appSecret || !redirectUri) {
      throw new ServiceUnavailableException(
        'Instagram connection is not configured (META_APP_ID, META_APP_SECRET, META_REDIRECT_URI).',
      );
    }
    return { appId, appSecret, redirectUri };
  }

  private stateSecret(): string {
    const secret = process.env.META_STATE_SECRET || process.env.META_APP_SECRET;
    if (!secret) {
      throw new ServiceUnavailableException(
        'Instagram connection is not configured.',
      );
    }
    return secret;
  }

  /** Signed, expiring state so a callback can't be forged to attach an account to another org. */
  createState(orgId: string, userId: string, accountId?: string): string {
    const payload: OAuthState = {
      orgId,
      userId,
      iat: Date.now(),
      nonce: crypto.randomBytes(12).toString('hex'),
      ...(accountId ? { accountId } : {}),
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto
      .createHmac('sha256', this.stateSecret())
      .update(encoded)
      .digest('base64url');
    return `${encoded}.${signature}`;
  }

  verifyState(state: string): OAuthState {
    const [encoded, signature] = (state || '').split('.');
    if (!encoded || !signature) {
      throw new BadRequestException('Invalid state parameter.');
    }
    const expected = crypto
      .createHmac('sha256', this.stateSecret())
      .update(encoded)
      .digest('base64url');
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new BadRequestException('Invalid state parameter.');
    }

    let payload: OAuthState;
    try {
      payload = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as OAuthState;
    } catch {
      throw new BadRequestException('Invalid state parameter.');
    }
    if (
      !payload.orgId ||
      !payload.userId ||
      Date.now() - payload.iat > OAUTH_STATE_TTL_MS
    ) {
      throw new BadRequestException(
        'The Instagram connection link expired. Please try again.',
      );
    }
    return payload;
  }

  getConnectUrl(orgId: string, userId: string): string {
    const { appId, redirectUri } = this.requireConfig();
    const url = new URL('https://www.instagram.com/oauth/authorize');
    url.searchParams.set('client_id', appId);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', INSTAGRAM_SCOPES.join(','));
    url.searchParams.set('state', this.createState(orgId, userId));
    return url.toString();
  }

  // ==========================================
  // OAuth callback
  // ==========================================

  async handleCallback(code: string, state: string) {
    const { orgId, userId } = this.verifyState(state);
    const { appId, appSecret, redirectUri } = this.requireConfig();

    // 1. Code -> short-lived token
    const shortRes = await fetch(
      'https://api.instagram.com/oauth/access_token',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: appId,
          client_secret: appSecret,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri,
          code,
        }).toString(),
      },
    );
    const shortData = (await shortRes.json().catch(() => ({}))) as {
      access_token?: string;
      error_message?: string;
    };
    if (!shortRes.ok || !shortData.access_token) {
      throw new BadRequestException(
        `Instagram authorization failed: ${shortData.error_message || shortRes.status}`,
      );
    }

    // 2. Short-lived -> long-lived (60 days)
    const longUrl = new URL(`${GRAPH_BASE}/access_token`);
    longUrl.searchParams.set('grant_type', 'ig_exchange_token');
    longUrl.searchParams.set('client_secret', appSecret);
    longUrl.searchParams.set('access_token', shortData.access_token);
    const longRes = await fetch(longUrl.toString());
    const longData = (await longRes.json().catch(() => ({}))) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!longRes.ok || !longData.access_token) {
      throw new BadRequestException(
        'Instagram long-lived token exchange failed.',
      );
    }
    const longToken = longData.access_token;
    const expiresAt = new Date(
      Date.now() + (longData.expires_in ?? 60 * 24 * 3600) * 1000,
    );

    // 3. Profile
    const profile = await graphGet<GraphProfile>(
      'me',
      { fields: PROFILE_FIELDS },
      longToken,
    );
    const instagramUserId = String(profile.id ?? profile.user_id);
    const encrypted = this.encryption.encrypt(longToken);

    const account = await this.prisma.$transaction(async (tx) => {
      const profileData = this.profileToAccountData(profile);
      const record = await tx.instagramAccount.upsert({
        where: {
          organizationId_instagramUserId: {
            organizationId: orgId,
            instagramUserId,
          },
        },
        update: {
          ...profileData,
          authorizedByUserId: userId,
          status: 'active',
          connectionStatus: 'connected',
          reauthRequiredAt: null,
          deletedAt: null,
        },
        create: {
          ...profileData,
          organizationId: orgId,
          authorizedByUserId: userId,
          instagramUserId,
          pageId: instagramUserId, // schema requires it; Instagram Login has no Facebook Page
          pageName: profile.username,
          metaAppId: appId,
          status: 'active',
          connectionStatus: 'connected',
          syncStatus: SyncStatus.SYNCING,
        },
      });

      // Only one live token per account.
      await tx.instagramToken.updateMany({
        where: { instagramAccountId: record.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.instagramToken.create({
        data: {
          instagramAccountId: record.id,
          tokenType: 'user_long_lived',
          accessTokenCiphertext: encrypted.ciphertext,
          accessTokenIv: encrypted.iv,
          accessTokenAuthTag: encrypted.authTag,
          expiresAt,
          issuedAt: new Date(),
          keyVersion: 'v1',
          scopes: INSTAGRAM_SCOPES,
        },
      });

      return record;
    });

    await this.subscribeWebhooks(longToken);
    await this.syncAccount(account.id, longToken);

    return this.prisma.instagramAccount.findUniqueOrThrow({
      where: { id: account.id },
    });
  }

  private profileToAccountData(profile: GraphProfile) {
    return {
      username: profile.username,
      displayName: profile.name || profile.username,
      accountType: profile.account_type || 'BUSINESS',
      biography: profile.biography ?? null,
      website: profile.website ?? null,
      profilePictureUrl: profile.profile_picture_url ?? null,
      followersCount: profile.followers_count ?? null,
      followsCount: profile.follows_count ?? null,
      mediaCount: profile.media_count ?? null,
      lastProfileSyncAt: new Date(),
    };
  }

  private async subscribeWebhooks(token: string) {
    try {
      const url = new URL(`${GRAPH_BASE}/me/subscribed_apps`);
      url.searchParams.set('subscribed_fields', 'comments,live_comments');
      url.searchParams.set('access_token', token);
      const res = await fetch(url.toString(), { method: 'POST' });
      if (!res.ok) {
        this.logger.warn(`Webhook subscription failed (${res.status}).`);
      }
    } catch (error) {
      this.logger.warn(
        `Webhook subscription error: ${(error as Error).message}`,
      );
    }
  }

  // ==========================================
  // Sync
  // ==========================================

  /** Hourly job: refresh tokens when needed and pull fresh data for every connected account. */
  async syncRecentMediaAndInsights() {
    if (this.syncInProgress) return;
    this.syncInProgress = true;
    try {
      const accounts = await this.prisma.instagramAccount.findMany({
        where: {
          status: 'active',
          connectionStatus: 'connected',
          deletedAt: null,
        },
        include: {
          tokens: {
            where: { revokedAt: null },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      });

      for (const account of accounts) {
        const token = await this.getUsableToken(account);
        if (token) {
          await this.syncAccount(account.id, token);
        }
      }
    } catch (error) {
      this.logger.error(
        `Instagram sync run failed: ${(error as Error).message}`,
      );
    } finally {
      this.syncInProgress = false;
    }
  }

  /** Returns a valid access token, refreshing it if it's close to expiry; null if reconnect is needed. */
  private async getUsableToken(
    account: AccountWithToken,
  ): Promise<string | null> {
    const record = account.tokens[0];
    if (
      !record ||
      !record.expiresAt ||
      record.keyVersion === 'mock' ||
      record.expiresAt <= new Date()
    ) {
      await this.markReauthRequired(
        account.id,
        'Instagram access expired. Please reconnect.',
      );
      return null;
    }

    let token: string;
    try {
      token = this.encryption.decrypt(
        record.accessTokenCiphertext,
        record.accessTokenIv,
        record.accessTokenAuthTag,
      );
    } catch {
      await this.markReauthRequired(
        account.id,
        'Stored Instagram credentials are unreadable. Please reconnect.',
      );
      return null;
    }

    const lastIssued = record.lastRefreshedAt ?? record.issuedAt;
    const expiresAt = record.expiresAt;
    const expiresSoon =
      expiresAt.getTime() - Date.now() < TOKEN_REFRESH_WINDOW_MS;
    const oldEnough =
      Date.now() - lastIssued.getTime() > TOKEN_MIN_AGE_FOR_REFRESH_MS;

    if (expiresSoon && oldEnough) {
      try {
        const url = new URL(`${GRAPH_BASE}/refresh_access_token`);
        url.searchParams.set('grant_type', 'ig_refresh_token');
        url.searchParams.set('access_token', token);
        const res = await fetch(url.toString());
        const data = (await res.json().catch(() => ({}))) as {
          access_token?: string;
          expires_in?: number;
        };
        if (!res.ok || !data.access_token) {
          throw new Error(`refresh failed (${res.status})`);
        }
        const encrypted = this.encryption.encrypt(data.access_token);
        await this.prisma.instagramToken.update({
          where: { id: record.id },
          data: {
            accessTokenCiphertext: encrypted.ciphertext,
            accessTokenIv: encrypted.iv,
            accessTokenAuthTag: encrypted.authTag,
            expiresAt: new Date(
              Date.now() + (data.expires_in ?? 60 * 24 * 3600) * 1000,
            ),
            lastRefreshedAt: new Date(),
            refreshStatus: 'ok',
            lastErrorMessage: null,
          },
        });
        token = data.access_token;
      } catch (error) {
        // Keep using the current (still valid) token; try again next run.
        await this.prisma.instagramToken.update({
          where: { id: record.id },
          data: {
            refreshStatus: 'failed',
            lastErrorMessage: (error as Error).message,
          },
        });
      }
    }

    return token;
  }

  private async markReauthRequired(accountId: string, reason: string) {
    await this.prisma.instagramAccount.update({
      where: { id: accountId },
      data: {
        connectionStatus: 'reauth_required',
        reauthRequiredAt: new Date(),
        syncStatus: SyncStatus.ERROR,
        lastSyncError: reason,
      },
    });
  }

  /** Pulls profile, recent media + insights, account insights and demographics from Meta. */
  async syncAccount(accountId: string, token: string) {
    await this.prisma.instagramAccount.update({
      where: { id: accountId },
      data: { syncStatus: SyncStatus.SYNCING, lastSyncAttemptAt: new Date() },
    });

    try {
      const today = new Date(new Date().setUTCHours(0, 0, 0, 0));

      // 1. Profile + daily follower snapshot
      const profile = await graphGet<GraphProfile>(
        'me',
        { fields: PROFILE_FIELDS },
        token,
      );
      const account = await this.prisma.instagramAccount.update({
        where: { id: accountId },
        data: this.profileToAccountData(profile),
      });
      if (typeof profile.followers_count === 'number') {
        const snapshot = {
          followersCount: profile.followers_count,
          followsCount: profile.follows_count ?? 0,
          mediaCount: profile.media_count ?? 0,
        };
        await this.prisma.instagramFollowerSnapshot.upsert({
          where: {
            instagramAccountId_snapshotDate: {
              instagramAccountId: accountId,
              snapshotDate: today,
            },
          },
          update: snapshot,
          create: {
            ...snapshot,
            instagramAccountId: accountId,
            snapshotDate: today,
          },
        });
      }

      // 2. Recent media + per-post insights
      const media = await graphGet<{ data?: GraphMedia[] }>(
        'me/media',
        { fields: MEDIA_FIELDS, limit: String(MEDIA_SYNC_LIMIT) },
        token,
      );
      for (const item of media.data ?? []) {
        await this.syncMediaItem(accountId, item, token, today);
      }

      // 3. Account-level insights (trailing 30 days)
      const accountInsights = await this.fetchAccountInsights(token);
      await this.prisma.instagramAccount.update({
        where: { id: accountId },
        data: {
          reach30d: accountInsights.reach ?? null,
          views30d: accountInsights.views ?? null,
          accountsEngaged30d: accountInsights.accounts_engaged ?? null,
          totalInteractions30d: accountInsights.total_interactions ?? null,
          accountInsightsSyncedAt: new Date(),
          lastMediaSyncAt: new Date(),
        },
      });

      // 3b. All-time reel count (Meta has no total; page through the media list, at most every 6 hours)
      await this.refreshReelsCount(account, token);
      await this.refreshFollowerHistory(account, token);

      // 4. Follower demographics (Meta only returns these for accounts with 100+ followers)
      const demographics = await this.fetchDemographics(token);
      await this.saveDemographics(accountId, demographics, today);
      const hasDemographics = Object.values(demographics).some(
        (rows) => rows.length > 0,
      );

      await this.prisma.instagramAccount.update({
        where: { id: account.id },
        data: {
          supportsDemographics: hasDemographics,
          supportsCountryBreakdown: demographics.country.length > 0,
          supportsCityBreakdown: demographics.city.length > 0,
          syncStatus: hasDemographics ? SyncStatus.LIVE : SyncStatus.PARTIAL,
          lastInsightsSyncAt: new Date(),
          lastSuccessfulSyncAt: new Date(),
          lastSyncError: null,
        },
      });

      // 5. Facebook views of cross-posted content, if a Facebook Page is linked (never fails the sync).
      await this.facebookPages.syncViews(accountId);
    } catch (error) {
      if (error instanceof MetaApiError && error.requiresReauth) {
        await this.markReauthRequired(
          accountId,
          'Instagram access was revoked or expired. Please reconnect.',
        );
        return;
      }
      this.logger.error(
        `Sync failed for Instagram account ${accountId}: ${(error as Error).message}`,
      );
      await this.prisma.instagramAccount.update({
        where: { id: accountId },
        data: {
          syncStatus: SyncStatus.ERROR,
          lastSyncError: (error as Error).message,
        },
      });
    }
  }

  private async syncMediaItem(
    accountId: string,
    item: GraphMedia,
    token: string,
    today: Date,
  ) {
    const mediaData = {
      mediaType: item.media_type || 'IMAGE',
      mediaProductType: item.media_product_type ?? null,
      caption: item.caption ?? null,
      permalink: item.permalink ?? null,
      thumbnailUrl: item.thumbnail_url ?? null,
      mediaUrl: item.media_url ?? null,
      shortcode: item.shortcode ?? null,
      likeCount: item.like_count ?? null,
      commentsCount: item.comments_count ?? null,
      fetchedAt: new Date(),
    };
    const record = await this.prisma.instagramMedia.upsert({
      where: {
        instagramAccountId_igMediaId: {
          instagramAccountId: accountId,
          igMediaId: item.id,
        },
      },
      update: mediaData,
      create: {
        ...mediaData,
        instagramAccountId: accountId,
        igMediaId: item.id,
        publishedAt: item.timestamp ? new Date(item.timestamp) : new Date(),
      },
    });

    const metrics = await this.fetchMediaInsights(item.id, token);
    if (!metrics) return; // no insights available from Meta for this post; store nothing invented

    const values = {
      reach: metrics.reach ?? 0,
      views: metrics.views ?? null,
      plays: metrics.views ?? null,
      impressions: 0, // deprecated by Meta; kept only for schema compatibility
      likes: item.like_count ?? 0,
      comments: item.comments_count ?? 0,
      shares: metrics.shares ?? 0,
      saves: metrics.saved ?? 0,
      savedCount: metrics.saved ?? 0,
      snapshotAt: new Date(),
    };
    await this.prisma.instagramMediaMetric.upsert({
      where: {
        instagramMediaId_metricDate: {
          instagramMediaId: record.id,
          metricDate: today,
        },
      },
      update: values,
      create: {
        ...values,
        instagramMediaId: record.id,
        instagramAccountId: accountId,
        metricDate: today,
      },
    });
  }

  private async fetchMediaInsights(
    mediaId: string,
    token: string,
  ): Promise<Record<string, number> | null> {
    for (const metricSet of [MEDIA_METRICS, MEDIA_METRICS_FALLBACK]) {
      try {
        const response = await graphGet<InsightsResponse>(
          `${mediaId}/insights`,
          { metric: metricSet.join(',') },
          token,
        );
        return parseMetricValues(response);
      } catch (error) {
        if (error instanceof MetaApiError && error.requiresReauth) throw error;
      }
    }
    return null;
  }

  private async fetchAccountInsights(
    token: string,
  ): Promise<Partial<Record<AccountMetric, number>>> {
    const until = Math.floor(Date.now() / 1000);
    const since = until - ACCOUNT_INSIGHTS_WINDOW_DAYS * 24 * 3600;
    const params = {
      period: 'day',
      metric_type: 'total_value',
      since: String(since),
      until: String(until),
    };

    try {
      const response = await graphGet<InsightsResponse>(
        'me/insights',
        { ...params, metric: ACCOUNT_METRICS.join(',') },
        token,
      );
      return parseMetricValues(response);
    } catch (error) {
      if (error instanceof MetaApiError && error.requiresReauth) throw error;
    }

    // One metric may be unsupported for this account; fetch individually so the rest still sync.
    const result: Partial<Record<AccountMetric, number>> = {};
    for (const metric of ACCOUNT_METRICS) {
      try {
        const response = await graphGet<InsightsResponse>(
          'me/insights',
          { ...params, metric },
          token,
        );
        Object.assign(result, parseMetricValues(response));
      } catch (error) {
        if (error instanceof MetaApiError && error.requiresReauth) throw error;
      }
    }
    return result;
  }

  private async fetchDemographics(token: string) {
    const result = {} as Record<
      DemographicBreakdown,
      { key: string; value: number }[]
    >;
    for (const breakdown of DEMOGRAPHIC_BREAKDOWNS) {
      result[breakdown] = [];
      const base = {
        metric: 'follower_demographics',
        period: 'lifetime',
        metric_type: 'total_value',
        breakdown,
      };
      // Meta documents `timeframe` as required for demographic metrics; retry without it just in case.
      for (const params of [{ ...base, timeframe: 'this_month' }, base]) {
        try {
          const response = await graphGet<InsightsResponse>(
            'me/insights',
            params,
            token,
          );
          result[breakdown] = parseDemographicBreakdown(response);
          break;
        } catch (error) {
          if (error instanceof MetaApiError && error.requiresReauth)
            throw error;
        }
      }
    }
    return result;
  }

  private async saveDemographics(
    accountId: string,
    demographics: Record<
      DemographicBreakdown,
      { key: string; value: number }[]
    >,
    today: Date,
  ) {
    const rows: Prisma.InstagramAudienceSnapshotCreateManyInput[] = [
      ...demographics.age.map((row) => ({
        ...row,
        breakdownType: AudienceBreakdownType.AGE_GENDER,
      })),
      ...demographics.gender.map((row) => ({
        key: GENDER_LABELS[row.key] ?? row.key,
        value: row.value,
        breakdownType: AudienceBreakdownType.AGE_GENDER,
      })),
      ...demographics.country.map((row) => ({
        ...row,
        breakdownType: AudienceBreakdownType.COUNTRY,
      })),
      ...demographics.city.map((row) => ({
        ...row,
        breakdownType: AudienceBreakdownType.CITY,
      })),
    ].map((row) => ({
      ...row,
      instagramAccountId: accountId,
      snapshotDate: today,
    }));

    if (rows.length === 0) return; // keep the last real snapshot rather than wiping it

    await this.prisma.$transaction([
      this.prisma.instagramAudienceSnapshot.deleteMany({
        where: { instagramAccountId: accountId, snapshotDate: today },
      }),
      this.prisma.instagramAudienceSnapshot.createMany({ data: rows }),
    ]);
  }

  // ==========================================
  // Read APIs
  // ==========================================

  async listAccounts(orgId: string) {
    const orgAccounts = await this.prisma.instagramAccount.findMany({
      where: { organizationId: orgId, deletedAt: null },
      omit: PUBLIC_ACCOUNT_OMIT,
    });
    if (orgAccounts.length > 0) {
      return orgAccounts;
    }

    // No account of their own yet: show the creator's connected profile (the agency account).
    return this.listAgencyAccounts();
  }

  /** The agency's own connected Instagram account, shown to users without one of their own. */
  async listAgencyAccounts() {
    return this.prisma.instagramAccount.findMany({
      where: {
        deletedAt: null,
        status: 'active',
        connectionStatus: 'connected',
      },
      orderBy: { createdAt: 'asc' },
      take: 1,
      omit: PUBLIC_ACCOUNT_OMIT,
    });
  }

  /** Staff can view any account; clients only those listAccounts would show for their orgs. */
  async assertCanViewAccount(user: RequestUser, accountId: string) {
    if (STAFF_ROLES.includes(user.defaultRole)) return;

    for (const membership of user.memberships ?? []) {
      const visible = await this.listAccounts(membership.organizationId);
      if (visible.some((account) => account.id === accountId)) return;
    }
    // Every signed-in user may view the agency's own account (the default dashboard).
    const agency = await this.listAgencyAccounts();
    if (agency.some((account) => account.id === accountId)) return;
    throw new ForbiddenException('Access denied.');
  }

  async getProfile(accountId: string) {
    const account = await this.prisma.instagramAccount.findFirst({
      where: { id: accountId, deletedAt: null },
      omit: PUBLIC_ACCOUNT_OMIT,
    });
    if (!account) {
      throw new NotFoundException('Instagram account not found.');
    }
    return account;
  }

  async getMedia(accountId: string) {
    return this.prisma.instagramMedia.findMany({
      where: { instagramAccountId: accountId, deletedOnInstagramAt: null },
      orderBy: { publishedAt: 'desc' },
      take: 50,
      include: {
        mediaMetrics: { orderBy: { metricDate: 'desc' }, take: 1 },
      },
    });
  }

  /**
   * Public portfolio: the agency's latest posts and reels. Only display fields leave the server.
   * The account is PORTFOLIO_INSTAGRAM_USERNAME, or the first connected account (the agency's own).
   */
  async getPortfolioMedia(limit = PORTFOLIO_MEDIA_LIMIT) {
    const username = process.env.PORTFOLIO_INSTAGRAM_USERNAME;
    const account = await this.prisma.instagramAccount.findFirst({
      where: {
        deletedAt: null,
        status: 'active',
        connectionStatus: 'connected',
        ...(username ? { username } : {}),
      },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        username: true,
        profilePictureUrl: true,
        followersCount: true,
        mediaCount: true,
        reelsCount: true,
        contentPillars: true,
        views30d: true,
        reach30d: true,
        lastSuccessfulSyncAt: true,
      },
    });
    if (!account) {
      return { account: null, media: [] };
    }

    const media = await this.prisma.instagramMedia.findMany({
      where: {
        instagramAccountId: account.id,
        deletedOnInstagramAt: null,
        mediaType: { not: 'STORY' },
        permalink: { not: null },
      },
      orderBy: { publishedAt: 'desc' },
      take: Math.min(Math.max(limit, 1), PORTFOLIO_MEDIA_LIMIT),
      include: {
        mediaMetrics: {
          orderBy: { metricDate: 'desc' },
          take: 1,
          select: { views: true },
        },
      },
    });

    return {
      account: {
        username: account.username,
        profilePictureUrl: account.profilePictureUrl,
        followersCount: account.followersCount,
        mediaCount: account.mediaCount,
        reelsCount: account.reelsCount,
        pillars: account.contentPillars ?? null,
        views30d: account.views30d,
        reach30d: account.reach30d,
        syncedAt: account.lastSuccessfulSyncAt,
      },
      media: media
        .map((item) => {
          const isVideo =
            item.mediaType === 'VIDEO' || item.mediaProductType === 'REELS';
          return {
            id: item.igMediaId,
            kind: isVideo
              ? 'reel'
              : item.mediaType === 'CAROUSEL_ALBUM'
                ? 'carousel'
                : 'post',
            // Videos expose an mp4 as media_url; the cover image is thumbnail_url.
            imageUrl: isVideo ? item.thumbnailUrl : (item.mediaUrl ?? item.thumbnailUrl),
            permalink: item.permalink,
            caption: item.caption ? item.caption.slice(0, 300) : null,
            publishedAt: item.publishedAt,
            likeCount: item.likeCount,
            commentsCount: item.commentsCount,
            views: item.mediaMetrics[0]?.views ?? null,
          };
        })
        .filter((item) => item.imageUrl),
    };
  }

  private async refreshReelsCount(account: InstagramAccount, token: string) {
    const fresh =
      account.reelsCountedAt &&
      Date.now() - account.reelsCountedAt.getTime() < REELS_COUNT_INTERVAL_MS;
    if (fresh) return;
    try {
      const { reelsCount, pillars } = await summarizeMedia((path, params) =>
        graphGet<MediaPage>(path, params, token),
      );
      await this.prisma.instagramAccount.update({
        where: { id: account.id },
        data: { reelsCount, contentPillars: pillars, reelsCountedAt: new Date() },
      });
    } catch (error) {
      // A failed count keeps the previous value; it is not worth failing the sync.
      this.logger.warn(`Reel count failed: ${(error as Error).message}`);
    }
  }

  /** Rebuilds weekly and monthly follower totals from Meta's follows_and_unfollows metric. */
  private async refreshFollowerHistory(account: InstagramAccount, token: string) {
    const fresh =
      account.followerHistoryAt &&
      Date.now() - account.followerHistoryAt.getTime() < FOLLOWER_HISTORY_INTERVAL_MS;
    if (fresh) return;
    try {
      // Use the follower total from the profile just synced, so the walk-back starts from today's number.
      const current = await this.prisma.instagramAccount.findUniqueOrThrow({
        where: { id: account.id },
        select: { followersCount: true },
      });
      const followers = current.followersCount;
      if (followers === null) return;
      const now = new Date();
      const fetchChanges = async (windows: FollowerWindow[]) => {
        const changes: { gained: number; lost: number }[] = [];
        for (const window of windows) {
          const body = await graphGet<Parameters<typeof parseFollowsAndUnfollows>[0]>(
            'me/insights',
            {
              metric: 'follows_and_unfollows',
              period: 'day',
              metric_type: 'total_value',
              breakdown: 'follow_type',
              since: String(Math.floor(window.start.getTime() / 1000)),
              until: String(Math.floor(window.end.getTime() / 1000)),
            },
            token,
          );
          changes.push(parseFollowsAndUnfollows(body));
        }
        return changes;
      };
      const weeks = weeklyWindows(now);
      const months = monthlyWindows(now);
      const history: FollowerHistory = {
        weekly: buildFollowerPeriods(weeks, await fetchChanges(weeks), followers),
        monthly: buildFollowerPeriods(months, await fetchChanges(months), followers),
      };
      await this.prisma.instagramAccount.update({
        where: { id: account.id },
        data: { followerHistory: history, followerHistoryAt: now },
      });
    } catch (error) {
      // Keeps the previous history; not worth failing the sync.
      this.logger.warn(`Follower history failed: ${(error as Error).message}`);
    }
  }

  async getDemographics(accountId: string) {
    const latest = await this.prisma.instagramAudienceSnapshot.findFirst({
      where: { instagramAccountId: accountId },
      orderBy: { snapshotDate: 'desc' },
      select: { snapshotDate: true },
    });
    const empty = { age: [], gender: [], country: [], city: [] };
    if (!latest) return empty;

    const snapshots = await this.prisma.instagramAudienceSnapshot.findMany({
      where: {
        instagramAccountId: accountId,
        snapshotDate: latest.snapshotDate,
      },
      orderBy: { value: 'desc' },
    });

    const genderKeys = new Set(Object.values(GENDER_LABELS));
    const result: Record<
      'age' | 'gender' | 'country' | 'city',
      { name: string; value: number }[]
    > = {
      age: [],
      gender: [],
      country: [],
      city: [],
    };
    for (const snap of snapshots) {
      const entry = { name: snap.key, value: snap.value };
      if (snap.breakdownType === AudienceBreakdownType.COUNTRY)
        result.country.push(entry);
      else if (snap.breakdownType === AudienceBreakdownType.CITY)
        result.city.push(entry);
      else if (genderKeys.has(snap.key)) result.gender.push(entry);
      else result.age.push(entry);
    }
    result.age.sort((a, b) =>
      a.name.localeCompare(b.name, 'en', { numeric: true }),
    );
    return result;
  }

  /** Daily follower totals recorded by the sync (most recent 30 days, oldest first). */
  /**
   * Weekly and monthly follower totals (from Meta follows/unfollows), plus the
   * daily totals this app has recorded since Instagram was connected.
   */
  async getFollowerGrowth(accountId: string) {
    const account = await this.prisma.instagramAccount.findUnique({
      where: { id: accountId },
      select: { followerHistory: true, followerHistoryAt: true },
    });
    const history = (account?.followerHistory as FollowerHistory | null) ?? null;
    const snapshots = await this.prisma.instagramFollowerSnapshot.findMany({
      where: { instagramAccountId: accountId },
      orderBy: { snapshotDate: 'desc' },
      take: 30,
    });

    const daily = snapshots.reverse().map((snap) => ({
      date: snap.snapshotDate.toISOString().slice(0, 10),
      month: snap.snapshotDate.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      followers: snap.followersCount,
    }));

    return {
      daily,
      weekly: history?.weekly ?? [],
      monthly: history?.monthly ?? [],
      syncedAt: account?.followerHistoryAt ?? null,
    };
  }
}
