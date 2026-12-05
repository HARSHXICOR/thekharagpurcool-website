"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MailCheck, MailX, XCircle } from "lucide-react";

type Props = { kind: "confirm" | "unsubscribe"; token: string | null };

const COPY = {
  confirm: {
    icon: MailCheck,
    title: "Confirm your subscription",
    body: "Click below to start getting new articles from The Kharagpur Wala blog by email.",
    button: "Confirm my email",
    busy: "Confirming…",
  },
  unsubscribe: {
    icon: MailX,
    title: "Unsubscribe from the blog newsletter",
    body: "Click below and we'll stop emailing you. You can subscribe again any time on the blog.",
    button: "Unsubscribe",
    busy: "Unsubscribing…",
  },
} as const;

/**
 * Asks for a click instead of acting on page load, so email scanners that
 * open links can't confirm or unsubscribe someone by accident.
 */
export function NewsletterAction({ kind, token }: Props) {
  const copy = COPY[kind];
  const [state, setState] = useState<{ status: "idle" | "busy" | "done" | "error"; message?: string }>(
    token ? { status: "idle" } : { status: "error", message: "This link is missing its code. Please use the link from your email." },
  );

  async function run() {
    setState({ status: "busy" });
    try {
      const response = await fetch(`/api/newsletter/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const payload = await response.json().catch(() => ({}));
      setState({ status: response.ok ? "done" : "error", message: payload.message });
    } catch {
      setState({ status: "error", message: "Something went wrong. Please try again." });
    }
  }

  const Icon = state.status === "done" ? CheckCircle2 : state.status === "error" ? XCircle : copy.icon;
  const tone = state.status === "done" ? "text-green-400" : state.status === "error" ? "text-red-400" : "text-purple-300";

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-28 pb-20">
      <div className="max-w-md w-full glass rounded-3xl p-8 md:p-10 text-center">
        <Icon size={48} className={`mx-auto mb-5 ${tone}`} aria-hidden="true" />
        <h1 className="text-2xl md:text-3xl mb-3">{state.status === "done" ? "Done" : copy.title}</h1>
        <p className="text-gray-400 mb-8" role={state.status === "error" ? "alert" : "status"}>
          {state.message ?? copy.body}
        </p>
        {state.status === "idle" || state.status === "busy" ? (
          <button
            type="button"
            onClick={run}
            disabled={state.status === "busy"}
            className="min-h-11 px-8 rounded-full gradient-purple-teal font-semibold disabled:opacity-60"
          >
            {state.status === "busy" ? copy.busy : copy.button}
          </button>
        ) : (
          <Link href="/blog" className="inline-flex min-h-11 items-center px-8 rounded-full glass-light hover:glass">
            Go to the blog
          </Link>
        )}
      </div>
    </div>
  );
}
