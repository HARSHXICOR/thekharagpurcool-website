import { forwardNewsletter } from "@/lib/newsletter-proxy";

/**
 * Unsubscribe. Accepts the token as JSON (from our page) or in the query string,
 * which is how mail apps send RFC 8058 one-click unsubscribe requests.
 */
export async function POST(request: Request) {
  const queryToken = new URL(request.url).searchParams.get("token");
  let token = queryToken;
  if (!token && request.headers.get("content-type")?.includes("application/json")) {
    const body = await request.json().catch(() => ({}));
    token = typeof body?.token === "string" ? body.token : null;
  }
  return forwardNewsletter(request, "/newsletter/unsubscribe", { token: token ?? "" });
}
