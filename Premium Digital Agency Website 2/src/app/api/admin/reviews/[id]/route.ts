import { proxyAdminRequest } from "@/lib/admin-proxy";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return proxyAdminRequest(request, `/admin/reviews/${encodeURIComponent(id)}`, {
    method: "PATCH",
    forwardBody: true,
  });
}
