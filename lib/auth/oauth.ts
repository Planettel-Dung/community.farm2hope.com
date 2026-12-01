import "server-only";

const isLocalHost = (hostname: string) =>
  hostname === "localhost" || hostname === "127.0.0.1";

function assertSafeUrl(value: string, label: string): URL {
  const url = new URL(value);
  if (
    url.protocol !== "https:" &&
    !(process.env.NODE_ENV !== "production" && isLocalHost(url.hostname))
  ) {
    throw new Error(`${label} must use HTTPS`);
  }
  return url;
}

export function getWordPressOAuthSettings() {
  const wordpressUrl = process.env.WORDPRESS_URL;
  const clientId = process.env.WP_OAUTH_CLIENT_ID;
  const clientSecret = process.env.WP_OAUTH_CLIENT_SECRET;
  const redirectUriValue = process.env.WP_OAUTH_REDIRECT_URI;

  if (!wordpressUrl || !clientId || !clientSecret || !redirectUriValue) {
    throw new Error(
      "WORDPRESS_URL, WP_OAUTH_CLIENT_ID, WP_OAUTH_CLIENT_SECRET, and WP_OAUTH_REDIRECT_URI must be configured"
    );
  }
  if (clientSecret.length < 32) {
    throw new Error("WP_OAUTH_CLIENT_SECRET must contain at least 32 characters");
  }

  const issuer = assertSafeUrl(wordpressUrl, "WORDPRESS_URL");
  const redirectUri = assertSafeUrl(
    redirectUriValue,
    "WP_OAUTH_REDIRECT_URI"
  );
  const authorizeUrl = new URL(
    process.env.WP_OAUTH_AUTHORIZE_URL || "/wp-json/moserver/authorize",
    issuer
  );
  const tokenUrl = new URL(
    process.env.WP_OAUTH_TOKEN_URL || "/wp-json/moserver/token",
    issuer
  );
  const userInfoUrl = new URL(
    process.env.WP_OAUTH_USERINFO_URL || "/wp-json/moserver/resource",
    issuer
  );
  const scope = process.env.WP_OAUTH_SCOPE || "openid profile email";

  for (const [label, url] of [
    ["WP_OAUTH_AUTHORIZE_URL", authorizeUrl],
    ["WP_OAUTH_TOKEN_URL", tokenUrl],
    ["WP_OAUTH_USERINFO_URL", userInfoUrl],
  ] as const) {
    assertSafeUrl(url.toString(), label);
    if (url.origin !== issuer.origin) {
      throw new Error(`${label} must use the WordPress site origin`);
    }
  }

  return {
    issuer,
    clientId,
    clientSecret,
    redirectUri,
    authorizeUrl,
    tokenUrl,
    userInfoUrl,
    scope,
  };
}
