import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend";

/** Forwards a public newsletter call to the backend, passing the visitor's IP for rate limiting. */
export async function forwardNewsletter(request: Request, path: string, body: unknown) {
  try {
    const forwardedFor = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? "";
    const response = await fetch(`${getBackendApiUrl()}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(forwardedFor ? { "X-Forwarded-For": forwardedFor } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({}));
    const message = Array.isArray(payload.message) ? payload.message[0] : payload.message;
    return NextResponse.json(
      { ...payload, message: message || (response.ok ? "Done." : "Something went wrong. Please try again.") },
      { status: response.status },
    );
  } catch {
    return NextResponse.json({ message: "The newsletter service is unavailable. Please try again later." }, { status: 503 });
  }
}
