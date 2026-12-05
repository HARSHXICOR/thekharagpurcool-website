import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicBlogPost } from "@/lib/content";
import { BlogPost } from "../../pages/BlogPost";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublicBlogPost(slug);

  if (!post) {
    return { title: "Article not found | The Kharagpur Wala" };
  }

  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || undefined;

  return {
    title: `${title} | The Kharagpur Wala`,
    description,
    // The root layout sets the homepage as canonical; each article needs its own.
    alternates: { canonical: `https://thekharagpurwala.com/blog/${post.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: post.publishedAt || undefined,
      images: post.featuredImageUrl ? [post.featuredImageUrl] : undefined,
    },
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPublicBlogPost(slug);

  if (!post) {
    notFound();
  }

  return <BlogPost post={post} />;
}
