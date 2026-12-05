"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, MessageSquareQuote, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { StarDisplay } from "./StarRating";

type PendingReview = {
  id: string;
  rating: number;
  quote: string;
  clientName: string;
  clientRole: string | null;
  organizationName: string | null;
};

const SHOWN = 3;

/** Dashboard panel for admins: reviews waiting for approval, with approve/reject in place. */
export function AdminReviewsPanel() {
  const { fetchWithAuth } = useAuth();
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  const [reviews, setReviews] = useState<PendingReview[]>([]);
  const [publishedCount, setPublishedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await fetchRef.current("/api/admin/reviews?status=pending");
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Failed to load reviews.");
      setReviews(payload.reviews);
      setPublishedCount(payload.counts?.published ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function moderate(id: string, status: "published" | "rejected") {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetchWithAuth(`/api/admin/reviews/${id}`, {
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

  return (
    <section className="glass rounded-2xl p-6" aria-labelledby="admin-reviews-heading">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl glass-light flex items-center justify-center text-yellow-400 shrink-0">
            <MessageSquareQuote size={22} aria-hidden="true" />
          </div>
          <div>
            <h3 id="admin-reviews-heading" className="text-xl">
              Client Reviews
              {!loading && reviews.length > 0 && (
                <span className="ml-2 align-middle px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-300 text-xs tabular-nums">
                  {reviews.length} waiting
                </span>
              )}
            </h3>
            <p className="text-sm text-gray-400">
              Approve reviews to show them on the home page. {publishedCount} published so far.
            </p>
          </div>
        </div>
        <Link
          href="/admin/reviews"
          className="min-h-11 px-5 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm self-start"
        >
          All reviews
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {error && (
        <p className="mb-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="h-24 rounded-xl bg-white/5 animate-pulse" aria-label="Loading reviews" />
      ) : reviews.length === 0 ? (
        <div className="rounded-xl bg-black/20 border border-white/5 p-6 text-center text-sm text-gray-400">
          No reviews waiting for approval.
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.slice(0, SHOWN).map((review) => (
            <li key={review.id} className="rounded-xl bg-black/20 border border-white/5 p-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-2">
                <div>
                  <div className="font-semibold">{review.clientName}</div>
                  <div className="text-xs text-gray-400">
                    {[review.clientRole, review.organizationName].filter(Boolean).join(" · ")}
                  </div>
                </div>
                <StarDisplay rating={review.rating} />
              </div>
              <p className="text-sm text-gray-200 whitespace-pre-line line-clamp-4">{review.quote}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => moderate(review.id, "published")}
                  disabled={busyId === review.id}
                  className="min-h-11 px-4 rounded-full bg-green-500/15 border border-green-500/30 text-green-300 hover:bg-green-500/25 inline-flex items-center gap-2 text-sm disabled:opacity-50"
                >
                  <Check size={16} aria-hidden="true" />
                  Approve & publish
                </button>
                <button
                  type="button"
                  onClick={() => moderate(review.id, "rejected")}
                  disabled={busyId === review.id}
                  className="min-h-11 px-4 rounded-full bg-red-500/10 border border-red-500/25 text-red-300 hover:bg-red-500/20 inline-flex items-center gap-2 text-sm disabled:opacity-50"
                >
                  <X size={16} aria-hidden="true" />
                  Reject
                </button>
              </div>
            </li>
          ))}
          {reviews.length > SHOWN && (
            <li className="text-sm text-gray-400 text-center">
              <Link href="/admin/reviews" className="underline underline-offset-4 hover:text-white">
                {reviews.length - SHOWN} more waiting
              </Link>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
