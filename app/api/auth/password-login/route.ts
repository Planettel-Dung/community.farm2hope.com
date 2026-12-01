import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getWordPressJwtTokenUrl } from "@/lib/auth/wordpress-jwt";
import {
  createAuthSession,
  getCookieOptions,
  getSessionCookieName,
  sealAuthData,
} from "@/lib/auth/session";
import { isSameOriginRequest } from "@/lib/auth/request-origin";

export const runtime = "nodejs";

const MAX_FORM_BYTES = 8 * 1024;

function redirectToLogin(error: "setup" | "signin") {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: `/bm-login?error=${error}` },
  });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request.headers, request.nextUrl)) {
    return new NextResponse("Invalid request origin", { status: 403 });
  }

  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/x-www-form-urlencoded")
  ) {
    return redirectToLogin("signin");
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_FORM_BYTES) {
    return redirectToLogin("signin");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return redirectToLogin("signin");
  }

  const usernameValue = formData.get("username");
  const passwordValue = formData.get("password");
  if (
    typeof usernameValue !== "string" ||
    typeof passwordValue !== "string" ||
    !usernameValue.trim() ||
    !passwordValue ||
    usernameValue.length > 100 ||
    passwordValue.length > 1024
  ) {
    return redirectToLogin("signin");
  }

  let tokenUrl: URL;
  try {
    if (
      !process.env.AUTH_SESSION_SECRET ||
      Buffer.byteLength(process.env.AUTH_SESSION_SECRET) < 32
    ) {
      throw new Error("AUTH_SESSION_SECRET must contain at least 32 bytes");
    }
    tokenUrl = getWordPressJwtTokenUrl();
  } catch (error) {
    console.error(
      "WordPress JWT login is not configured:",
      error instanceof Error ? error.message : "invalid configuration"
    );
    return redirectToLogin("setup");
  }

  let wordpressResponse: Response;
  try {
    wordpressResponse = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        username: usernameValue.trim(),
        password: passwordValue,
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    console.error("Could not reach the WordPress JWT token endpoint");
    return redirectToLogin("signin");
  }

  if (!wordpressResponse.ok) {
    return redirectToLogin("signin");
  }

  let responseBody: unknown;
  try {
    responseBody = await wordpressResponse.json();
  } catch {
    console.error("WordPress JWT token endpoint returned invalid JSON");
    return redirectToLogin("signin");
  }

  if (
    typeof responseBody !== "object" ||
    responseBody === null ||
    Array.isArray(responseBody)
  ) {
    console.error("WordPress JWT token endpoint returned an invalid response");
    return redirectToLogin("signin");
  }

  const tokenBody = responseBody as Record<string, unknown>;
  const token = tokenBody.token;
  const name = [tokenBody.user_display_name, tokenBody.user_nicename].find(
    (value): value is string => typeof value === "string" && !!value.trim()
  )?.trim();
  const email =
    typeof tokenBody.user_email === "string" ? tokenBody.user_email : undefined;

  if (
    typeof token !== "string" ||
    token.length > 8192 ||
    !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) ||
    !name
  ) {
    console.error("WordPress JWT token endpoint omitted required user data");
    return redirectToLogin("signin");
  }

  const userName =
    typeof tokenBody.user_nicename === "string" &&
    tokenBody.user_nicename.trim()
      ? tokenBody.user_nicename.trim()
      : name;
  const session = createAuthSession(userName, name, email, undefined, token);
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: "/my-account" },
  });
  response.cookies.set(
    getSessionCookieName(),
    sealAuthData(session),
    getCookieOptions(session.expiresAt - Math.floor(Date.now() / 1000))
  );
  revalidateTag("wordpress-menu", { expire: 0 });
  revalidateTag("wordpress-footer", { expire: 0 });
  return response;
}
