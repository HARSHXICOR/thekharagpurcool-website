import { MetadataRoute } from "next";
import { getPublicBlogPosts, fallbackBlogPosts } from "@/lib/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://thekharagpurwala.com";

  // Static core routes
  const routes = ["", "/about", "/services", "/portfolio", "/pricing", "/blog", "/contact", "/privacy", "/terms", "/data-deletion"].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : route === "/privacy" || route === "/terms" || route === "/data-deletion" ? 0.3 : 0.8,
  }));

  // Published blog articles (skip static fallback posts, which have no article page)
  const posts = await getPublicBlogPosts();
  const blogRoutes =
    posts === fallbackBlogPosts
      ? []
      : posts.map((post) => ({
          url: `${baseUrl}/blog/${post.slug}`,
          lastModified: post.publishedAt ? new Date(post.publishedAt) : new Date(),
          changeFrequency: "monthly" as const,
          priority: 0.6,
        }));

  return [...routes, ...blogRoutes];
}
