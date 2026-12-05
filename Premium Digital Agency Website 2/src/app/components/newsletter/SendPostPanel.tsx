"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Mail, Send } from "lucide-react";

type Props = {
  postId: string;
  isPublished: boolean;
  fetchWithAuth: (input: string, init?: RequestInit) => Promise<Response>;
};

type SendInfo = { sentAt: string | null; status: string | null; recipients: number | null };

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** Lets an admin email a published post to confirmed subscribers, once. */
export function SendPostPanel({ postId, isPublished, fetchWithAuth }: Props) {
  const [subscribers, setSubscribers] = useState<number | null>(null);
  const [info, setInfo] = useState<SendInfo | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const load = useCallback(async () => {
    const [subs, post] = await Promise.all([
      fetchWithAuth("/api/admin/newsletter/subscribers").then((r) => (r.ok ? r.json() : null)),
      fetchWithAuth(`/api/admin/blog-posts/${postId}`).then((r) => (r.ok ? r.json() : null)),
    ]).catch(() => [null, null]);
    setSubscribers(subs?.counts?.subscribed ?? 0);
    if (post) setInfo({ sentAt: post.newsletterSentAt, status: post.newsletterStatus, recipients: post.newsletterRecipients });
  }, [fetchWithAuth, postId]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  async function send() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetchWithAuth(`/api/admin/newsletter/send-post/${postId}`, { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "Could not send.");
      setMessage({ text: `Sending to ${payload.queued} subscriber${payload.queued === 1 ? "" : "s"}.`, error: false });
      setConfirming(false);
      setTimeout(() => void load(), 3000);
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : "Could not send.", error: true });
    } finally {
      setBusy(false);
    }
  }

  const count = subscribers ?? 0;
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <div className="flex items-center gap-2 mb-1">
        <Mail size={16} className="text-purple-300" aria-hidden="true" />
        <span className="text-sm text-gray-200 font-semibold">Email subscribers</span>
      </div>

      {info?.sentAt ? (
        <p className="text-sm text-gray-400 flex items-start gap-2">
          <Check size={16} className="text-green-400 mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            {info.status === "sending"
              ? `Sending now (started ${formatDate(info.sentAt)}).`
              : info.status === "failed"
                ? `Sent on ${formatDate(info.sentAt)}, but only ${info.recipients ?? 0} were accepted. Check the email settings.`
                : `Emailed to ${info.recipients ?? 0} subscriber${info.recipients === 1 ? "" : "s"} on ${formatDate(info.sentAt)}.`}
          </span>
        </p>
      ) : !isPublished ? (
        <p className="text-sm text-gray-400">Publish the post first, then you can email it to subscribers.</p>
      ) : subscribers === null ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : count === 0 ? (
        <p className="text-sm text-gray-400">
          No confirmed subscribers yet. They appear here after signing up on the blog and clicking the confirmation email.
        </p>
      ) : confirming ? (
        <div className="space-y-3">
          <p className="text-sm text-gray-300">
            Send this post to <strong className="text-white">{count}</strong> subscriber{count === 1 ? "" : "s"}? This can only be done once.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={send} disabled={busy}
              className="min-h-11 px-4 rounded-full gradient-purple-teal inline-flex items-center gap-2 text-sm disabled:opacity-50">
              <Send size={16} aria-hidden="true" /> {busy ? "Sending…" : "Yes, send it"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="min-h-11 px-4 text-sm text-gray-400 hover:text-white">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-400 mb-3">
            {count} confirmed subscriber{count === 1 ? "" : "s"} will get the title, summary, cover and a link.
          </p>
          <button type="button" onClick={() => setConfirming(true)}
            className="min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm">
            <Send size={16} aria-hidden="true" /> Email this post
          </button>
        </>
      )}

      {message && (
        <p className={`mt-3 text-sm ${message.error ? "text-red-400" : "text-green-400"}`} role={message.error ? "alert" : "status"}>
          {message.text}
        </p>
      )}
      <Link href="/admin/subscribers" className="mt-3 inline-block text-xs text-gray-500 underline underline-offset-4 hover:text-white">
        Manage subscribers
      </Link>
    </div>
  );
}
