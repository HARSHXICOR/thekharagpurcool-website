import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getBackendApiUrl } from "@/lib/backend";

/**
 * Sign in with Google. The browser sends the ID token Google returned; the backend verifies it
 * and starts a session. The refresh token goes into an httpOnly cookie, like a password login.
 */
export async function POST(request: Request) {
  let credential: unknown;
  try {
    ({ credential } = await request.json());
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  if (typeof credential !== "string" || credential.length < 20 || credential.length > 4096) {
    return NextResponse.json({ message: "Invalid Google sign-in response." }, { status: 400 });
  }

  try {
    const response = await fetch(`${getBackendApiUrl()}/auth/google`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ credential, deviceName: "Google sign-in" }),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = Array.isArray(payload.message) ? payload.message.join(" ") : payload.message;
      return NextResponse.json(
        { message: message || "Google sign-in failed. Please try again." },
        { status: response.status },
      );
    }

    const { user, accessToken, refreshToken, expiresIn } = payload;
    const cookieStore = await cookies();
    cookieStore.set({
      name: "refreshToken",
      value: refreshToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60, // 30 days
    });

    return NextResponse.json({ user, accessToken, expiresIn });
  } catch (error) {
    console.error("Google sign-in BFF error:", error);
    return NextResponse.json({ message: "Google sign-in is unavailable right now." }, { status: 502 });
  }
}
