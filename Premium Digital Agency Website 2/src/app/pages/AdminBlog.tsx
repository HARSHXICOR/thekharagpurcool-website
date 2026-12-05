"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Eye, Filter, PenSquare, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isBlogAdmin } from "@/lib/roles";

type AdminBlogPostItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  category: string | null;
  status: "draft" | "published" | "archived" | string;
  publishedAt: string | null;
  readTimeMinutes: number;
  viewCount: number | string;
  updatedAt: string;
  author?: { fullName?: string | null } | null;
};

const STATUS_STYLES: Record<string, string> = {
  published: "bg-green-500/10 border-green-500/20 text-green-400",
  draft: "bg-yellow-500/10 border-yellow-500/20 text-yellow-400",
  archived: "bg-gray-500/10 border-gray-500/20 text-gray-400",
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

export function AdminBlog() {
  const { user, isLoading, fetchWithAuth } = useAuth();
  const router = useRouter();
  const canManage = isBlogAdmin(user?.defaultRole);
  // AuthContext recreates fetchWithAuth every render; keep the latest in a ref so
  // loadPosts stays stable and doesn't retrigger its effect on every render.
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  const [posts, setPosts] = useState<AdminBlogPostItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Only admins may manage the blog; everyone else is sent away.
  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.push("/login");
    } else if (!canManage) {
      router.push("/dashboard");
    }
  }, [user, isLoading, canManage, router]);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const url = new URL("/api/admin/blog-posts", window.location.origin);
      if (statusFilter) url.searchParams.set("status", statusFilter);
      if (search.trim()) url.searchParams.set("search", search.trim());

      const response = await fetchRef.current(url.toString());
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.message || "Failed to load blog posts.");
      }
      setPosts(payload);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Failed to load blog posts.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    if (!canManage) return;
    const timer = setTimeout(loadPosts, 250); // debounce search typing
    return () => clearTimeout(timer);
  }, [loadPosts, canManage]);

  async function setStatus(post: AdminBlogPostItem, status: "published" | "draft") {
    setBusyId(post.id);
    setErrorMsg(null);
    try {
      const response = await fetchWithAuth(`/api/admin/blog-posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Update failed.");
      await loadPosts();
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function deletePost(post: AdminBlogPostItem) {
    setBusyId(post.id);
    setErrorMsg(null);
    try {
      const response = await fetchWithAuth(`/api/admin/blog-posts/${post.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Delete failed.");
      }
      setPosts((current) => current.filter((item) => item.id !== post.id));
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Delete failed.");
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  }

  if (isLoading || !user || !canManage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
        <div
          className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"
          role="status"
          aria-label="Loading"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <section className="pt-32 pb-24 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl" />
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-6xl mx-auto"
          >
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
              <div>
                <div className="inline-flex items-center gap-2 glass-light px-3 py-1.5 rounded-full mb-4">
                  <Sparkles size={14} className="text-yellow-400" aria-hidden="true" />
                  <span className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold">
                    Content Console
                  </span>
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold leading-tight mb-2">
                  Blog <span className="text-gradient">Manager</span>
                </h1>
                <p className="text-sm md:text-base text-gray-400">
                  Write, publish and retire articles. Published posts appear on the public blog.
                </p>
              </div>

              <Link
                href="/admin/blog/new"
                className="inline-flex items-center gap-2 min-h-11 px-6 py-3 rounded-full gradient-purple-teal hover:glow-purple transition-all font-semibold"
              >
                <Plus size={18} aria-hidden="true" />
                New post
              </Link>
            </div>

            <div className="glass rounded-2xl p-4 border border-white/5 shadow-lg mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
              <label className="relative w-full md:w-80">
                <span className="sr-only">Search posts</span>
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-500">
                  <Search size={18} aria-hidden="true" />
                </span>
                <input
                  type="search"
                  placeholder="Search title or slug..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full min-h-11 pl-11 pr-4 py-3 rounded-xl glass-light border border-white/5 focus:border-purple-500/30 text-white placeholder-gray-500 text-sm focus:outline-none"
                />
              </label>

              <label className="relative">
                <span className="sr-only">Filter by status</span>
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 pointer-events-none">
                  <Filter size={14} aria-hidden="true" />
                </span>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="min-h-11 pl-9 pr-8 py-3 rounded-xl glass-light border border-white/5 text-sm text-white bg-transparent focus:outline-none"
                >
                  <option value="" className="bg-[#0a0a0f]">All statuses</option>
                  <option value="published" className="bg-[#0a0a0f]">Published</option>
                  <option value="draft" className="bg-[#0a0a0f]">Drafts</option>
                  <option value="archived" className="bg-[#0a0a0f]">Archived</option>
                </select>
              </label>
            </div>

            {errorMsg && (
              <p role="alert" className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {errorMsg}
              </p>
            )}

            {loading ? (
              <div className="glass rounded-2xl p-12 text-center text-gray-400">Loading posts…</div>
            ) : posts.length === 0 ? (
              <div className="glass rounded-2xl p-12 text-center">
                <p className="text-gray-400 mb-6">No posts yet.</p>
                <Link
                  href="/admin/blog/new"
                  className="inline-flex items-center gap-2 min-h-11 px-6 py-3 rounded-full glass-light hover:glass transition-all"
                >
                  <Plus size={18} aria-hidden="true" />
                  Write your first post
                </Link>
              </div>
            ) : (
              <ul className="space-y-4">
                {posts.map((post) => {
                  const busy = busyId === post.id;
                  return (
                    <li
                      key={post.id}
                      className="glass rounded-2xl border border-white/5 p-5 flex flex-col lg:flex-row lg:items-center gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span
                            className={`px-2.5 py-1 rounded-full border text-[11px] uppercase tracking-wider font-semibold ${
                              STATUS_STYLES[post.status] || STATUS_STYLES.archived
                            }`}
                          >
                            {post.status}
                          </span>
                          {post.category && (
                            <span className="text-xs text-gray-500">{post.category}</span>
                          )}
                        </div>
                        <h2 className="text-lg font-semibold truncate">{post.title}</h2>
                        <p className="text-xs text-gray-500 mt-1">
                          /blog/{post.slug} · Updated {formatDate(post.updatedAt)}
                          {post.publishedAt && ` · Published ${formatDate(post.publishedAt)}`}
                          {` · ${Number(post.viewCount) || 0} views`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {post.status === "published" && (
                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl glass-light hover:glass text-sm"
                          >
                            <Eye size={16} aria-hidden="true" />
                            View
                          </Link>
                        )}
                        <Link
                          href={`/admin/blog/${post.id}`}
                          className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl glass-light hover:glass text-sm"
                        >
                          <PenSquare size={16} aria-hidden="true" />
                          Edit
                        </Link>
                        {post.status === "published" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setStatus(post, "draft")}
                            className="min-h-11 px-4 rounded-xl glass-light hover:glass text-sm disabled:opacity-50"
                          >
                            Unpublish
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setStatus(post, "published")}
                            className="min-h-11 px-4 rounded-xl gradient-purple-teal text-sm font-semibold disabled:opacity-50"
                          >
                            Publish
                          </button>
                        )}
                        {confirmDeleteId === post.id ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => deletePost(post)}
                              className="min-h-11 px-4 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 text-sm font-semibold disabled:opacity-50"
                            >
                              Confirm delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-11 px-4 rounded-xl glass-light text-sm"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmDeleteId(post.id)}
                            className="inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl glass-light hover:bg-red-500/10 text-gray-400 hover:text-red-400 disabled:opacity-50"
                            aria-label={`Delete “${post.title}”`}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
}
