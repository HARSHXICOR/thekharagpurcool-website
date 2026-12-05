"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, PenLine } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isBlogAdmin } from "@/lib/roles";
import { BlogContent } from "../components/blog/BlogContent";
import { CoverImageField } from "../components/blog/CoverImageField";
import { SendPostPanel } from "../components/newsletter/SendPostPanel";
import { blogContentToMarkdown } from "@/lib/content";

type EditorStatus = "draft" | "published" | "archived";

type FormState = {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string;
  featuredImageUrl: string;
  body: string;
  seoTitle: string;
  seoDescription: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  slug: "",
  excerpt: "",
  category: "",
  tags: "",
  featuredImageUrl: "",
  body: "",
  seoTitle: "",
  seoDescription: "",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 160);
}

const inputClass =
  "w-full min-h-11 px-4 py-3 rounded-xl glass-light border border-white/5 focus:border-purple-500/40 text-white placeholder-gray-500 text-sm focus:outline-none";

export function AdminBlogEditor({ postId }: { postId?: string }) {
  const { user, isLoading, fetchWithAuth } = useAuth();
  const router = useRouter();
  const canManage = isBlogAdmin(user?.defaultRole);
  const isNew = !postId;
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [status, setStatus] = useState<EditorStatus>("draft");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [loadingPost, setLoadingPost] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.push("/login");
    } else if (!canManage) {
      router.push("/dashboard");
    }
  }, [user, isLoading, canManage, router]);

  useEffect(() => {
    if (!postId || !canManage) return;
    let cancelled = false;

    (async () => {
      try {
        const response = await fetchRef.current(`/api/admin/blog-posts/${postId}`);
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Failed to load post.");
        if (cancelled) return;

        setForm({
          title: payload.title ?? "",
          slug: payload.slug ?? "",
          excerpt: payload.excerpt ?? "",
          category: payload.category ?? "",
          tags: (payload.tags ?? []).join(", "),
          featuredImageUrl: payload.featuredImageUrl ?? "",
          body: blogContentToMarkdown(payload.content),
          seoTitle: payload.seoTitle ?? "",
          seoDescription: payload.seoDescription ?? "",
        });
        setStatus(payload.status);
      } catch (error) {
        if (!cancelled) {
          setMessage({
            text: error instanceof Error ? error.message : "Failed to load post.",
            error: true,
          });
        }
      } finally {
        if (!cancelled) setLoadingPost(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [postId, canManage]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (key === "title" && !slugTouched) {
        next.slug = slugify(String(value));
      }
      return next;
    });
  }

  async function save(nextStatus: EditorStatus) {
    setMessage(null);

    if (!form.title.trim() || !form.slug.trim() || !form.body.trim()) {
      setMessage({ text: "Title, slug and content are required.", error: true });
      return;
    }

    // null (not undefined) so clearing a field on edit actually clears it.
    const optional = (value: string) => (value.trim() ? value.trim() : null);
    const body = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      excerpt: optional(form.excerpt),
      category: optional(form.category),
      tags: form.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      featuredImageUrl: optional(form.featuredImageUrl),
      content: { format: "markdown", body: form.body },
      seoTitle: optional(form.seoTitle),
      seoDescription: optional(form.seoDescription),
      status: nextStatus,
    };

    setSaving(true);
    try {
      const response = await fetchRef.current(
        isNew ? "/api/admin/blog-posts" : `/api/admin/blog-posts/${postId}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Save failed.");

      setStatus(nextStatus);
      if (isNew) {
        router.replace(`/admin/blog/${payload.id}`);
        return;
      }
      setMessage({
        text: nextStatus === "published" ? "Published. It is now live on the blog." : "Saved.",
        error: false,
      });
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Save failed.",
        error: true,
      });
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !user || !canManage || loadingPost) {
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

  const isPublished = status === "published";

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <section className="pt-32 pb-24">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <Link
              href="/admin/blog"
              className="inline-flex items-center gap-2 min-h-11 text-sm text-gray-400 hover:text-white mb-6"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              All posts
            </Link>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
              <div>
                <h1 className="text-3xl md:text-4xl font-extrabold">
                  {isNew ? "New post" : "Edit post"}
                </h1>
                {!isNew && (
                  <p className="text-sm text-gray-400 mt-1">
                    Status: <span className="text-white font-semibold">{status}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowPreview((value) => !value)}
                  className="inline-flex items-center gap-2 min-h-11 px-4 rounded-xl glass-light hover:glass text-sm"
                  aria-pressed={showPreview}
                >
                  {showPreview ? <PenLine size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  {showPreview ? "Edit" : "Preview"}
                </button>
                {isPublished ? (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => save("draft")}
                      className="min-h-11 px-4 rounded-xl glass-light hover:glass text-sm disabled:opacity-50"
                    >
                      Unpublish
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => save("published")}
                      className="min-h-11 px-5 rounded-xl gradient-purple-teal text-sm font-semibold disabled:opacity-50"
                    >
                      {saving ? "Saving…" : "Update post"}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => save("draft")}
                      className="min-h-11 px-4 rounded-xl glass-light hover:glass text-sm disabled:opacity-50"
                    >
                      {saving ? "Saving…" : "Save draft"}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => save("published")}
                      className="min-h-11 px-5 rounded-xl gradient-purple-teal text-sm font-semibold disabled:opacity-50"
                    >
                      Publish
                    </button>
                  </>
                )}
              </div>
            </div>

            {message && (
              <p
                role={message.error ? "alert" : "status"}
                className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
                  message.error
                    ? "border-red-500/20 bg-red-500/10 text-red-400"
                    : "border-green-500/20 bg-green-500/10 text-green-400"
                }`}
              >
                {message.text}
              </p>
            )}

            {showPreview ? (
              <div className="glass rounded-3xl p-8 md:p-12">
                <h2 className="text-4xl mb-4">{form.title || "Untitled"}</h2>
                {form.excerpt && <p className="text-xl text-gray-400 mb-8">{form.excerpt}</p>}
                <BlogContent body={form.body} />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 glass rounded-2xl p-6 space-y-5">
                  <div>
                    <label htmlFor="blog-title" className="block text-sm text-gray-300 mb-2">
                      Title
                    </label>
                    <input
                      id="blog-title"
                      value={form.title}
                      onChange={(event) => update("title", event.target.value)}
                      maxLength={220}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="blog-excerpt" className="block text-sm text-gray-300 mb-2">
                      Excerpt
                    </label>
                    <textarea
                      id="blog-excerpt"
                      value={form.excerpt}
                      onChange={(event) => update("excerpt", event.target.value)}
                      maxLength={500}
                      rows={2}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="blog-body" className="block text-sm text-gray-300 mb-2">
                      Content
                    </label>
                    <p id="blog-body-help" className="text-xs text-gray-500 mb-2">
                      Separate paragraphs with a blank line. Use <code>## </code> for headings,{" "}
                      <code>- </code> for bullet points, <code>&gt; </code> for quotes and{" "}
                      <code>**bold**</code> for emphasis.
                    </p>
                    <textarea
                      id="blog-body"
                      aria-describedby="blog-body-help"
                      value={form.body}
                      onChange={(event) => update("body", event.target.value)}
                      rows={20}
                      required
                      className={`${inputClass} font-mono leading-relaxed`}
                    />
                  </div>
                </div>

                <div className="glass rounded-2xl p-6 space-y-5 h-fit">
                  <div>
                    <label htmlFor="blog-slug" className="block text-sm text-gray-300 mb-2">
                      URL slug
                    </label>
                    <input
                      id="blog-slug"
                      value={form.slug}
                      onChange={(event) => {
                        setSlugTouched(true);
                        update("slug", slugify(event.target.value));
                      }}
                      maxLength={160}
                      required
                      className={inputClass}
                    />
                    <p className="text-xs text-gray-500 mt-1 break-all">/blog/{form.slug || "…"}</p>
                  </div>

                  <div>
                    <label htmlFor="blog-category" className="block text-sm text-gray-300 mb-2">
                      Category
                    </label>
                    <input
                      id="blog-category"
                      value={form.category}
                      onChange={(event) => update("category", event.target.value)}
                      maxLength={60}
                      placeholder="e.g. marketing"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="blog-tags" className="block text-sm text-gray-300 mb-2">
                      Tags (comma separated)
                    </label>
                    <input
                      id="blog-tags"
                      value={form.tags}
                      onChange={(event) => update("tags", event.target.value)}
                      className={inputClass}
                    />
                  </div>

                  {postId && (
                    <SendPostPanel postId={postId} isPublished={status === "published"} fetchWithAuth={fetchWithAuth} />
                  )}

                  <CoverImageField
                    value={form.featuredImageUrl}
                    onChange={(url) => update("featuredImageUrl", url)}
                    fetchWithAuth={fetchWithAuth}
                    category={form.category}
                    inputClass={inputClass}
                  />

                  <div>
                    <label htmlFor="blog-seo-title" className="block text-sm text-gray-300 mb-2">
                      SEO title
                    </label>
                    <input
                      id="blog-seo-title"
                      value={form.seoTitle}
                      onChange={(event) => update("seoTitle", event.target.value)}
                      maxLength={220}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="blog-seo-desc" className="block text-sm text-gray-300 mb-2">
                      SEO description
                    </label>
                    <textarea
                      id="blog-seo-desc"
                      value={form.seoDescription}
                      onChange={(event) => update("seoDescription", event.target.value)}
                      maxLength={320}
                      rows={3}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
