import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("auth session encryption", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_SESSION_SECRET", "test-session-secret-with-at-least-32-bytes");
  });

  it("encrypts and decrypts session data", async () => {
    const { sealAuthData, unsealAuthData } = await import("@/lib/auth/session");
    const session = {
      sub: "wp-user-42",
      name: "Test User",
      wordpressToken: "secret-wp-jwt",
      expiresAt: 1_900_000_000,
    };

    const encrypted = sealAuthData(session);
    expect(encrypted).not.toContain(session.wordpressToken);
    expect(unsealAuthData(encrypted)).toEqual(session);
  });

  it("rejects modified or malformed encrypted data", async () => {
    const { sealAuthData, unsealAuthData } = await import("@/lib/auth/session");
    const encrypted = sealAuthData({
      state: "state",
      createdAt: Date.now(),
    });
    const [iv, tag, ciphertext] = encrypted.split(".");
    const modifiedTag = `${tag[0] === "A" ? "B" : "A"}${tag.slice(1)}`;

    expect(unsealAuthData(`${iv}.${modifiedTag}.${ciphertext}`)).toBeNull();
    expect(unsealAuthData("invalid")).toBeNull();
  });

  it("requires a sufficiently long session secret", async () => {
    vi.stubEnv("AUTH_SESSION_SECRET", "short");
    const { sealAuthData } = await import("@/lib/auth/session");

    expect(() =>
      sealAuthData({
        state: "state",
        createdAt: Date.now(),
      })
    ).toThrow("AUTH_SESSION_SECRET");
  });
});
