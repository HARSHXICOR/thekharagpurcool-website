import { NextResponse } from "next/server";
import { forwardNewsletter } from "@/lib/newsletter-proxy";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ message: "Please enter a valid email address." }, { status: 400 });
  }
  const { email, source, website } = body as Record<string, unknown>;
  return forwardNewsletter(request, "/newsletter/subscribe", { email, source, website });
}
