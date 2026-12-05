"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Star,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { isPricingEditor } from "@/lib/roles";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Feature = { featureText: string; featureType: "included" | "excluded" };

type Plan = {
  id?: string;
  slug?: string;
  name: string;
  tagline: string;
  monthlyPrice: string; // kept as text while editing; "" = custom quote
  annualPrice: string;
  isFeatured: boolean;
  isActive: boolean;
  features: Feature[];
};

type Addon = { name: string; priceLabel: string };
type Faq = { question: string; answer: string };

type ApiPlan = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  monthlyPrice: string | number | null;
  annualPrice: string | number | null;
  isFeatured: boolean;
  isActive: boolean;
  features: { featureText: string; featureType: string }[];
};

const toPlan = (p: ApiPlan): Plan => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  tagline: p.tagline ?? "",
  monthlyPrice: p.monthlyPrice === null ? "" : String(Number(p.monthlyPrice)),
  annualPrice: p.annualPrice === null ? "" : String(Number(p.annualPrice)),
  isFeatured: p.isFeatured,
  isActive: p.isActive,
  features: p.features.map((f) => ({
    featureText: f.featureText,
    featureType: f.featureType === "excluded" ? "excluded" : "included",
  })),
});

const emptyPlan = (): Plan => ({
  name: "",
  tagline: "",
  monthlyPrice: "",
  annualPrice: "",
  isFeatured: false,
  isActive: true,
  features: [{ featureText: "", featureType: "included" }],
});

const inr = (value: string) =>
  value === "" ? "Custom Quote" : `₹${Number(value).toLocaleString("en-IN")}`;

const inputClass =
  "w-full min-h-11 rounded-xl bg-black/30 border border-white/10 focus:border-purple-500/60 focus:outline-none px-4 text-sm text-white placeholder:text-gray-500";

function errorMessage(payload: { message?: string | string[] } | null, fallback: string) {
  const message = payload?.message;
  return Array.isArray(message) ? message.join(" ") : message || fallback;
}

