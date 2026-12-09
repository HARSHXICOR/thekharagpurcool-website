import { proxyAdminRequest } from "@/lib/admin-proxy";

const ALLOWED_PARAMS = ["search", "group", "status", "page", "limit"];

/** Team & users list. Only known query parameters are forwarded. */
export async function GET(request: Request) {
  const incoming = new URL(request.url).searchParams;
  const params = new URLSearchParams();
  for (const key of ALLOWED_PARAMS) {
    const value = incoming.get(key);
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return proxyAdminRequest(request, `/admin/users${query ? `?${query}` : ""}`, { method: "GET" });
}
