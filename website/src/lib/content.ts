import { fetchBackendJson } from "@/lib/backend";

export type PublicService = {
  id?: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  category: string;
  metadata?: Record<string, unknown> | null;
};

export type PricingFeature = {
  featureText: string;
  featureType: "included" | "excluded" | string;
  displayOrder?: number;
};

export type PublicPricingPlan = {
  id?: string;
  slug: string;
  name: string;
  tagline: string;
  billingModel: string;
  monthlyPrice: number | null;
  annualPrice: number | null;
  currency: string;
  isFeatured?: boolean;
  isActive?: boolean;
  displayOrder?: number;
  features: PricingFeature[];
};

export type PricingAddon = { id?: string; name: string; priceLabel: string };
export type PricingFaq = { id?: string; question: string; answer: string };
export type PricingPageContent = {
  plans: PublicPricingPlan[];
  addons: PricingAddon[];
  faqs: PricingFaq[];
};

export type PublicBlogPost = {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  featuredImageUrl?: string | null;
  category: string;
  tags?: string[];
  publishedAt?: string | null;
  readTimeMinutes?: number | null;
  author?: {
    fullName?: string | null;
  } | null;
};

export type BlogPostContent = {
  format?: "markdown" | string;
  body?: string;
  // Older posts (e.g. the seed data) store structured blocks instead of a body.
  blocks?: { type?: string; text?: string; items?: string[]; level?: number }[];
};

/** Normalises any stored blog content shape into the editor's Markdown text. */
export function blogContentToMarkdown(content: BlogPostContent | null | undefined): string {
  if (!content) return "";
  if (typeof content.body === "string") return content.body;
  if (!Array.isArray(content.blocks)) return "";

  return content.blocks
    .map((block) => {
      const text = block.text ?? "";
      switch (block.type) {
        case "heading":
          return `${block.level && block.level >= 3 ? "###" : "##"} ${text}`;
        case "quote":
          return `> ${text}`;
        case "list":
          return (block.items ?? []).map((item) => `- ${item}`).join("\n");
        default:
          return text;
      }
    })
    .filter(Boolean)
    .join("\n\n");
}

export type PublicBlogPostDetail = PublicBlogPost & {
  content: BlogPostContent | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  updatedAt?: string | null;
};

export type PublicCaseStudy = {
  id?: string;
  slug: string;
  title: string;
  clientDisplayName: string;
  industry: string;
  challenge: string;
  solution: string;
  results: Record<string, string | number>;
  durationLabel?: string | null;
};

export type PublicTestimonial = {
  id?: string;
  clientName: string;
  clientRole?: string | null;
  organizationName?: string | null;
  avatarUrl?: string | null;
  rating: number;
  quote: string;
};

export const fallbackServices: PublicService[] = [
  {
    slug: "instagram-promotions",
    name: "Instagram Promotions",
    shortDescription: "Boost your brand with targeted Instagram stories, posts, and collaborations.",
    description:
      "Custom promotion campaigns designed to showcase your brand, products, or profile to a highly active local audience.",
    category: "promotions",
  },
  {
    slug: "brand-collaborations",
    name: "Brand Collaborations",
    shortDescription: "Organic creator partnerships that feel native, memorable, and high-converting.",
    description:
      "Seamless brand storytelling across reels, stories, and feed content tailored to fit the creator voice.",
    category: "collaborations",
  },
  {
    slug: "local-business-marketing",
    name: "Local Business Marketing",
    shortDescription: "Hyper-local awareness campaigns built for cafes, shops, and service businesses.",
    description:
      "Increase footfall and capture attention across Paschim Midnapore through location-aware campaigns.",
    category: "local-marketing",
  },
  {
    slug: "event-promotions",
    name: "Event Promotions",
    shortDescription: "Countdowns, live coverage, and hype campaigns that get people to show up.",
    description:
      "High-energy event promotion strategies built to drive signups, attendance, and post-event recall.",
    category: "events",
  },
  {
    slug: "food-reviews",
    name: "Food Reviews",
    shortDescription: "Cinematic food content that gets people hungry and walking through the door.",
    description:
      "Engaging culinary reviews, restaurant showcases, and cafe spotlight reels that drive local demand.",
    category: "food",
  },
  {
    slug: "reel-promotions",
    name: "Reel Promotions",
    shortDescription: "Short-form video campaigns optimized for viral reach and repeat engagement.",
    description:
      "Cinematic reel production built around trends, strong hooks, and strategic distribution timing.",
    category: "reels",
  },
];

