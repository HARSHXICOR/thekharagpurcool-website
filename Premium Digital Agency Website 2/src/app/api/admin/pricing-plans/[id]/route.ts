import { proxyAdminRequest } from "@/lib/admin-proxy";

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return proxyAdminRequest(request, `/admin/pricing-plans/${encodeURIComponent(id)}`, {
    method: "PUT",
    forwardBody: true,
  });
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return proxyAdminRequest(request, `/admin/pricing-plans/${encodeURIComponent(id)}`, { method: "DELETE" });
}
