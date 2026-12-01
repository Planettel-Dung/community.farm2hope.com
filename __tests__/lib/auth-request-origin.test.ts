import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("same-origin auth request validation", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("accepts localhost even when the internal server URL uses its bind address", async () => {
    const { isSameOriginRequest } = await import("@/lib/auth/request-origin");
    const headers = new Headers({
      host: "localhost:3000",
      origin: "http://localhost:3000",
    });

    expect(
      isSameOriginRequest(headers, new URL("http://0.0.0.0:3000/login")),
    ).toBe(true);
  });

  it("uses the external host and protocol forwarded by a reverse proxy", async () => {
    const { isSameOriginRequest } = await import("@/lib/auth/request-origin");
    const headers = new Headers({
      host: "127.0.0.1:3000",
      "x-forwarded-host": "app.example.com",
      "x-forwarded-proto": "https",
      origin: "https://app.example.com",
    });

    expect(
      isSameOriginRequest(headers, new URL("http://127.0.0.1:3000/login")),
    ).toBe(true);
  });

  it("rejects cross-origin, missing, and malformed origins", async () => {
    const { isSameOriginRequest } = await import("@/lib/auth/request-origin");
    const requestUrl = new URL("http://0.0.0.0:3000/login");

    expect(
      isSameOriginRequest(
        new Headers({ host: "localhost:3000", origin: "http://attacker.test" }),
        requestUrl,
      ),
    ).toBe(false);
    expect(isSameOriginRequest(new Headers({ host: "localhost:3000" }), requestUrl))
      .toBe(false);
    expect(
      isSameOriginRequest(
        new Headers({ host: "localhost:3000", origin: "not-an-origin" }),
        requestUrl,
      ),
    ).toBe(false);
  });
});
