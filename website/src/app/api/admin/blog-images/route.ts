import { NextResponse } from "next/server";
import { getBackendApiUrl } from "@/lib/backend";

/** Forwards a cover-image upload (multipart "file") to the backend, which checks the admin role. */
export async function POST(request: Request) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const form = await request.formData();
    const response = await fetch(`${getBackendApiUrl()}/admin/blog-images`, {
      method: "POST",
      headers: { Authorization: authHeader, Accept: "application/json" },
      body: form,
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = Array.isArray(payload.message) ? payload.message.join(" ") : payload.message;
      return NextResponse.json(
        { message: response.status === 413 ? "That image is too large (5 MB max)." : message || "Upload failed." },
        { status: response.status },
      );
    }
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Blog image upload error:", error);
    return NextResponse.json({ message: "Upload failed." }, { status: 500 });
  }
}
