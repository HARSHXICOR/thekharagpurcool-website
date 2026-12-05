"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, MessageSquareQuote, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isBlogAdmin } from "@/lib/roles";
import { StarDisplay } from "../components/reviews/StarRating";

type AdminReview = {
  id: string;
  rating: number;
  quote: string;
  clientName: string;
  clientRole: string | null;
  organizationName: string | null;
  status: "pending" | "published" | "rejected" | string;
  updatedAt: string;
  reviewedAt: string | null;
  user?: { email?: string | null } | null;
};

const TABS = [
  { key: "pending", label: "Waiting" },
  { key: "published", label: "Published" },
  { key: "rejected", label: "Rejected" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(date));
}

/** Admins approve or reject client reviews. Approved ones appear in the home page testimonials. */
export function AdminReviews() {
  const { user, isLoading, fetchWithAuth } = useAuth();
  const router = useRouter();
  const canManage = isBlogAdmin(user?.defaultRole);
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  const [tab, setTab] = useState<TabKey>("pending");
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) router.push("/login");
    else if (!canManage) router.push("/dashboard");
  }, [user, isLoading, canManage, router]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchRef.current(`/api/admin/reviews?status=${tab}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Failed to load reviews.");
      setReviews(payload.reviews);
      setCounts(payload.counts ?? {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    if (canManage) void load();
  }, [load, canManage]);

  async function moderate(review: AdminReview, status: "published" | "rejected") {
    setBusyId(review.id);
    setError(null);
    try {
      const response = await fetchWithAuth(`/api/admin/reviews/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Update failed.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading || !user || !canManage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" role="status" aria-label="Loading" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-32 pb-24">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="flex items-start gap-3 mb-8">
          <div className="w-12 h-12 rounded-xl glass-light flex items-center justify-center text-yellow-400 shrink-0">
            <MessageSquareQuote size={24} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl mb-1">Client Reviews</h1>
            <p className="text-gray-400">Approve reviews to show them in the testimonials on the home page.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Review status">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`min-h-11 px-5 rounded-full text-sm transition-all ${tab === key ? "gradient-purple-teal" : "glass-light hover:glass"}`}
            >
              {label}
              <span className="ml-2 tabular-nums opacity-80">{counts[key] ?? 0}</span>
            </button>
          ))}
        </div>

        {error && (
          <p className="mb-4 text-sm text-red-400" role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <div className="space-y-4" aria-label="Loading reviews">
            {[0, 1].map((i) => (
              <div key={i} className="h-32 rounded-2xl bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center text-gray-400">
            {tab === "pending" ? "No reviews waiting for approval." : `No ${tab} reviews.`}
          </div>
        ) : (
          <ul className="space-y-4">
            {reviews.map((review) => (
              <li key={review.id} className="glass rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="font-semibold">{review.clientName}</div>
                    <div className="text-sm text-gray-400">
                      {[review.clientRole, review.organizationName].filter(Boolean).join(" · ")}
                      {review.user?.email && <span className="text-gray-500"> · {review.user.email}</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <StarDisplay rating={review.rating} />
                    <div className="text-xs text-gray-500 mt-1">Updated {formatDate(review.updatedAt)}</div>
                  </div>
                </div>
                <p className="text-gray-200 whitespace-pre-line">{review.quote}</p>

                <div className="mt-4 flex flex-wrap gap-3">
                  {review.status !== "published" && (
                    <button
                      type="button"
                      onClick={() => moderate(review, "published")}
                      disabled={busyId === review.id}
                      className="min-h-11 px-5 rounded-full bg-green-500/15 border border-green-500/30 text-green-300 hover:bg-green-500/25 inline-flex items-center gap-2 text-sm disabled:opacity-50"
                    >
                      <Check size={16} aria-hidden="true" />
                      Approve & publish
                    </button>
                  )}
                  {review.status !== "rejected" && (
                    <button
                      type="button"
                      onClick={() => moderate(review, "rejected")}
                      disabled={busyId === review.id}
                      className="min-h-11 px-5 rounded-full bg-red-500/10 border border-red-500/25 text-red-300 hover:bg-red-500/20 inline-flex items-center gap-2 text-sm disabled:opacity-50"
                    >
                      <X size={16} aria-hidden="true" />
                      {review.status === "published" ? "Unpublish" : "Reject"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
