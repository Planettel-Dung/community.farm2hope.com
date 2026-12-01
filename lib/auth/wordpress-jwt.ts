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

export function getWordPressJwtTokenUrl(): URL {
  const wordpressUrl = process.env.WORDPRESS_URL;
  if (!wordpressUrl) {
    throw new Error("WORDPRESS_URL must be configured");
  }

  const wordpressOrigin = assertSafeUrl(wordpressUrl, "WORDPRESS_URL");
  const tokenUrl = assertSafeUrl(
    process.env.WP_JWT_TOKEN_URL ||
      new URL("/wp-json/jwt-auth/v1/token", wordpressOrigin).toString(),
    "WP_JWT_TOKEN_URL"
  );
  if (tokenUrl.origin !== wordpressOrigin.origin) {
    throw new Error("WP_JWT_TOKEN_URL must use the WordPress site origin");
  }

  return tokenUrl;
}
