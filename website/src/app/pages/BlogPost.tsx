"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import { blogContentToMarkdown, type PublicBlogPostDetail } from "@/lib/content";
import { ImageWithFallback } from "../components/figma/ImageWithFallback";
import { BlogContent } from "../components/blog/BlogContent";

function formatDate(date?: string | null) {
  if (!date) return "Recently published";
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export function BlogPost({ post }: { post: PublicBlogPostDetail }) {
  const body = blogContentToMarkdown(post.content);

  return (
    <article className="min-h-screen pt-32 pb-24 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-3xl mx-auto"
        >
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 min-h-11 text-sm text-gray-400 hover:text-white transition-colors mb-8"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to all articles
          </Link>

          {post.category && (
            <div className="w-fit px-3 py-1.5 rounded-full glass-light text-sm mb-4">
              {post.category}
            </div>
          )}

          <h1 className="text-4xl md:text-6xl mb-6 leading-tight">{post.title}</h1>

          {post.excerpt && (
            <p className="text-xl text-gray-400 mb-6 leading-relaxed">{post.excerpt}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-500 mb-10">
            <span>By {post.author?.fullName || "The Kharagpur Wala"}</span>
            <span className="flex items-center gap-2">
              <Calendar size={16} aria-hidden="true" />
              <time dateTime={post.publishedAt || undefined}>
                {formatDate(post.publishedAt)}
              </time>
            </span>
            <span className="flex items-center gap-2">
              <Clock size={16} aria-hidden="true" />
              {post.readTimeMinutes || 1} min read
            </span>
          </div>
        </motion.div>

        {post.featuredImageUrl && (
          <div className="max-w-5xl mx-auto mb-12 rounded-3xl overflow-hidden glass">
            <ImageWithFallback
              src={post.featuredImageUrl}
              alt=""
              className="w-full max-h-[520px] object-cover"
            />
          </div>
        )}

        <div className="max-w-3xl mx-auto">
          <BlogContent body={body} />

          {post.tags && post.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2 mt-12" aria-label="Tags">
              {post.tags.map((tag) => (
                <li key={tag} className="px-3 py-1.5 rounded-full glass-light text-xs text-gray-300">
                  #{tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </article>
  );
}
