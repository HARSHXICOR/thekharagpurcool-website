import { proxyAdminRequest } from "@/lib/admin-proxy";

export async function PUT(request: Request) {
  return proxyAdminRequest(request, "/admin/pricing-plans/order", { method: "PUT", forwardBody: true });
}
