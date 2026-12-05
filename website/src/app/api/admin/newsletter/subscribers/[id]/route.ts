import { proxyAdminRequest } from "@/lib/admin-proxy";

type RouteParams = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return proxyAdminRequest(request, `/admin/newsletter/subscribers/${encodeURIComponent(id)}`, { method: "DELETE" });
}
