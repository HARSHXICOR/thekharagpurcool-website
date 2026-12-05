import { proxyAdminRequest } from "@/lib/admin-proxy";

// The signed-in client's own review of the agency. The backend restricts this to client users.
export async function GET(request: Request) {
  return proxyAdminRequest(request, "/reviews/me", { method: "GET" });
}

export async function PUT(request: Request) {
  return proxyAdminRequest(request, "/reviews/me", { method: "PUT", forwardBody: true });
}

export async function DELETE(request: Request) {
  return proxyAdminRequest(request, "/reviews/me", { method: "DELETE" });
}
