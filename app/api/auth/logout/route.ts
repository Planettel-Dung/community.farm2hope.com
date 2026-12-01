import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getCookieOptions, getSessionCookieName } from "@/lib/auth/session";
import { isSameOriginRequest } from "@/lib/auth/request-origin";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request.headers, request.nextUrl)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: "/bm-login?signedOut=1" },
  });
  response.cookies.set(getSessionCookieName(), "", {
    ...getCookieOptions(0),
    expires: new Date(0),
  });
  revalidateTag("wordpress-menu", { expire: 0 });
  revalidateTag("wordpress-footer", { expire: 0 });
  return response;
}
