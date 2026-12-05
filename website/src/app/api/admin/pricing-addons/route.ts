import { proxyAdminRequest } from "@/lib/admin-proxy";

export async function PUT(request: Request) {
  return proxyAdminRequest(request, "/admin/pricing-addons", { method: "PUT", forwardBody: true });
}
