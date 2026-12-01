import { NextRequest, NextResponse } from "next/server";
import { getWordPressOAuthSettings } from "@/lib/auth/oauth";
import {
  authFlowTtlSeconds,
  createAuthSession,
  getCookieOptions,
  getFlowCookieName,
  getSessionCookieName,
  sealAuthData,
  unsealAuthData,
  type OAuthFlow,
} from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const flowCookieName = getFlowCookieName();
  const clearFlowCookie = (location: string) => {
    const response = new NextResponse(null, {
      status: 303,
      headers: { Location: location },
    });
    response.cookies.set(flowCookieName, "", {
      ...getCookieOptions(0),
      expires: new Date(0),
    });
    return response;
  };

  const flowValue = request.cookies.get(flowCookieName)?.value;
  const flow = flowValue ? unsealAuthData<OAuthFlow>(flowValue) : null;
  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  const providerError = request.nextUrl.searchParams.get("error");

  if (
    providerError ||
    !flow ||
    typeof flow.state !== "string" ||
    typeof flow.createdAt !== "number" ||
    !code ||
    !returnedState ||
    flow.state !== returnedState ||
    flow.createdAt > Date.now() ||
    Date.now() - flow.createdAt > authFlowTtlSeconds * 1000
  ) {
    return clearFlowCookie("/bm-login?error=signin");
  }

  try {
    const settings = getWordPressOAuthSettings();
    const redirectUri = request.nextUrl.clone();
    redirectUri.search = "";
    redirectUri.hash = "";
    if (redirectUri.toString() !== settings.redirectUri.toString()) {
      throw new Error("OAuth callback URL does not match configured redirect URI");
    }

    const tokenResponse = await fetch(settings.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: settings.clientId,
        client_secret: settings.clientSecret,
        redirect_uri: settings.redirectUri.toString(),
        state: flow.state,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const tokenBody: unknown = await tokenResponse.json();
    const tokenBodyRecord =
      typeof tokenBody === "object" && tokenBody !== null
        ? (tokenBody as Record<string, unknown>)
        : {};
    const tokenError =
      typeof tokenBodyRecord.error === "string"
        ? tokenBodyRecord.error.slice(0, 100)
        : "invalid_token_response";
    const tokenErrorDescription =
      typeof tokenBodyRecord.error_description === "string"
        ? tokenBodyRecord.error_description.slice(0, 300)
        : undefined;
    const accessToken = tokenBodyRecord.access_token;

    if (
      !tokenResponse.ok ||
      typeof accessToken !== "string" ||
      !accessToken
    ) {
      console.error("WordPress token exchange rejected", {
        status: tokenResponse.status,
        error: tokenError,
        description: tokenErrorDescription,
      });
      throw new Error("WordPress did not issue an access token");
    }

    const userResponse = await fetch(settings.userInfoUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!userResponse.ok) {
      throw new Error(`WordPress user endpoint returned ${userResponse.status}`);
    }

    const userBody: unknown = await userResponse.json();
    if (typeof userBody !== "object" || userBody === null) {
      throw new Error("WordPress user endpoint returned invalid user data");
    }

    const user = userBody as Record<string, unknown>;
    const subValue = user.id ?? user.ID ?? user.user_id ?? user.username;
    if (
      (typeof subValue !== "string" && typeof subValue !== "number") ||
      !String(subValue)
    ) {
      throw new Error("WordPress user response did not contain a user identifier");
    }

    const nameValue =
      user.display_name ?? user.name ?? user.username ?? user.user_login;
    const name = typeof nameValue === "string" && nameValue
      ? nameValue
      : String(subValue);
    const email = typeof user.email === "string" ? user.email : undefined;
    const maxAge =
      typeof tokenBodyRecord.expires_in === "number"
        ? tokenBodyRecord.expires_in
        : 8 * 60 * 60;
    const session = createAuthSession(String(subValue), name, email, maxAge);

    const response = clearFlowCookie("/");
    response.cookies.set(
      getSessionCookieName(),
      sealAuthData(session),
      getCookieOptions(session.expiresAt - Math.floor(Date.now() / 1000))
    );
    return response;
  } catch (error) {
    console.error("WordPress sign-in callback failed", error);
    return clearFlowCookie("/bm-login?error=signin");
  }
}
