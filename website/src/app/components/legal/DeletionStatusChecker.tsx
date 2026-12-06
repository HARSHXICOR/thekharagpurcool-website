"use client";

import { useEffect, useState } from "react";

type Result =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "found"; status: string; requestedAt: string; completedAt: string | null }
  | { kind: "error"; message: string };

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

/** Looks up a data deletion request by the confirmation code Meta showed the person. */
export function DeletionStatusChecker() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result>({ kind: "idle" });

  const check = async (value: string) => {
    const trimmed = value.trim();
    if (!/^[A-Za-z0-9]{6,32}$/.test(trimmed)) {
      setResult({ kind: "error", message: "Enter the confirmation code exactly as it was shown to you." });
      return;
    }
    setResult({ kind: "loading" });
    try {
      const res = await fetch(`/api/data-deletion/${encodeURIComponent(trimmed)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult({ kind: "error", message: data.message || "Could not check the request right now." });
        return;
      }
      setResult({ kind: "found", status: data.status, requestedAt: data.requestedAt, completedAt: data.completedAt });
    } catch {
      setResult({ kind: "error", message: "Could not check the request right now. Please try again." });
    }
  };

  // Meta links people here with ?code=..., so check that code straight away.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("code");
    if (fromUrl) {
      setCode(fromUrl);
      void check(fromUrl);
    }
  }, []);

  return (
    <div className="glass rounded-2xl p-6 not-prose">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void check(code);
        }}
        className="flex flex-col sm:flex-row gap-3"
      >
        <label htmlFor="deletion-code" className="sr-only">
          Confirmation code
        </label>
        <input
          id="deletion-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Confirmation code"
          autoComplete="off"
          spellCheck={false}
          className="flex-1 min-h-11 px-4 rounded-xl glass-light border border-white/10 focus:border-purple-500/40 text-white placeholder-gray-500 focus:outline-none uppercase tracking-wider"
        />
        <button
          type="submit"
          disabled={result.kind === "loading"}
          className="min-h-11 px-6 rounded-xl gradient-purple-teal text-white font-semibold disabled:opacity-50"
        >
          {result.kind === "loading" ? "Checking…" : "Check status"}
        </button>
      </form>

      <div role="status" aria-live="polite" className="mt-4 text-sm">
        {result.kind === "found" && (
          <p className="text-gray-200">
            {result.status === "completed" ? (
              <>
                <strong className="text-green-400">Deleted.</strong> We received your request on{" "}
                {formatDate(result.requestedAt)}
                {result.completedAt ? ` and deleted your data on ${formatDate(result.completedAt)}` : ""}.
              </>
            ) : (
              <>
                <strong className="text-yellow-300">In progress.</strong> We received your request on{" "}
                {formatDate(result.requestedAt)} and will finish within 30 days.
              </>
            )}
          </p>
        )}
        {result.kind === "error" && <p className="text-red-400">{result.message}</p>}
      </div>
    </div>
  );
}
