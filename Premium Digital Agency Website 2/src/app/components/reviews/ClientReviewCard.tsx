"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, MessageSquareQuote, PenLine } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { StarDisplay, StarRatingInput } from "./StarRating";

type OwnReview = {
  id: string;
  rating: number;
  quote: string;
  clientRole: string | null;
  status: "pending" | "published" | "rejected" | string;
  updatedAt: string;
};

const MIN_LENGTH = 10;
const MAX_LENGTH = 1000;


/**
 * Lets a signed-in client rate the agency (1–5 stars) and leave a comment.
 * Admins approve reviews before they go public, but the moderation status is
 * deliberately not shown to the client: they just see a thank-you.
 */
export function ClientReviewCard() {
  const { fetchWithAuth } = useAuth();
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  const [review, setReview] = useState<OwnReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [role, setRole] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startEditing = useCallback((current: OwnReview | null) => {
    setRating(current?.rating ?? 0);
    setComment(current?.quote ?? "");
    setRole(current?.clientRole && current.clientRole !== "Client" ? current.clientRole : "");
    setEditing(true);
    setError(null);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const response = await fetchRef.current("/api/reviews/me");
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || "Could not load your review.");
        setReview(payload.review);
        if (!payload.review) startEditing(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load your review.");
      } finally {
        setLoading(false);
      }
    })();
  }, [startEditing]);

  const trimmed = comment.trim();
  const canSubmit = rating > 0 && trimmed.length >= MIN_LENGTH && !saving;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetchWithAuth("/api/reviews/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment: trimmed, ...(role.trim() ? { clientRole: role.trim() } : {}) }),
      });
      const payload = await response.json();
      if (!response.ok) {
        const message = Array.isArray(payload.message) ? payload.message.join(" ") : payload.message;
        throw new Error(message || "Could not save your review.");
      }
      setReview(payload.review);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save your review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="glass rounded-2xl p-6" aria-labelledby="client-review-heading">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-11 h-11 rounded-xl glass-light flex items-center justify-center text-yellow-400 shrink-0">
          <MessageSquareQuote size={22} aria-hidden="true" />
        </div>
        <div>
          <h3 id="client-review-heading" className="text-xl">Rate your experience</h3>
          <p className="text-sm text-gray-400">
            How was working with The Kharagpur Wala? Your review helps other brands decide.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="h-24 rounded-xl bg-white/5 animate-pulse" aria-label="Loading your review" />
      ) : !editing && review ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border px-4 py-3 text-sm bg-green-500/10 border-green-500/20 text-green-300" role="status">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold">Thanks for your review!</div>
              <div className="opacity-90">We really appreciate you taking the time to share your experience.</div>
            </div>
          </div>
          <div className="rounded-xl bg-black/20 border border-white/5 p-4">
            <StarDisplay rating={review.rating} />
            <p className="mt-2 text-gray-200 whitespace-pre-line">{review.quote}</p>
          </div>
          <button
            type="button"
            onClick={() => startEditing(review)}
            className="min-h-11 px-5 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm"
          >
            <PenLine size={16} aria-hidden="true" />
            Edit review
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <StarRatingInput value={rating} onChange={setRating} disabled={saving} />

          <div>
            <label htmlFor="review-comment" className="block text-sm text-gray-300 mb-1">
              Your comment
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value.slice(0, MAX_LENGTH))}
              rows={4}
              maxLength={MAX_LENGTH}
              disabled={saving}
              placeholder="What did we do well? What results did you see?"
              aria-describedby="review-comment-hint"
              className="w-full rounded-xl bg-black/30 border border-white/10 focus:border-purple-500/60 focus:outline-none px-4 py-3 text-sm text-white placeholder:text-gray-500"
            />
            <div id="review-comment-hint" className="mt-1 flex justify-between text-xs text-gray-500">
              <span>{trimmed.length < MIN_LENGTH ? `At least ${MIN_LENGTH} characters` : "Looks good"}</span>
              <span className="tabular-nums">{comment.length}/{MAX_LENGTH}</span>
            </div>
          </div>

          <div>
            <label htmlFor="review-role" className="block text-sm text-gray-300 mb-1">
              Your role <span className="text-gray-500">(optional)</span>
            </label>
            <input
              id="review-role"
              value={role}
              onChange={(e) => setRole(e.target.value.slice(0, 120))}
              disabled={saving}
              placeholder="e.g. Owner, Cafe Mocha"
              className="w-full min-h-11 rounded-xl bg-black/30 border border-white/10 focus:border-purple-500/60 focus:outline-none px-4 text-sm text-white placeholder:text-gray-500"
            />
          </div>

          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={!canSubmit}
              className="min-h-11 px-6 rounded-full gradient-purple-teal font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {saving ? "Submitting…" : review ? "Submit changes" : "Submit review"}
            </button>
            {review && (
              <button
                type="button"
                onClick={() => setEditing(false)}
                disabled={saving}
                className="min-h-11 px-5 rounded-full text-sm text-gray-400 hover:text-white"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {!editing && error && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
