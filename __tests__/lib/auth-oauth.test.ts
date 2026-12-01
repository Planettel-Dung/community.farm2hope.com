import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("WordPress OAuth settings", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("WORDPRESS_URL", "https://wordpress.example");
    vi.stubEnv("WP_OAUTH_CLIENT_ID", "client-id");
    vi.stubEnv(
      "WP_OAUTH_CLIENT_SECRET",
      "test-client-secret-with-at-least-32-characters"
    );
    vi.stubEnv(
      "WP_OAUTH_REDIRECT_URI",
      "http://localhost:3000/api/auth/callback/miniorange"
    );
    vi.stubEnv("WP_OAUTH_AUTHORIZE_URL", "");
    vi.stubEnv("WP_OAUTH_TOKEN_URL", "");
    vi.stubEnv("WP_OAUTH_USERINFO_URL", "");
  });

  it("uses the documented endpoints on the WordPress origin", async () => {
    const { getWordPressOAuthSettings } = await import("@/lib/auth/oauth");
    const settings = getWordPressOAuthSettings();

    expect(settings.authorizeUrl.toString()).toBe(
      "https://wordpress.example/wp-json/moserver/authorize"
    );
    expect(settings.tokenUrl.toString()).toBe(
      "https://wordpress.example/wp-json/moserver/token"
    );
    expect(settings.userInfoUrl.toString()).toBe(
      "https://wordpress.example/wp-json/moserver/resource"
    );
    expect(settings.scope).toBe("openid profile email");
  });

  it("rejects OAuth endpoints hosted on a different origin", async () => {
    vi.stubEnv(
      "WP_OAUTH_TOKEN_URL",
      "https://attacker.example/oauth/token"
    );
    const { getWordPressOAuthSettings } = await import("@/lib/auth/oauth");

    expect(() => getWordPressOAuthSettings()).toThrow(
      "must use the WordPress site origin"
    );
  });

  it("requires HTTPS for non-local callback URLs", async () => {
    vi.stubEnv("WP_OAUTH_REDIRECT_URI", "http://next.example/api/auth/callback");
    const { getWordPressOAuthSettings } = await import("@/lib/auth/oauth");

    expect(() => getWordPressOAuthSettings()).toThrow(
      "WP_OAUTH_REDIRECT_URI must use HTTPS"
    );
  });
});