export const fallbackPricingPlans: PublicPricingPlan[] = [
  {
    slug: "starter-package",
    name: "Shoutout Starter",
    tagline: "Perfect for local shops in Kharagpur looking for a quick boost",
    billingModel: "monthly",
    monthlyPrice: 2999,
    annualPrice: 2399,
    currency: "INR",
    isFeatured: false,
    features: [
      { featureText: "1 Instagram Story with active Link/Tag", featureType: "included" },
      { featureText: "1 Static or Carousel Post promotion", featureType: "included" },
      { featureText: "24-hour post duration", featureType: "included" },
      { featureText: "Premium cinematic reels", featureType: "excluded" },
    ],
  },
  {
    slug: "growth-package",
    name: "Viral Reel Booster",
    tagline: "Most popular for cafes, launches, and creator-led promotions",
    billingModel: "monthly",
    monthlyPrice: 9999,
    annualPrice: 7999,
    currency: "INR",
    isFeatured: true,
    features: [
      { featureText: "1 Premium Cinematic Reel", featureType: "included" },
      { featureText: "2 Instagram Stories with link/tag", featureType: "included" },
      { featureText: "Custom caption and hashtag strategy", featureType: "included" },
      { featureText: "Detailed post-campaign performance insights", featureType: "included" },
    ],
  },
  {
    slug: "mega-event-coverage",
    name: "Mega Event Coverage",
    tagline: "Built for festivals, openings, college events, and local buzz",
    billingModel: "monthly",
    monthlyPrice: 19999,
    annualPrice: 15999,
    currency: "INR",
    features: [
      { featureText: "Live on-ground coverage", featureType: "included" },
      { featureText: "1 Cinematic event recap reel", featureType: "included" },
      { featureText: "Pre-event countdown and giveaway support", featureType: "included" },
      { featureText: "Detailed event analytics report", featureType: "included" },
    ],
  },
];

export const fallbackBlogPosts: PublicBlogPost[] = [
  {
    slug: "viral-marketing-kharagpur",
    title: "The Ultimate Guide to Viral Marketing Targeting IIT Kharagpur Students",
    excerpt:
      "Learn the exact triggers that get student communities sharing posts and turning local campaigns into citywide buzz.",
    featuredImageUrl:
      "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=1200&h=600&fit=crop",
    category: "marketing",
    publishedAt: "2026-04-10T00:00:00.000Z",
    readTimeMinutes: 8,
    author: { fullName: "The Kharagpur Wala" },
  },
  {
    slug: "instagram-algorithm-2026",
    title: "Instagram Algorithm 2026: What Actually Works for Local Creators",
    excerpt:
      "The latest updates to Reels discovery and how local creators can position posts for better organic lift.",
    featuredImageUrl:
      "https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?w=600&h=400&fit=crop",
    category: "social media",
    publishedAt: "2026-04-08T00:00:00.000Z",
    readTimeMinutes: 8,
    author: { fullName: "The Kharagpur Wala" },
  },
  {
    slug: "engagement-rate-vs-followers",
    title: "Why Engagement Rate Matters More Than Follower Count for Brand Collabs",
    excerpt:
      "Understanding the engagement signals that actually move purchase intent for local sponsors and creator businesses.",
    featuredImageUrl:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&h=400&fit=crop",
    category: "analytics",
    publishedAt: "2026-03-28T00:00:00.000Z",
    readTimeMinutes: 7,
    author: { fullName: "The Kharagpur Wala" },
  },
];

export const fallbackCaseStudies: PublicCaseStudy[] = [
  {
    slug: "cafe-mocha-launch-success",
    title: "How Cafe Mocha Scaled Footfalls by 180%",
    clientDisplayName: "Cafe Mocha Kharagpur",
    industry: "Food & Beverage",
    challenge: "Newly opened cafe struggling for local awareness and repeat foot traffic.",
    solution: "Cinematic food reels, geo-targeted stories, and creator-led social proof.",
    results: {
      footfall_growth: "180%",
      reels_views: "120K+",
      engagement_rate: "12.3%",
    },
    durationLabel: "1 month",
  },
  {
    slug: "kgp-gold-gym-growth",
    title: "How KGP Gold Gym Turned Social Attention into Membership Growth",
    clientDisplayName: "KGP Gold Gym",
    industry: "Fitness & Lifestyle",
    challenge: "Low engagement and stagnant membership registrations.",
    solution: "Facility walkthrough reels, local offer campaigns, and creator-hosted promotions.",
    results: {
      followers_growth: "608%",
      monthly_reach: "420K",
      new_signups: "120/month",
    },
    durationLabel: "2 months",
  },
];

