"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Info, Search, ShieldCheck, UserCog } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, USER_ROLES, isUserManager, roleLabel, type UserRole } from "@/lib/roles";

type ManagedUser = {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  defaultRole: string;
  status: "active" | "suspended" | string;
  lastLoginAt: string | null;
  createdAt: string;
  signIn: { password: boolean; google: boolean };
  isSelf: boolean;
  canManage: boolean;
  manageBlockedReason: string | null;
};

type ListResponse = {
  data: ManagedUser[];
  total: number;
  page: number;
  totalPages: number;
  counts: { staff: number; clients: number; suspended: number };
  assignableRoles: UserRole[];
};

/** A change waiting for the admin to confirm it. */
type Pending =
  | { kind: "role"; user: ManagedUser; role: UserRole }
  | { kind: "status"; user: ManagedUser; status: "active" | "suspended" };

const TABS = [
  { key: "staff", label: "Team", query: { group: "staff" } },
  { key: "clients", label: "Clients", query: { group: "clients" } },
  { key: "suspended", label: "Suspended", query: { status: "suspended" } },
  { key: "all", label: "Everyone", query: {} },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const PAGE_SIZE = 25;

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

const displayName = (u: ManagedUser) => u.fullName?.trim() || u.email;

/** Super admins and admins assign roles and suspend accounts. The backend enforces every rule. */
export function AdminUsers() {
  const { user, isLoading, fetchWithAuth } = useAuth();
  const router = useRouter();
  const canOpen = isUserManager(user?.defaultRole);
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  const [tab, setTab] = useState<TabKey>("staff");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [list, setList] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) router.push("/login");
    else if (!canOpen) router.push("/dashboard");
  }, [user, isLoading, canOpen, router]);

  // Search as you type, without a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    for (const [key, value] of Object.entries(TABS.find((t) => t.key === tab)!.query)) params.set(key, value);
    if (search) params.set("search", search);
    try {
      const response = await fetchRef.current(`/api/admin/users?${params}`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "Could not load users.");
      setList(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [page, search, tab]);

  useEffect(() => {
    if (canOpen) void load();
  }, [canOpen, load]);

  async function confirmPending() {
    if (!pending) return;
    setSaving(true);
    setError(null);
    const { user: target } = pending;
    const path = pending.kind === "role" ? "role" : "status";
    const body = pending.kind === "role" ? { role: pending.role } : { status: pending.status };
    try {
      const response = await fetchWithAuth(`/api/admin/users/${target.id}/${path}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "Could not save the change.");
      setNotice(
        pending.kind === "role"
          ? `${displayName(target)} is now ${roleLabel(pending.role)}. They have been signed out everywhere.`
          : pending.status === "suspended"
            ? `${displayName(target)} is suspended and has been signed out everywhere.`
            : `${displayName(target)} can sign in again.`,
      );
      setPending(null);
      await load(); // counts and tab membership may have changed
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the change.");
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !user || !canOpen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" role="status" aria-label="Loading" />
      </div>
    );
  }

  const counts = list?.counts;
  const tabCount = (key: TabKey) =>
    key === "staff" ? counts?.staff : key === "clients" ? counts?.clients : key === "suspended" ? counts?.suspended : undefined;

  return (
    <div className="min-h-screen pt-32 pb-24">
      <div className="container mx-auto px-4 max-w-5xl">
        <header className="flex items-start gap-3 mb-8">
          <div className="w-12 h-12 rounded-xl glass-light flex items-center justify-center text-purple-300 shrink-0">
            <UserCog size={24} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl mb-1">Team &amp; users</h1>
            <p className="text-gray-400">
              Give people a role or suspend their account. Changes apply straight away and sign the person out on every
              device. To add a team member, ask them to sign up, then change their role here.
            </p>
          </div>
        </header>

        <details className="glass rounded-2xl p-5 mb-6 group">
          <summary className="cursor-pointer list-none flex items-center gap-2 min-h-11 text-sm text-gray-300">
            <Info size={16} aria-hidden="true" className="text-purple-300" /> What each role can do
          </summary>
          <dl className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {USER_ROLES.map((role) => (
              <div key={role}>
                <dt className="text-white">{ROLE_LABELS[role]}</dt>
                <dd className="text-gray-400">{ROLE_DESCRIPTIONS[role]}</dd>
              </div>
            ))}
          </dl>
          {user.defaultRole === "admin" && (
            <p className="mt-4 text-xs text-gray-500">Only a super admin can make someone an admin or super admin, or change one.</p>
          )}
        </details>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Which users">
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => {
                  setTab(key);
                  setPage(1);
                  setPending(null);
                }}
                className={`min-h-11 px-5 rounded-full text-sm transition-all ${tab === key ? "gradient-purple-teal" : "glass-light hover:glass"}`}
              >
                {label}
                {tabCount(key) !== undefined && <span className="ml-2 tabular-nums opacity-80">{tabCount(key)}</span>}
              </button>
            ))}
          </div>
          <label className="relative block md:w-72">
            <span className="sr-only">Search by name or email</span>
            <Search size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or email"
              maxLength={120}
              className="w-full min-h-11 pl-10 pr-4 rounded-full glass-light border border-white/10 focus:border-purple-500/40 text-sm text-white placeholder-gray-500 focus:outline-none"
            />
          </label>
        </div>

        <div aria-live="polite" className="min-h-0">
          {notice && (
            <p className="mb-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-300 text-sm px-4 py-3">{notice}</p>
          )}
        </div>
        {error && (
          <p className="mb-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm px-4 py-3" role="alert">
            {error}
          </p>
        )}

        {loading && !list ? (
          <div className="h-48 rounded-2xl bg-white/5 animate-pulse" aria-label="Loading users" />
        ) : !list || list.data.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center text-gray-400">
            {search ? `Nobody matches “${search}”.` : tab === "suspended" ? "No suspended accounts." : "No users here yet."}
          </div>
        ) : (
          <ul className={`glass rounded-2xl divide-y divide-white/5 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            {list.data.map((u) => (
              <UserRow
                key={u.id}
                user={u}
                assignable={list.assignableRoles}
                pending={pending?.user.id === u.id ? pending : null}
                saving={saving}
                onPropose={(p) => {
                  setNotice(null);
                  setError(null);
                  setPending(p);
                }}
                onConfirm={confirmPending}
                onCancel={() => setPending(null)}
              />
            ))}
          </ul>
        )}

        {list && list.totalPages > 1 && (
          <nav className="flex items-center justify-between mt-6 text-sm text-gray-400" aria-label="Pages">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
              className="min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-1 disabled:opacity-40"
            >
              <ChevronLeft size={16} aria-hidden="true" /> Previous
            </button>
            <span className="tabular-nums">
              Page {list.page} of {list.totalPages} · {list.total} people
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(list.totalPages, p + 1))}
              disabled={page >= list.totalPages || loading}
              className="min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-1 disabled:opacity-40"
            >
              Next <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}

function UserRow({
  user: u,
  assignable,
  pending,
  saving,
  onPropose,
  onConfirm,
  onCancel,
}: {
  user: ManagedUser;
  assignable: UserRole[];
  pending: Pending | null;
  saving: boolean;
  onPropose: (p: Pending) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const name = displayName(u);
  const suspended = u.status === "suspended";
  const reasonId = `reason-${u.id}`;
  // Show the current role even when this admin may not hand it out.
  const roleOptions = Array.from(new Set<string>([u.defaultRole, ...assignable]));
  const selectedRole = pending?.kind === "role" ? pending.role : u.defaultRole;

  return (
    <li className="px-5 py-4">
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {u.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={u.avatarUrl} alt="" referrerPolicy="no-referrer" className="w-10 h-10 rounded-full object-cover shrink-0" />
          ) : (
            <span className="w-10 h-10 rounded-full gradient-purple-teal flex items-center justify-center font-semibold shrink-0" aria-hidden="true">
              {name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-white">{name}</span>
              {u.isSelf && <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200">You</span>}
              {suspended && <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-200">Suspended</span>}
            </div>
            <div className="truncate text-sm text-gray-400">{u.email}</div>
            <div className="text-xs text-gray-500 mt-0.5">
              {[u.signIn.google && "Google", u.signIn.password && "Password"].filter(Boolean).join(" + ") || "No sign-in yet"}
              {" · "}
              {u.lastLoginAt ? `Last login ${formatDate(u.lastLoginAt)}` : "Never logged in"}
              {" · "}Joined {formatDate(u.createdAt)}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="sr-only" htmlFor={`role-${u.id}`}>
            Role for {name}
          </label>
          <select
            id={`role-${u.id}`}
            value={selectedRole}
            disabled={!u.canManage || saving}
            aria-describedby={u.canManage ? undefined : reasonId}
            title={u.manageBlockedReason ?? undefined}
            onChange={(e) => {
              const role = e.target.value as UserRole;
              if (role === u.defaultRole) onCancel();
              else onPropose({ kind: "role", user: u, role });
            }}
            className="min-h-11 px-3 rounded-xl glass-light border border-white/10 text-sm text-white disabled:opacity-50 disabled:cursor-not-allowed bg-transparent"
          >
            {roleOptions.map((role) => (
              <option key={role} value={role} disabled={!assignable.includes(role as UserRole)} className="bg-[#14141c]">
                {roleLabel(role)}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!u.canManage || saving}
            aria-describedby={u.canManage ? undefined : reasonId}
            onClick={() => onPropose({ kind: "status", user: u, status: suspended ? "active" : "suspended" })}
            className={`min-h-11 px-4 rounded-xl text-sm border disabled:opacity-50 disabled:cursor-not-allowed ${
              suspended
                ? "bg-green-500/10 border-green-500/25 text-green-200 hover:bg-green-500/20"
                : "bg-red-500/10 border-red-500/25 text-red-200 hover:bg-red-500/20"
            }`}
          >
            {suspended ? "Reactivate" : "Suspend"}
          </button>
        </div>
      </div>

      {!u.canManage && u.manageBlockedReason && (
        <p id={reasonId} className="mt-2 text-xs text-gray-500 lg:text-right">
          {u.isSelf ? "This is you. " : ""}
          {u.isSelf ? "Another super admin can change your role." : u.manageBlockedReason}
        </p>
      )}

      {pending && (
        <div className="mt-4 rounded-xl border border-yellow-500/25 bg-yellow-500/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-gray-200 flex items-start gap-2">
            <ShieldCheck size={16} aria-hidden="true" className="text-yellow-300 mt-0.5 shrink-0" />
            <span>
              {pending.kind === "role" ? (
                <>
                  Change <strong className="text-white">{name}</strong> from {roleLabel(u.defaultRole)} to{" "}
                  <strong className="text-white">{roleLabel(pending.role)}</strong>?
                </>
              ) : pending.status === "suspended" ? (
                <>
                  Suspend <strong className="text-white">{name}</strong>? They will be signed out and cannot sign in until
                  reactivated.
                </>
              ) : (
                <>
                  Let <strong className="text-white">{name}</strong> sign in again?
                </>
              )}{" "}
              {pending.kind === "role" && "They will be signed out on every device."}
            </span>
          </p>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={onConfirm}
              disabled={saving}
              className="min-h-11 px-5 rounded-xl gradient-purple-teal text-sm font-semibold disabled:opacity-50"
            >
              {saving ? "Saving…" : "Confirm"}
            </button>
            <button type="button" onClick={onCancel} disabled={saving} className="min-h-11 px-4 text-sm text-gray-400 hover:text-white">
              Cancel
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
