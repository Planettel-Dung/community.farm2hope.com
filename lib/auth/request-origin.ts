import "server-only";

export function isSameOriginRequest(headers: Headers, requestUrl: URL): boolean {
  const origin = headers.get("origin");
  const host =
    headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    headers.get("host");
  const protocol =
    headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    requestUrl.protocol.slice(0, -1);

  if (!origin || !host || !["http", "https"].includes(protocol)) return false;

  try {
    const originUrl = new URL(origin);
    const requestOrigin = new URL(`${protocol}://${host}`).origin;
    return originUrl.origin === origin && originUrl.origin === requestOrigin;
  } catch {
    return false;
  }
}