export const fallbackTestimonials: PublicTestimonial[] = [
  {
    clientName: "Priya Sharma",
    clientRole: "Founder",
    organizationName: "Cafe Mocha Kharagpur",
    avatarUrl:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop",
    rating: 5,
    quote:
      "Their food review reel went viral and we had queues outside our cafe for weeks. It genuinely moved business.",
  },
  {
    clientName: "Rahul Sen",
    clientRole: "Organizer",
    organizationName: "Paschim Midnapore Youth Festival",
    avatarUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop",
    rating: 5,
    quote:
      "The hype they built through reels and ticket giveaways was spectacular. Reach went through the roof and attendance followed.",
  },
  {
    clientName: "Aniket Das",
    clientRole: "Founder",
    organizationName: "KGP Gold Gym",
    avatarUrl:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop",
    rating: 5,
    quote:
      "Highly creative content that actually drives business outcomes, not just vanity numbers.",
  },
];

async function safeFetch<T>(path: string, fallback: T): Promise<T> {
  try {
    return await fetchBackendJson<T>(path);
  } catch (error) {
    console.warn(`Falling back to static content for ${path}`, error);
    return fallback;
  }
}

export async function getPublicServices() {
  return safeFetch<PublicService[]>("/services", fallbackServices);
}

export async function getPublicPricingPlans() {
  return safeFetch<PublicPricingPlan[]>("/pricing-plans", fallbackPricingPlans);
}

/** Plans, add-ons and FAQs, edited by admins at /admin/pricing. Refreshes every minute. */
export async function getPricingPage(): Promise<PricingPageContent> {
  try {
    return await fetchBackendJson<PricingPageContent>("/pricing-page", { next: { revalidate: 60 } });
  } catch (error) {
    console.warn("Falling back to static content for /pricing-page", error);
    return { plans: fallbackPricingPlans, addons: [], faqs: [] };
  }
}

export async function getPublicBlogPosts() {
  try {
    // Short revalidation so newly published posts appear quickly.
    return await fetchBackendJson<PublicBlogPost[]>("/blog-posts", {
      next: { revalidate: 60 },
    });
  } catch (error) {
    console.warn("Falling back to static content for /blog-posts", error);
    return fallbackBlogPosts;
  }
}

/** Returns null when the post does not exist or is not published. */
export async function getPublicBlogPost(slug: string) {
  try {
    return await fetchBackendJson<PublicBlogPostDetail>(
      `/blog-posts/${encodeURIComponent(slug)}`,
      { next: { revalidate: 60 } },
    );
  } catch (error) {
    console.warn(`Unable to load blog post ${slug}`, error);
    return null;
  }
}

export async function getPublicCaseStudies() {
  return safeFetch<PublicCaseStudy[]>("/case-studies", fallbackCaseStudies);
}

export async function getPublicTestimonials() {
  try {
    // Short revalidation so a review an admin just approved appears within a minute.
    return await fetchBackendJson<PublicTestimonial[]>("/testimonials", {
      next: { revalidate: 60 },
    });
  } catch (error) {
    console.warn("Falling back to static content for /testimonials", error);
    return fallbackTestimonials;
  }
}

export type PortfolioMediaItem = {
  id: string;
  kind: "reel" | "carousel" | "post";
  imageUrl: string;
  permalink: string;
  caption: string | null;
  publishedAt: string;
  likeCount: number | null;
  commentsCount: number | null;
  views: number | null;
};

export type PillarKey = "automobile" | "education" | "restaurant" | "food" | "local" | "events" | "viral";
export type PillarTotals = { posts: number; likes: number; comments: number };

export type InstagramStats = {
  username: string;
  profilePictureUrl: string | null;
  followersCount: number | null;
  mediaCount: number | null;
  reelsCount: number | null;
  /** Posts, likes and comments per content pillar, classified from captions (backend CONTENT_PILLARS). */
  pillars: Record<PillarKey, PillarTotals> | null;
  views30d: number | null;
  reach30d: number | null;
  syncedAt: string | null;
};

export type PortfolioFeed = {
  account: InstagramStats | null;
  media: PortfolioMediaItem[];
};

/** Latest real posts and reels from the agency's Instagram (synced hourly from the Meta API). */
export async function getPortfolioFeed(): Promise<PortfolioFeed> {
  try {
    return await fetchBackendJson<PortfolioFeed>("/meta/portfolio?limit=24", {
      next: { revalidate: 300 },
    });
  } catch (error) {
    console.warn("Unable to load the Instagram portfolio feed", error);
    return { account: null, media: [] };
  }
}

/** Account-level numbers from Meta for the public site (followers, posts, reels, 30-day views). */
export async function getInstagramStats(): Promise<InstagramStats | null> {
  try {
    const feed = await fetchBackendJson<PortfolioFeed>("/meta/portfolio?limit=1", {
      next: { revalidate: 300 },
    });
    return feed.account;
  } catch (error) {
    console.warn("Unable to load Instagram stats", error);
    return null;
  }
}
