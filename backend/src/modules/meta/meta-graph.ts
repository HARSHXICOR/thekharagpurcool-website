/**
 * Thin helpers for the Instagram API with Instagram Login (graph.instagram.com).
 * Pure parsing functions live here so they can be unit tested without network access.
 */

export const META_GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v25.0';
export const GRAPH_BASE = 'https://graph.instagram.com';

export const INSTAGRAM_SCOPES = [
  'instagram_business_basic',
  'instagram_business_manage_insights',
  'instagram_business_manage_comments',
];

export const PROFILE_FIELDS =
  'id,user_id,username,name,biography,profile_picture_url,followers_count,follows_count,media_count,website,account_type';

export const MEDIA_FIELDS =
  'id,caption,media_type,media_product_type,media_url,permalink,thumbnail_url,timestamp,shortcode,like_count,comments_count';

/** Preferred post metrics; `impressions` is deprecated by Meta and intentionally not requested. */
export const MEDIA_METRICS = ['reach', 'saved', 'shares', 'views'];
/** Minimal set verified against the live API, used if Meta rejects the preferred set. */
export const MEDIA_METRICS_FALLBACK = ['reach', 'saved', 'shares'];

export const ACCOUNT_METRICS = [
  'reach',
  'views',
  'accounts_engaged',
  'total_interactions',
] as const;
export type AccountMetric = (typeof ACCOUNT_METRICS)[number];

export const DEMOGRAPHIC_BREAKDOWNS = [
  'age',
  'gender',
  'country',
  'city',
] as const;
export type DemographicBreakdown = (typeof DEMOGRAPHIC_BREAKDOWNS)[number];

export class MetaApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: number,
    readonly subcode?: number,
  ) {
    super(message);
    this.name = 'MetaApiError';
  }

  /** Token invalid, expired or permissions revoked: the user must reconnect. */
  get requiresReauth(): boolean {
    return this.code === 190 || this.status === 401;
  }
}

type GraphErrorBody = {
  error?: { message?: string; code?: number; error_subcode?: number };
  error_message?: string;
};

/** GET a Graph API path. The token is sent as a query parameter but never logged or echoed. */
export async function graphGet<T>(
  path: string,
  params: Record<string, string>,
  accessToken: string,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  const url = new URL(
    `${GRAPH_BASE}/${META_GRAPH_VERSION}/${path.replace(/^\//, '')}`,
  );
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  url.searchParams.set('access_token', accessToken);

  const response = await fetchImpl(url.toString());
  const body = (await response.json().catch(() => ({}))) as T & GraphErrorBody;

  if (!response.ok || body?.error) {
    throw new MetaApiError(
      body?.error?.message ||
        body?.error_message ||
        `Meta API request failed (${response.status})`,
      response.status,
      body?.error?.code,
      body?.error?.error_subcode,
    );
  }

  return body;
}

type InsightValue = {
  name: string;
  values?: { value?: unknown }[];
  total_value?: {
    value?: number;
    breakdowns?: {
      dimension_keys?: string[];
      results?: { dimension_values?: string[]; value?: number }[];
    }[];
  };
};

export type InsightsResponse = { data?: InsightValue[] };

/** Reads `{name: value}` from an insights response, supporting both `values[]` and `total_value`. */
export function parseMetricValues(
  response: InsightsResponse,
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const metric of response.data ?? []) {
    const raw = metric.total_value?.value ?? metric.values?.[0]?.value;
    if (typeof raw === 'number') {
      result[metric.name] = raw;
    }
  }
  return result;
}

/** Reads `[{key, value}]` from a `follower_demographics` response with one breakdown. */
export function parseDemographicBreakdown(
  response: InsightsResponse,
): { key: string; value: number }[] {
  const results =
    response.data?.[0]?.total_value?.breakdowns?.[0]?.results ?? [];
  return results
    .map((row) => ({
      key: row.dimension_values?.[row.dimension_values.length - 1] ?? '',
      value: Number(row.value ?? 0),
    }))
    .filter((row) => row.key !== '');
}

export const GENDER_LABELS: Record<string, string> = {
  M: 'Male',
  F: 'Female',
  U: 'Unknown',
};