function move<T>(list: T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Small up / down / remove controls used by every editable row. */
function RowControls({
  index,
  count,
  onMove,
  onRemove,
  label,
}: {
  index: number;
  count: number;
  onMove: (delta: number) => void;
  onRemove: () => void;
  label: string;
}) {
  const btn =
    "w-11 h-11 shrink-0 rounded-lg glass-light hover:glass flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed";
  return (
    <div className="flex gap-1">
      <button type="button" className={btn} onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move ${label} up`}>
        <ArrowUp size={16} aria-hidden="true" />
      </button>
      <button type="button" className={btn} onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`Move ${label} down`}>
        <ArrowDown size={16} aria-hidden="true" />
      </button>
      <button type="button" className={`${btn} text-red-300`} onClick={onRemove} aria-label={`Remove ${label}`}>
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function SaveStatus({ status }: { status: { kind: "ok" | "error"; text: string } | null }) {
  if (!status) return null;
  return (
    <p className={`text-sm ${status.kind === "ok" ? "text-green-400" : "text-red-400"}`} role={status.kind === "ok" ? "status" : "alert"}>
      {status.text}
    </p>
  );
}

const LIVE_NOTE = "Saved. Visitors see it on /pricing within a minute.";

// ---------------------------------------------------------------------------
// Plan editor
// ---------------------------------------------------------------------------

function PlanForm({
  initial,
  saving,
  onSave,
  onCancel,
}: {
  initial: Plan;
  saving: boolean;
  onSave: (plan: Plan) => void;
  onCancel: () => void;
}) {
  const [plan, setPlan] = useState<Plan>(initial);
  const set = <K extends keyof Plan>(key: K, value: Plan[K]) => setPlan((p) => ({ ...p, [key]: value }));
  const setFeature = (index: number, patch: Partial<Feature>) =>
    set("features", plan.features.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  const id = initial.id ?? "new";
  const priceOk = (v: string) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) >= 0);
  const canSave = plan.name.trim() !== "" && priceOk(plan.monthlyPrice) && priceOk(plan.annualPrice) && !saving;

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave) onSave(plan);
      }}
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`name-${id}`} className="block text-sm text-gray-300 mb-1">Plan name</label>
          <input id={`name-${id}`} className={inputClass} value={plan.name} maxLength={120} required
            onChange={(e) => set("name", e.target.value)} placeholder="e.g. Growth Hype" />
        </div>
        <div>
          <label htmlFor={`tagline-${id}`} className="block text-sm text-gray-300 mb-1">Short description</label>
          <input id={`tagline-${id}`} className={inputClass} value={plan.tagline} maxLength={300}
            onChange={(e) => set("tagline", e.target.value)} placeholder="e.g. Best for cafes and franchises" />
        </div>
        <div>
          <label htmlFor={`monthly-${id}`} className="block text-sm text-gray-300 mb-1">Monthly price (₹)</label>
          <input id={`monthly-${id}`} className={inputClass} inputMode="decimal" value={plan.monthlyPrice}
            onChange={(e) => set("monthlyPrice", e.target.value.replace(/[^\d.]/g, ""))} placeholder="Leave empty for “Custom Quote”"
            aria-invalid={!priceOk(plan.monthlyPrice)} />
        </div>
        <div>
          <label htmlFor={`annual-${id}`} className="block text-sm text-gray-300 mb-1">Annual price (₹)</label>
          <input id={`annual-${id}`} className={inputClass} inputMode="decimal" value={plan.annualPrice}
            onChange={(e) => set("annualPrice", e.target.value.replace(/[^\d.]/g, ""))} placeholder="Shown when visitors pick “Annual”"
            aria-invalid={!priceOk(plan.annualPrice)} />
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="min-h-11 px-4 rounded-full glass-light inline-flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={plan.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} className="w-4 h-4 accent-teal-500" />
          Highlight as “Most Popular”
        </label>
        <label className="min-h-11 px-4 rounded-full glass-light inline-flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={plan.isActive} onChange={(e) => set("isActive", e.target.checked)} className="w-4 h-4 accent-teal-500" />
          Show on the website
        </label>
      </div>

      <fieldset>
        <legend className="text-sm text-gray-300 mb-2">What’s included</legend>
        <ul className="space-y-2">
          {plan.features.map((feature, index) => (
            <li key={index} className="flex flex-col sm:flex-row gap-2">
              <input className={inputClass} value={feature.featureText} maxLength={200}
                aria-label={`Feature ${index + 1}`} placeholder="e.g. 6 custom reels per month"
                onChange={(e) => setFeature(index, { featureText: e.target.value })} />
              <div className="flex gap-2">
                <select
                  aria-label={`Feature ${index + 1} type`}
                  className="min-h-11 rounded-xl bg-black/30 border border-white/10 px-3 text-sm text-white"
                  value={feature.featureType}
                  onChange={(e) => setFeature(index, { featureType: e.target.value as Feature["featureType"] })}
                >
                  <option value="included">✓ Included</option>
                  <option value="excluded">✕ Not included</option>
                </select>
                <RowControls
                  index={index}
                  count={plan.features.length}
                  label={`feature ${index + 1}`}
                  onMove={(d) => set("features", move(plan.features, index, d))}
                  onRemove={() => set("features", plan.features.filter((_, i) => i !== index))}
                />
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className="mt-2 min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm"
          onClick={() => set("features", [...plan.features, { featureText: "", featureType: "included" }])}>
          <Plus size={16} aria-hidden="true" /> Add feature
        </button>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!canSave}
          className="min-h-11 px-6 rounded-full gradient-purple-teal font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed">
          {saving ? "Saving…" : initial.id ? "Save plan" : "Create plan"}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className="min-h-11 px-5 rounded-full text-sm text-gray-400 hover:text-white">
          Cancel
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export function AdminPricing() {
  const { user, isLoading, fetchWithAuth } = useAuth();
  const router = useRouter();
  const canEdit = isPricingEditor(user?.defaultRole);
  const fetchRef = useRef(fetchWithAuth);
  fetchRef.current = fetchWithAuth;

  const [plans, setPlans] = useState<Plan[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [editing, setEditing] = useState<string | null>(null); // plan id, or "new"
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [planStatus, setPlanStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [addonStatus, setAddonStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [faqStatus, setFaqStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) router.push("/login");
    else if (!canEdit) router.push("/dashboard");
  }, [user, isLoading, canEdit, router]);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const response = await fetchRef.current("/api/admin/pricing");
      const payload = await response.json();
      if (!response.ok) throw new Error(errorMessage(payload, "Failed to load pricing."));
      setPlans((payload.plans as ApiPlan[]).map(toPlan));
      setAddons(payload.addons.map((a: Addon) => ({ name: a.name, priceLabel: a.priceLabel })));
      setFaqs(payload.faqs.map((f: Faq) => ({ question: f.question, answer: f.answer })));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load pricing.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canEdit) void load();
  }, [canEdit, load]);

  async function send(url: string, method: string, body?: unknown) {
    const response = await fetchWithAuth(url, {
      method,
      ...(body !== undefined
        ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
        : {}),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(errorMessage(payload, "Something went wrong."));
    return payload;
  }

  async function savePlan(plan: Plan) {
    setBusy(plan.id ?? "new");
    setPlanStatus(null);
    const body = {
      ...(plan.slug ? { slug: plan.slug } : {}),
      name: plan.name.trim(),
      tagline: plan.tagline.trim(),
      monthlyPrice: plan.monthlyPrice === "" ? null : Number(plan.monthlyPrice),
      annualPrice: plan.annualPrice === "" ? null : Number(plan.annualPrice),
      isFeatured: plan.isFeatured,
      isActive: plan.isActive,
      features: plan.features
        .filter((f) => f.featureText.trim() !== "")
        .map((f) => ({ featureText: f.featureText.trim(), featureType: f.featureType })),
    };
    try {
      if (plan.id) await send(`/api/admin/pricing-plans/${plan.id}`, "PUT", body);
      else await send("/api/admin/pricing-plans", "POST", body);
      setEditing(null);
      setPlanStatus({ kind: "ok", text: LIVE_NOTE });
      await load();
    } catch (err) {
      setPlanStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not save the plan." });
    } finally {
      setBusy(null);
    }
  }

  async function deletePlan(id: string) {
    setBusy(id);
    setPlanStatus(null);
    try {
      await send(`/api/admin/pricing-plans/${id}`, "DELETE");
      setConfirmDelete(null);
      setPlanStatus({ kind: "ok", text: "Plan deleted. It disappears from /pricing within a minute." });
      await load();
    } catch (err) {
      setPlanStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not delete the plan." });
    } finally {
      setBusy(null);
    }
  }

  async function movePlan(index: number, delta: number) {
    const reordered = move(plans, index, delta);
    if (reordered === plans) return;
    setPlans(reordered);
    setPlanStatus(null);
    try {
      await send("/api/admin/pricing-plans/order", "PUT", { ids: reordered.map((p) => p.id) });
      setPlanStatus({ kind: "ok", text: "Order saved. Visitors see it on /pricing within a minute." });
    } catch (err) {
      setPlanStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not reorder." });
      await load();
    }
  }

  async function toggleVisible(plan: Plan) {
    await savePlan({ ...plan, isActive: !plan.isActive });
  }

  async function saveList<T>(
    url: string,
    items: T[],
    setStatus: (s: { kind: "ok" | "error"; text: string } | null) => void,
    key: string,
  ) {
    setBusy(key);
    setStatus(null);
    try {
      await send(url, "PUT", { items });
      setStatus({ kind: "ok", text: LIVE_NOTE });
      await load();
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not save." });
    } finally {
      setBusy(null);
    }
  }

  if (isLoading || !user || !canEdit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500" role="status" aria-label="Loading" />
      </div>
    );
  }

  const addonsValid = addons.every((a) => a.name.trim() && a.priceLabel.trim());
  const faqsValid = faqs.every((f) => f.question.trim() && f.answer.trim());

  return (
    <div className="min-h-screen pt-32 pb-24">
      <div className="container mx-auto px-4 max-w-4xl space-y-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-xl glass-light flex items-center justify-center text-teal-300 shrink-0">
              <Tag size={24} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl mb-1">Pricing</h1>
              <p className="text-gray-400">Edit plans, add-ons and FAQs. Changes appear on the public Pricing page within a minute.</p>
            </div>
          </div>
          <Link href="/pricing" target="_blank" className="min-h-11 px-5 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm self-start">
            View public page <ExternalLink size={16} aria-hidden="true" />
          </Link>
        </div>

        {loadError && <p className="text-sm text-red-400" role="alert">{loadError}</p>}

        {loading ? (
          <div className="space-y-4" aria-label="Loading pricing">
            {[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-2xl bg-white/5 animate-pulse" />)}
          </div>
        ) : (
          <>
            {/* Plans */}
            <section aria-labelledby="plans-heading" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 id="plans-heading" className="text-2xl">Plans</h2>
                <button type="button" onClick={() => { setEditing("new"); setPlanStatus(null); }} disabled={editing === "new"}
                  className="min-h-11 px-5 rounded-full gradient-purple-teal inline-flex items-center gap-2 text-sm disabled:opacity-40">
                  <Plus size={16} aria-hidden="true" /> Add plan
                </button>
              </div>
              <SaveStatus status={planStatus} />

              {plans.length === 0 && editing !== "new" && (
                <div className="glass rounded-2xl p-8 text-center text-gray-400">No plans yet. Add your first plan.</div>
              )}

              <ul className="space-y-4">
                {plans.map((plan, index) => (
                  <li key={plan.id} className={`glass rounded-2xl p-6 ${plan.isActive ? "" : "opacity-70"}`}>
                    {editing === plan.id ? (
                      <PlanForm initial={plan} saving={busy === plan.id} onSave={savePlan} onCancel={() => setEditing(null)} />
                    ) : (
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h3 className="text-xl">{plan.name}</h3>
                            {plan.isFeatured && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300 text-xs">
                                <Star size={12} aria-hidden="true" /> Most Popular
                              </span>
                            )}
                            {!plan.isActive && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-gray-300 text-xs">
                                <EyeOff size={12} aria-hidden="true" /> Hidden
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-400">{plan.tagline}</p>
                          <p className="text-sm mt-2 tabular-nums">
                            <span className="text-white">{inr(plan.monthlyPrice)}</span>
                            {plan.monthlyPrice !== "" && <span className="text-gray-400"> / month</span>}
                            {plan.annualPrice !== "" && <span className="text-gray-400"> · {inr(plan.annualPrice)} / year</span>}
                            <span className="text-gray-500"> · {plan.features.length} features</span>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button type="button" onClick={() => { setEditing(plan.id!); setPlanStatus(null); setConfirmDelete(null); }}
                            className="min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm">
                            <Pencil size={16} aria-hidden="true" /> Edit
                          </button>
                          <button type="button" onClick={() => toggleVisible(plan)} disabled={busy === plan.id}
                            className="min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm disabled:opacity-50">
                            {plan.isActive ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                            {plan.isActive ? "Hide" : "Show"}
                          </button>
                          <button type="button" className="w-11 h-11 rounded-full glass-light hover:glass flex items-center justify-center disabled:opacity-30"
                            onClick={() => movePlan(index, -1)} disabled={index === 0} aria-label={`Move ${plan.name} up`}>
                            <ArrowUp size={16} aria-hidden="true" />
                          </button>
                          <button type="button" className="w-11 h-11 rounded-full glass-light hover:glass flex items-center justify-center disabled:opacity-30"
                            onClick={() => movePlan(index, 1)} disabled={index === plans.length - 1} aria-label={`Move ${plan.name} down`}>
                            <ArrowDown size={16} aria-hidden="true" />
                          </button>
                          {confirmDelete === plan.id ? (
                            <span className="inline-flex items-center gap-2">
                              <button type="button" onClick={() => deletePlan(plan.id!)} disabled={busy === plan.id}
                                className="min-h-11 px-4 rounded-full bg-red-500/20 border border-red-500/40 text-red-200 inline-flex items-center gap-2 text-sm">
                                <Check size={16} aria-hidden="true" /> Confirm delete
                              </button>
                              <button type="button" onClick={() => setConfirmDelete(null)} className="min-h-11 px-3 text-sm text-gray-400 hover:text-white">
                                Keep
                              </button>
                            </span>
                          ) : (
                            <button type="button" onClick={() => setConfirmDelete(plan.id!)}
                              className="w-11 h-11 rounded-full bg-red-500/10 border border-red-500/25 text-red-300 hover:bg-red-500/20 flex items-center justify-center"
                              aria-label={`Delete ${plan.name}`}>
                              <Trash2 size={16} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
                {editing === "new" && (
                  <li className="glass rounded-2xl p-6 ring-1 ring-purple-500/30">
                    <h3 className="text-xl mb-4">New plan</h3>
                    <PlanForm initial={emptyPlan()} saving={busy === "new"} onSave={savePlan} onCancel={() => setEditing(null)} />
                  </li>
                )}
              </ul>
            </section>

            {/* Add-ons */}
            <section aria-labelledby="addons-heading" className="glass rounded-2xl p-6 space-y-4">
              <div>
                <h2 id="addons-heading" className="text-2xl">Optional add-ons</h2>
                <p className="text-sm text-gray-400">Shown under the plans. Write the price the way it should appear, e.g. “₹999 / story”. Remove all to hide the section.</p>
              </div>
              <ul className="space-y-2">
                {addons.map((addon, index) => (
                  <li key={index} className="flex flex-col sm:flex-row gap-2">
                    <input className={inputClass} value={addon.name} maxLength={160} aria-label={`Add-on ${index + 1} name`} placeholder="Add-on name"
                      onChange={(e) => setAddons(addons.map((a, i) => (i === index ? { ...a, name: e.target.value } : a)))} />
                    <div className="flex gap-2">
                      <input className={`${inputClass} sm:w-44`} value={addon.priceLabel} maxLength={80} aria-label={`Add-on ${index + 1} price`} placeholder="₹999 / story"
                        onChange={(e) => setAddons(addons.map((a, i) => (i === index ? { ...a, priceLabel: e.target.value } : a)))} />
                      <RowControls index={index} count={addons.length} label={`add-on ${index + 1}`}
                        onMove={(d) => setAddons(move(addons, index, d))} onRemove={() => setAddons(addons.filter((_, i) => i !== index))} />
                    </div>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setAddons([...addons, { name: "", priceLabel: "" }])}
                  className="min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm">
                  <Plus size={16} aria-hidden="true" /> Add add-on
                </button>
                <button type="button" disabled={!addonsValid || busy === "addons"}
                  onClick={() => saveList("/api/admin/pricing-addons", addons.map((a) => ({ name: a.name.trim(), priceLabel: a.priceLabel.trim() })), setAddonStatus, "addons")}
                  className="min-h-11 px-6 rounded-full gradient-purple-teal font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed">
                  {busy === "addons" ? "Saving…" : "Save add-ons"}
                </button>
                {!addonsValid && <span className="text-xs text-yellow-300">Fill in a name and price for every row.</span>}
              </div>
              <SaveStatus status={addonStatus} />
            </section>

            {/* FAQs */}
            <section aria-labelledby="faqs-heading" className="glass rounded-2xl p-6 space-y-4">
              <div>
                <h2 id="faqs-heading" className="text-2xl">Pricing FAQs</h2>
                <p className="text-sm text-gray-400">Make sure each answer matches what you actually offer. Remove all to hide the section.</p>
              </div>
              <ul className="space-y-4">
                {faqs.map((faq, index) => (
                  <li key={index} className="rounded-xl bg-black/20 border border-white/5 p-4 space-y-2">
                    <div className="flex gap-2">
                      <input className={inputClass} value={faq.question} maxLength={300} aria-label={`Question ${index + 1}`} placeholder="Question"
                        onChange={(e) => setFaqs(faqs.map((f, i) => (i === index ? { ...f, question: e.target.value } : f)))} />
                      <RowControls index={index} count={faqs.length} label={`question ${index + 1}`}
                        onMove={(d) => setFaqs(move(faqs, index, d))} onRemove={() => setFaqs(faqs.filter((_, i) => i !== index))} />
                    </div>
                    <textarea rows={3} maxLength={2000} aria-label={`Answer ${index + 1}`} placeholder="Answer" value={faq.answer}
                      onChange={(e) => setFaqs(faqs.map((f, i) => (i === index ? { ...f, answer: e.target.value } : f)))}
                      className="w-full rounded-xl bg-black/30 border border-white/10 focus:border-purple-500/60 focus:outline-none px-4 py-3 text-sm text-white placeholder:text-gray-500" />
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => setFaqs([...faqs, { question: "", answer: "" }])}
                  className="min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm">
                  <Plus size={16} aria-hidden="true" /> Add question
                </button>
                <button type="button" disabled={!faqsValid || busy === "faqs"}
                  onClick={() => saveList("/api/admin/pricing-faqs", faqs.map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })), setFaqStatus, "faqs")}
                  className="min-h-11 px-6 rounded-full gradient-purple-teal font-semibold text-sm disabled:opacity-40 disabled:cursor-not-allowed">
                  {busy === "faqs" ? "Saving…" : "Save FAQs"}
                </button>
                {!faqsValid && <span className="text-xs text-yellow-300">Fill in a question and answer for every row.</span>}
              </div>
              <SaveStatus status={faqStatus} />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
