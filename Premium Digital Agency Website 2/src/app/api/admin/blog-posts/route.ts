import { proxyAdminRequest } from "@/lib/admin-proxy";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = new URLSearchParams();
  const status = searchParams.get("status");
  const search = searchParams.get("search");
  if (status) query.set("status", status);
  if (search) query.set("search", search);
  const suffix = query.toString() ? `?${query}` : "";

  return proxyAdminRequest(request, `/admin/blog-posts${suffix}`, { method: "GET" });
}

export async function POST(request: Request) {
  return proxyAdminRequest(request, "/admin/blog-posts", {
    method: "POST",
    forwardBody: true,
  });
}
