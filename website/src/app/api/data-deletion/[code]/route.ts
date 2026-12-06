import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend";

/** Public: status of a data deletion request, by its confirmation code. */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9]{6,32}$/.test(code)) {
    return NextResponse.json({ message: "No deletion request with this code." }, { status: 404 });
  }

  try {
    const response = await fetch(`${getBackendApiUrl()}/meta/data-deletion/${encodeURIComponent(code)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return NextResponse.json(
        { message: response.status === 404 ? "No deletion request with this code." : "Could not check the request right now." },
        { status: response.status === 404 ? 404 : 502 },
      );
    }
    return NextResponse.json({
      status: payload.status,
      requestedAt: payload.requestedAt,
      completedAt: payload.completedAt,
    });
  } catch {
    return NextResponse.json({ message: "Could not check the request right now." }, { status: 502 });
  }
}
