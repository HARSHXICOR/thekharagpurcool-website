import { proxyAdminRequest } from "@/lib/admin-proxy";

export async function POST(request: Request) {
  return proxyAdminRequest(request, "/admin/pricing-plans", { method: "POST", forwardBody: true });
}
