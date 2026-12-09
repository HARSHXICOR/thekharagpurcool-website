import { proxyAdminRequest } from "@/lib/admin-proxy";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return proxyAdminRequest(request, `/admin/users/${encodeURIComponent(id)}/status`, { method: "PATCH", forwardBody: true });
}
