import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import {
  getCookieOptions,
  getFlowCookieName,
  sealAuthData,
} from "@/lib/auth/session";
import { getWordPressOAuthSettings } from "@/lib/auth/oauth";

export const runtime = "nodejs";

export async function GET() {
  try {
    const settings = getWordPressOAuthSettings();
    const state = randomBytes(32).toString("base64url");
    const authorizationUrl = new URL(settings.authorizeUrl);
    authorizationUrl.search = new URLSearchParams({
      client_id: settings.clientId,
      redirect_uri: settings.redirectUri.toString(),
      response_type: "code",
      scope: settings.scope,
      state,
    }).toString();

    const response = NextResponse.redirect(authorizationUrl);
    response.cookies.set(
      getFlowCookieName(),
      sealAuthData({ state, createdAt: Date.now() }),
      getCookieOptions(600)
    );
    return response;
  } catch (error) {
    console.error(
      "Could not start WordPress sign-in:",
      error instanceof Error ? error.message : String(error)
    );
    return new NextResponse(null, {
      status: 307,
      headers: { Location: "/bm-login?error=setup" },
    });
  }
}
