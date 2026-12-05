import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend";

type RouteParams = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Serves a blog cover image uploaded from the editor. Images never change, so they cache for a year. */
export async function GET(_request: Request, { params }: RouteParams) {
  const { id } = await params;
  if (!UUID.test(id)) return new NextResponse(null, { status: 404 });

  const response = await fetch(`${getBackendApiUrl()}/blog-images/${id}`, { cache: "no-store" }).catch(() => null);
  if (!response?.ok) return new NextResponse(null, { status: response?.status === 404 ? 404 : 502 });

  return new NextResponse(response.body, {
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