export type MediaPage = {
  data?: {
    id: string;
    media_type?: string;
    media_product_type?: string;
    caption?: string;
    like_count?: number;
    comments_count?: number;
  }[];
  paging?: { cursors?: { after?: string }; next?: string };
};

/**
 * Content pillars for the About page. A post goes to the first pillar whose
 * pattern matches its caption (order matters: "hotel management course" is
 * education, not a restaurant). Posts matching none are the city, meme and
 * trend reels, counted as "viral". Partner names come from the account's
 * story highlights.
 */
export const CONTENT_PILLARS = [
  {
    key: 'automobile',
    pattern:
      /\b(cars?|bikes?|scooty|scooter|suv|kia|suzuki|maruti|toyota|tvs|honda|bigwing|ather|jawa|yamaha|royal enfield|harley|hyundai|mahindra|showroom|test ride|test drive|cc segment|mileage|automobile|bajaj|pulsar|triumph|tata motors|srija)\b/i,
  },
  {
    key: 'education',
    pattern:
      /\b(institute|coaching|school|college|academy|course|admission|students?|exams?|tuition|education|learnet|ica|don bosco|judo|training|smart comp\w*|computer centre|computer center|aakash|physics ?wall?ah|pwnsat|pw|neet|jee|university|iti|placed)\b/i,
  },
  {
    key: 'restaurant',
    pattern:
      /\b(cafe|café|restaurant|dining|resort|hotel|dhaba|buffet|lounge|thali|biryani|menu|charminar|china town|saffron|zam ?zam|little india|wonder|sibani|dream inn)\b/i,
  },
  {
    key: 'food',
    pattern:
      /\b(food|foodie|momos?|pizza|burgers?|shawarma|chicken|noodles|chowmein|maggi\w*|sandwich\w*|lassi|chai|coffee|cakes?|sweets?|rolls?|tandoori|paneer|kaba?bs?|kebabs?|ice ?cream|dessert|swiggy|zomato|thekua|tasty|chixter|fire kissed|cold monk|bitter ?sweet)\b/i,
  },
  {
    key: 'local',
    pattern:
      /\b(shop|store|mobiles?|electronics|fashion|zudio|decor|furniture|tattoo|gym|fitness|fitlab|salon|saree|jewel\w*|boutique|mall|bazar|bazaar|tijarat|sale|discount|optic\w*|eyewear|clear dekho|laundry|tumble dry|khosla|blinkit|oppo|vivo|samsung|iphone|apple|realme|wallpapers?|mini mall|dance|hair|sen technology)\b/i,
  },
  {
    key: 'events',
    pattern:
      /\b(puja|durga|diwali|holi|chhath|arghya|ganesh|ravan|dussehra|navratri|fest|festival|events?|launch|grand opening|inaugurat\w*|party|new year|mela|concert|celebrat\w*|eid|christmas|dhanteras|rally|kshitij)\b/i,
  },
] as const;

export type PillarKey = (typeof CONTENT_PILLARS)[number]['key'] | 'viral';
export type PillarTotals = { posts: number; likes: number; comments: number };
export type MediaSummary = { reelsCount: number; pillars: Record<PillarKey, PillarTotals> };

export function classifyCaption(caption: string | undefined | null): PillarKey {
  const text = caption ?? '';
  return CONTENT_PILLARS.find((pillar) => pillar.pattern.test(text))?.key ?? 'viral';
}

/** One pass over the whole media list: reel count plus per-pillar posts, likes and comments. */
export async function summarizeMedia(
  fetchPage: (path: string, params: Record<string, string>) => Promise<MediaPage>,
  maxPages = 50,
): Promise<MediaSummary> {
  const empty = (): PillarTotals => ({ posts: 0, likes: 0, comments: 0 });
  const pillars = Object.fromEntries(
    [...CONTENT_PILLARS.map((p) => p.key), 'viral'].map((key) => [key, empty()]),
  ) as Record<PillarKey, PillarTotals>;
  let reelsCount = 0;
  let after: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const response = await fetchPage('me/media', {
      fields: 'media_type,media_product_type,caption,like_count,comments_count',
      limit: '100',
      ...(after ? { after } : {}),
    });
    for (const item of response.data ?? []) {
      if (item.media_product_type === 'REELS') reelsCount++;
      const totals = pillars[classifyCaption(item.caption)];
      totals.posts++;
      totals.likes += item.like_count ?? 0;
      totals.comments += item.comments_count ?? 0;
    }
    after = response.paging?.next ? response.paging.cursors?.after : undefined;
    if (!after) break;
  }
  return { reelsCount, pillars };
}

