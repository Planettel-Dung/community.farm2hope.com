import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("WordPress JWT settings", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("WORDPRESS_URL", "https://wordpress.example");
    vi.stubEnv("WP_JWT_TOKEN_URL", "");
  });

  it("uses the plugin's documented token endpoint by default", async () => {
    const { getWordPressJwtTokenUrl } = await import(
      "@/lib/auth/wordpress-jwt"
    );

    expect(getWordPressJwtTokenUrl().toString()).toBe(
      "https://wordpress.example/wp-json/jwt-auth/v1/token"
    );
  });

  it("rejects token endpoints on another origin", async () => {
    vi.stubEnv(
      "WP_JWT_TOKEN_URL",
      "https://attacker.example/wp-json/jwt-auth/v1/token"
    );
    const { getWordPressJwtTokenUrl } = await import(
      "@/lib/auth/wordpress-jwt"
    );

    expect(() => getWordPressJwtTokenUrl()).toThrow(
      "WP_JWT_TOKEN_URL must use the WordPress site origin"
    );
  });

  it("requires HTTPS for remote WordPress URLs", async () => {
    vi.stubEnv("WORDPRESS_URL", "http://wordpress.example");
    const { getWordPressJwtTokenUrl } = await import(
      "@/lib/auth/wordpress-jwt"
    );

    expect(() => getWordPressJwtTokenUrl()).toThrow(
      "WORDPRESS_URL must use HTTPS"
    );
  });
});
