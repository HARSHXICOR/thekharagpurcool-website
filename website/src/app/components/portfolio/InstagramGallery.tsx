"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Eye, Heart, MessageCircle, Clapperboard, Layers, Image as ImageIcon, Instagram, ArrowUpRight } from "lucide-react";
import type { PortfolioFeed, PortfolioMediaItem } from "@/lib/content";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "reel", label: "Reels" },
  { key: "post", label: "Posts" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

const KIND_META: Record<PortfolioMediaItem["kind"], { label: string; icon: typeof Clapperboard }> = {
  reel: { label: "Reel", icon: Clapperboard },
  carousel: { label: "Carousel", icon: Layers },
  post: { label: "Post", icon: ImageIcon },
};

function compact(value: number) {
  return new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** The agency's latest real posts and reels, straight from Instagram. Each card opens the post on Instagram. */
export function InstagramGallery({ feed }: { feed: PortfolioFeed }) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const username = feed.account?.username;
  const profileUrl = username ? `https://www.instagram.com/${username}/` : "https://www.instagram.com/";

  const items = feed.media.filter((item) =>
    filter === "all" ? true : filter === "reel" ? item.kind === "reel" : item.kind !== "reel",
  );

  return (
    <section className="pb-24" aria-labelledby="latest-work-heading">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 id="latest-work-heading" className="text-3xl md:text-4xl mb-2">
              Latest <span className="text-gradient">Reels & Posts</span>
            </h2>
            <p className="text-gray-400">
              {username ? (
                <>Live from <span className="text-white">@{username}</span> on Instagram</>
              ) : (
                "Live from our Instagram"
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2" role="group" aria-label="Filter by type">
              {FILTERS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={filter === key}
                  className={`min-h-11 px-5 rounded-full text-sm transition-all ${
                    filter === key ? "gradient-purple-teal" : "glass-light hover:glass"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-11 px-5 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm"
            >
              <Instagram size={16} />
              Follow
            </a>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="glass rounded-3xl p-10 text-center text-gray-400">
            {feed.media.length === 0 ? (
              <>
                Our latest work lives on Instagram.{" "}
                <a href={profileUrl} target="_blank" rel="noopener noreferrer" className="text-purple-300 underline underline-offset-4">
                  See it there
                </a>
                .
              </>
            ) : (
              "Nothing in this category yet."
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {items.map((item, index) => {
              const kind = KIND_META[item.kind];
              const KindIcon = kind.icon;
              const caption = item.caption?.split("\n")[0]?.trim() || `${kind.label} on Instagram`;
              return (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(index, 8) * 0.04 }}
                >
                  <a
                    href={item.permalink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block glass rounded-2xl overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-400"
                    aria-label={`${kind.label}: ${caption}. Opens on Instagram`}
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-white/5">
                      {/* eslint-disable-next-line @next/next/no-img-element -- Instagram CDN URLs rotate; no Next image optimisation */}
                      <img
                        src={item.imageUrl}
                        alt=""
                        loading={index < 4 ? "eager" : "lazy"}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 motion-reduce:group-hover:scale-100 transition-transform duration-500"
                      />
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur text-xs">
                        <KindIcon size={12} aria-hidden="true" />
                        {kind.label}
                      </span>
                      <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 backdrop-blur flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </span>
                      <div className="absolute inset-x-0 bottom-0 p-3 pt-10 bg-gradient-to-t from-black/80 to-transparent flex items-center gap-3 text-xs tabular-nums">
                        {item.views !== null && (
                          <span className="inline-flex items-center gap-1">
                            <Eye size={13} aria-hidden="true" />
                            {compact(item.views)}
                            <span className="sr-only">views</span>
                          </span>
                        )}
                        {item.likeCount !== null && (
                          <span className="inline-flex items-center gap-1">
                            <Heart size={13} aria-hidden="true" />
                            {compact(item.likeCount)}
                            <span className="sr-only">likes</span>
                          </span>
                        )}
                        {item.commentsCount !== null && (
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle size={13} aria-hidden="true" />
                            {compact(item.commentsCount)}
                            <span className="sr-only">comments</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-3 md:p-4">
                      <p className="text-sm text-gray-200 line-clamp-2 min-h-[2.5rem]">{caption}</p>
                      <p className="mt-1 text-xs text-gray-500">{formatDate(item.publishedAt)}</p>
                    </div>
                  </a>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