/** Counts reels across the whole media list, following the `after` cursor. */
export async function countReels(
  fetchPage: (path: string, params: Record<string, string>) => Promise<MediaPage>,
  maxPages = 50,
): Promise<number> {
  return (await summarizeMedia(fetchPage, maxPages)).reelsCount;
}

// ---------------------------------------------------------------------------
// Follower history (weekly / monthly), rebuilt from Meta's follows_and_unfollows
// ---------------------------------------------------------------------------

export type FollowerWindow = { start: Date; end: Date; label: string };

export type FollowerPeriod = {
  start: string;
  end: string;
  label: string;
  /** Accounts that followed during the period. */
  gained: number;
  /** Accounts that unfollowed during the period. */
  lost: number;
  net: number;
  /** Follower total at the end of the period. */
  followers: number;
};

export type FollowerHistory = { weekly: FollowerPeriod[]; monthly: FollowerPeriod[] };

const DAY_MS = 24 * 60 * 60 * 1000;
/** India Standard Time is UTC+5:30 with no daylight saving, so month boundaries are fixed offsets. */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function shortDate(date: Date) {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  return `${ist.getUTCDate()} ${MONTH_LABELS[ist.getUTCMonth()]}`;
}

/** Contiguous 7-day windows ending at `now`, newest first. */
export function weeklyWindows(now: Date, count = 12): FollowerWindow[] {
  return Array.from({ length: count }, (_, i) => {
    const end = new Date(now.getTime() - i * 7 * DAY_MS);
    const start = new Date(end.getTime() - 7 * DAY_MS);
    return { start, end, label: shortDate(start) };
  });
}

/** Calendar months in IST, newest first; the current month ends at `now`. */
export function monthlyWindows(now: Date, count = 12): FollowerWindow[] {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const month = ist.getUTCMonth();
  return Array.from({ length: count }, (_, i) => {
    const start = new Date(Date.UTC(year, month - i, 1) - IST_OFFSET_MS);
    const end = i === 0 ? now : new Date(Date.UTC(year, month - i + 1, 1) - IST_OFFSET_MS);
    const startIst = new Date(start.getTime() + IST_OFFSET_MS);
    const label = `${MONTH_LABELS[startIst.getUTCMonth()]} ${String(startIst.getUTCFullYear()).slice(2)}`;
    return { start, end, label };
  });
}

/**
 * Walks back from today's follower total: the total at the end of each older
 * window is the newer total minus that newer window's net change.
 * `windows` and `changes` are newest first; the result is oldest first, for charts.
 */
export function buildFollowerPeriods(
  windows: FollowerWindow[],
  changes: { gained: number; lost: number }[],
  currentFollowers: number,
): FollowerPeriod[] {
  let followersAtEnd = currentFollowers;
  const periods = windows.map((window, i) => {
    const { gained, lost } = changes[i];
    const period: FollowerPeriod = {
      start: window.start.toISOString(),
      end: window.end.toISOString(),
      label: window.label,
      gained,
      lost,
      net: gained - lost,
      followers: followersAtEnd,
    };
    followersAtEnd -= gained - lost;
    return period;
  });
  return periods.reverse();
}

type FollowsResponse = {
  data?: {
    total_value?: {
      breakdowns?: { results?: { dimension_values?: string[]; value?: number }[] }[];
    };
  }[];
};

/** Follows (FOLLOWER) and unfollows (NON_FOLLOWER) between two instants. */
export function parseFollowsAndUnfollows(body: FollowsResponse) {
  const results = body.data?.[0]?.total_value?.breakdowns?.[0]?.results ?? [];
  const valueOf = (key: string) =>
    results.find((r) => r.dimension_values?.[0] === key)?.value ?? 0;
  return { gained: valueOf('FOLLOWER'), lost: valueOf('NON_FOLLOWER') };
}
