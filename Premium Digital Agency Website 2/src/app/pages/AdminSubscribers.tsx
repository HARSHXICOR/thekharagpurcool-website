"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, Mail, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isBlogAdmin } from "@/lib/roles";

type Subscriber = {
  id: string;
  email: string;
  status: "subscribed" | "pending" | "unsubscribed" | string;
  source: string | null;
  createdAt: string;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
};

const TABS = [
  { key: "subscribed", label: "Subscribed" },
  { key: "pending", label: "Not confirmed" },
  { key: "unsubscribed", label: "Unsubscribed" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

function downloadCsv(rows: Subscriber[]) {
  const quote = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    ["email", "status", "source", "signed_up", "confirmed"].join(","),
    ...rows.map((r) =>
      [r.email, r.status, r.source ?? "", r.createdAt, r.confirmedAt ?? ""].map((v) => quote(String(v))).join(","),
    ),
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Admins see who subscribed to the blog newsletter, export the list, and delete addresses on request. */
export function AdminSubscribers() {
  const { user, isLoading, fetchWithAuth } = useAuth();
  const router = useRouter();
  const canManage = isBlogAdmin(user?.defaultRole);
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  const [tab, setTab] = useState<TabKey>("subscribed");
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) router.push("/login");
    else if (!canManage) router.push("/dashboard");
  }, [user, isLoading, canManage, router]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const response = await fetchRef.current("/api/admin/newsletter/subscribers");
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || "Failed to load subscribers.");
      setSubscribers(payload.subscribers);
      setCounts(payload.counts ?? {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subscribers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canManage) void load();
  }, [canManage, load]);

  const shown = useMemo(() => subscribers.filter((s) => s.status === tab), [subscribers, tab]);

  async function remove(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const response = await fetchWithAuth(`/api/admin/newsletter/subscribers/${id}`, { method: "DELETE" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "Could not delete.");
      setConfirmDelete(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl glass-light flex items-center justify-center text-purple-300 shrink-0">
              <Mail size={24} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl mb-1">Newsletter subscribers</h1>
              <p className="text-gray-400">
                People who signed up on the blog. Only confirmed subscribers get emails; send a post from the blog editor.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => downloadCsv(subscribers.filter((s) => s.status === "subscribed"))}
            disabled={!counts.subscribed}
            className="min-h-11 px-5 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm self-start disabled:opacity-40"
          >
            <Download size={16} aria-hidden="true" /> Export CSV
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Subscriber status">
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

        {error && <p className="mb-4 text-sm text-red-400" role="alert">{error}</p>}

        {loading ? (
          <div className="h-40 rounded-2xl bg-white/5 animate-pulse" aria-label="Loading subscribers" />
        ) : shown.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center text-gray-400">
            {tab === "subscribed"
              ? "No confirmed subscribers yet."
              : tab === "pending"
                ? "Nobody is waiting to confirm."
                : "Nobody has unsubscribed."}
          </div>
        ) : (
          <ul className="glass rounded-2xl divide-y divide-white/5">
            {shown.map((s) => (
              <li key={s.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="truncate">{s.email}</div>
                  <div className="text-xs text-gray-500">
                    Signed up {formatDate(s.createdAt)}
                    {s.confirmedAt && s.status === "subscribed" && ` · confirmed ${formatDate(s.confirmedAt)}`}
                    {s.unsubscribedAt && s.status === "unsubscribed" && ` · left ${formatDate(s.unsubscribedAt)}`}
                  </div>
                </div>
                {confirmDelete === s.id ? (
                  <span className="inline-flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
                      disabled={busyId === s.id}
                      className="min-h-11 px-4 rounded-full bg-red-500/20 border border-red-500/40 text-red-200 inline-flex items-center gap-2 text-sm"
                    >
                      <Check size={16} aria-hidden="true" /> Delete permanently
                    </button>
                    <button type="button" onClick={() => setConfirmDelete(null)} className="min-h-11 px-3 text-sm text-gray-400 hover:text-white">
                      Keep
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(s.id)}
                    aria-label={`Delete ${s.email}`}
                    className="w-11 h-11 shrink-0 rounded-full bg-red-500/10 border border-red-500/25 text-red-300 hover:bg-red-500/20 flex items-center justify-center"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
