import { proxyAdminRequest } from "@/lib/admin-proxy";

type RouteParams = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return proxyAdminRequest(request, `/admin/blog-posts/${encodeURIComponent(id)}`, {
    method: "GET",
  });
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return proxyAdminRequest(request, `/admin/blog-posts/${encodeURIComponent(id)}`, {
    method: "PATCH",
    forwardBody: true,
  });
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const { id } = await params;
  return proxyAdminRequest(request, `/admin/blog-posts/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
