import { proxyAdminRequest } from "@/lib/admin-proxy";

export async function PUT(request: Request) {
  return proxyAdminRequest(request, "/admin/pricing-faqs", { method: "PUT", forwardBody: true });
}
