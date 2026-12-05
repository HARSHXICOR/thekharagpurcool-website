import { forwardNewsletter } from "@/lib/newsletter-proxy";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  return forwardNewsletter(request, "/newsletter/confirm", { token: String(body?.token ?? "") });
}
