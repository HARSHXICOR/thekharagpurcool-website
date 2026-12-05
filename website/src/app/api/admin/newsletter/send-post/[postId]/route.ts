import { proxyAdminRequest } from "@/lib/admin-proxy";

type RouteParams = { params: Promise<{ postId: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  const { postId } = await params;
  return proxyAdminRequest(request, `/admin/newsletter/send-post/${encodeURIComponent(postId)}`, { method: "POST" });
}
