import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend";

/**
 * Forwards an authenticated admin request to the backend. The backend's
 * RolesGuard is the source of truth for who may call these endpoints.
 */
export async function proxyAdminRequest(
  request: Request,
  backendPath: string,
  init: { method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; forwardBody?: boolean },
) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const response = await fetch(`${getBackendApiUrl()}${backendPath}`, {
      method: init.method,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: authHeader,
      },
      body: init.forwardBody ? JSON.stringify(await request.json()) : undefined,
      cache: "no-store",
    });

    if (response.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = Array.isArray(payload.message)
        ? payload.message.join(" ")
        : payload.message || "Request failed";
      return NextResponse.json({ message }, { status: response.status });
    }

    return NextResponse.json(payload);
  } catch (error) {
    console.error(`Admin proxy ${init.method} ${backendPath} error:`, error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
