"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

type GoogleCredentialResponse = { credential?: string };
type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
        ux_mode?: "popup" | "redirect";
        context?: "signin" | "signup" | "use";
        itp_support?: boolean;
      }) => void;
      renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let scriptPromise: Promise<void> | null = null;

/** Loads Google Identity Services once per page. */
function loadGoogleScript() {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("Could not load Google sign-in."));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

/**
 * Google's official "Continue with Google" button. Renders nothing until
 * NEXT_PUBLIC_GOOGLE_CLIENT_ID is set, so the page works without it.
 */
export function GoogleSignInButton({
  context = "signin",
  onError,
}: {
  context?: "signin" | "signup";
  onError: (message: string | null) => void;
}) {
  const { loginWithGoogle } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const loginRef = useRef(loginWithGoogle);
  loginRef.current = loginWithGoogle;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        const google = window.google;
        const container = containerRef.current;
        if (cancelled || !google || !container) return;

        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          ux_mode: "popup",
          context,
          itp_support: true,
          callback: async ({ credential }) => {
            if (!credential) {
              onErrorRef.current("Google sign-in was cancelled.");
              return;
            }
            onErrorRef.current(null);
            setBusy(true);
            try {
              await loginRef.current(credential);
            } catch (err) {
              onErrorRef.current(err instanceof Error ? err.message : "Google sign-in failed. Please try again.");
            } finally {
              setBusy(false);
            }
          },
        });

        container.innerHTML = "";
        google.accounts.id.renderButton(container, {
          type: "standard",
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: context === "signup" ? "signup_with" : "continue_with",
          logo_alignment: "center",
          width: Math.min(400, Math.max(240, container.offsetWidth || 320)),
        });
      })
      .catch(() => {
        if (!cancelled) onErrorRef.current("Google sign-in could not load. Check your connection or use email instead.");
      });

    return () => {
      cancelled = true;
    };
  }, [context]);

  if (!CLIENT_ID) return null;

  return (
    <div className="space-y-4 mb-6">
      <div
        ref={containerRef}
        className={`flex justify-center min-h-11 ${busy ? "opacity-50 pointer-events-none" : ""}`}
        aria-busy={busy}
      />
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-[10px] uppercase tracking-widest text-gray-500 font-semibold">or use email</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>
    </div>
  );
}
