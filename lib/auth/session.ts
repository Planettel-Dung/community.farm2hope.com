import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { cookies } from "next/headers";

const SESSION_TTL_SECONDS = 60 * 60 * 8;
const FLOW_TTL_SECONDS = 60 * 10;

export interface AuthSession {
  sub: string;
  name: string;
  email?: string;
  wordpressToken?: string;
  expiresAt: number;
}

export interface OAuthFlow {
  state: string;
  createdAt: number;
}

function getEncryptionKey(): Buffer {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("AUTH_SESSION_SECRET must contain at least 32 bytes");
  }

  return createHash("sha256").update(secret).digest();
}

export function sealAuthData(value: AuthSession | OAuthFlow): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [iv, tag, ciphertext].map((part) => part.toString("base64url")).join(".");
}

export function unsealAuthData<T>(sealed: string): T | null {
  try {
    const [ivValue, tagValue, ciphertextValue] = sealed.split(".");
    if (!ivValue || !tagValue || !ciphertextValue) return null;

    const decipher = createDecipheriv(
      "aes-256-gcm",
      getEncryptionKey(),
      Buffer.from(ivValue, "base64url")
    );
    decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(ciphertextValue, "base64url")),
      decipher.final(),
    ]).toString("utf8");

    return JSON.parse(plaintext) as T;
  } catch {
    return null;
  }
}

export function getSessionCookieName(): string {
  return process.env.NODE_ENV === "production"
    ? "__Host-next-session"
    : "next-session";
}

export function getFlowCookieName(): string {
  return process.env.NODE_ENV === "production"
    ? "__Host-oauth-flow"
    : "oauth-flow";
}

export function getCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export function createAuthSession(
  sub: string,
  name: string,
  email?: string,
  maxAgeSeconds = SESSION_TTL_SECONDS,
  wordpressToken?: string
): AuthSession {
  return {
    sub,
    name,
    ...(email ? { email } : {}),
    ...(wordpressToken ? { wordpressToken } : {}),
    expiresAt:
      Math.floor(Date.now() / 1000) +
      Math.min(SESSION_TTL_SECONDS, Math.max(60, maxAgeSeconds)),
  };
}

export async function getAuthSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(getSessionCookieName())?.value;
  if (!value) return null;

  const session = unsealAuthData<AuthSession>(value);
  if (
    !session ||
    typeof session.sub !== "string" ||
    typeof session.expiresAt !== "number" ||
    session.expiresAt <= Math.floor(Date.now() / 1000)
  ) {
    return null;
  }

  return session;
}

export const authFlowTtlSeconds = FLOW_TTL_SECONDS;
