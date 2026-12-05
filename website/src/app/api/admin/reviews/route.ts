import { proxyAdminRequest } from "@/lib/admin-proxy";

export async function GET(request: Request) {
  const status = new URL(request.url).searchParams.get("status");
  const suffix = status ? `?status=${encodeURIComponent(status)}` : "";
  return proxyAdminRequest(request, `/admin/reviews${suffix}`, { method: "GET" });
}
