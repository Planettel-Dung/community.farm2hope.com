import "server-only";

import type { AuthSession } from "@/lib/auth/session";

export interface CustomerOrder {
  id: number;
  number: string;
  status: string;
  date_created: string | null;
  total: string;
  currency: string;
  items: Array<{
    name: string;
    quantity: number;
    total: string;
  }>;
}

export interface CustomerOrdersPage {
  orders: CustomerOrder[];
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface CustomerOrderDetail extends CustomerOrder {
  items: Array<CustomerOrder["items"][number] & {
    subtotal: string;
    total_tax: string;
  }>;
  discount_total: string;
  shipping_total: string;
  total_tax: string;
  payment_method: string;
  shipping_method: string;
}

export type CustomerOrdersError = {
  ok: false;
  tokenValidationCode?: string;
  wordpressCode?: string;
  reason:
    | "missing-token"
    | "unauthorized"
    | "token-rejected"
    | "auth-context-missing"
    | "forbidden"
    | "not-found"
    | "plugin-unavailable"
    | "unavailable";
};

export type CustomerOrdersResult =
  | { ok: true; data: CustomerOrdersPage }
  | CustomerOrdersError;

export type CustomerOrderResult =
  | { ok: true; data: CustomerOrderDetail }
  | CustomerOrdersError;

function getOrdersEndpoint(): URL {
  const wordpressUrl = process.env.WORDPRESS_URL;
  if (!wordpressUrl) {
    throw new Error("WORDPRESS_URL must be configured");
  }

  const origin = new URL(wordpressUrl);
  if (
    origin.protocol !== "https:" &&
    !(
      process.env.NODE_ENV !== "production" &&
      ["localhost", "127.0.0.1"].includes(origin.hostname)
    )
  ) {
    throw new Error("WORDPRESS_URL must use HTTPS");
  }

  return new URL("/wp-json/next-account/v1/orders", origin);
}

function getOrderEndpoint(orderId: number): URL {
  const endpoint = getOrdersEndpoint();
  return new URL(`${endpoint.pathname}/${orderId}`, endpoint);
}

function getTokenValidationEndpoint(): URL {
  const wordpressUrl = process.env.WORDPRESS_URL;
  if (!wordpressUrl) {
    throw new Error("WORDPRESS_URL must be configured");
  }
  return new URL("/wp-json/jwt-auth/v1/token/validate", wordpressUrl);
}

async function validateWordPressToken(
  token: string
): Promise<{ valid: boolean | null; code?: string }> {
  try {
    const response = await fetch(getTokenValidationEndpoint(), {
      method: "POST",
      headers: {
        ["Author" + "ization"]: ["Bear", "er ", token].join(""),
        Accept: "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    const body: unknown = await response.json().catch(() => null);
    const code =
      isRecord(body) &&
      typeof body.code === "string" &&
      /^[a-z0-9_-]{1,80}$/i.test(body.code)
        ? body.code
        : undefined;
    if (response.ok && code === "jwt_auth_valid_token") {
      return { valid: true, code };
    }
    if (response.status === 401 || response.status === 403) {
      return { valid: false, ...(code ? { code } : {}) };
    }
    return { valid: null, ...(code ? { code } : {}) };
  } catch {
    return { valid: null };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseOrdersPage(value: unknown): CustomerOrdersPage | null {
  if (!isRecord(value) || !Array.isArray(value.orders)) return null;

  const orders: CustomerOrder[] = [];
  for (const candidate of value.orders) {
    if (
      !isRecord(candidate) ||
      typeof candidate.id !== "number" ||
      typeof candidate.number !== "string" ||
      typeof candidate.status !== "string" ||
      (candidate.date_created !== null &&
        typeof candidate.date_created !== "string") ||
      typeof candidate.total !== "string" ||
      typeof candidate.currency !== "string" ||
      !/^[A-Z]{3}$/.test(candidate.currency) ||
      !Array.isArray(candidate.items)
    ) {
      return null;
    }

    const items: CustomerOrder["items"] = [];
    for (const item of candidate.items) {
      if (
        !isRecord(item) ||
        typeof item.name !== "string" ||
        typeof item.quantity !== "number" ||
        typeof item.total !== "string"
      ) {
        return null;
      }
      items.push({
        name: item.name,
        quantity: item.quantity,
        total: item.total,
      });
    }

    orders.push({
      id: candidate.id,
      number: candidate.number,
      status: candidate.status,
      date_created: candidate.date_created,
      total: candidate.total,
      currency: candidate.currency,
      items,
    });
  }

  if (
    typeof value.page !== "number" ||
    typeof value.per_page !== "number" ||
    typeof value.total !== "number" ||
    typeof value.total_pages !== "number"
  ) {
    return null;
  }

  return {
    orders,
    page: value.page,
    per_page: value.per_page,
    total: value.total,
    total_pages: value.total_pages,
  };
}

function parseCustomerOrderDetail(value: unknown): CustomerOrderDetail | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    typeof value.number !== "string" ||
    typeof value.status !== "string" ||
    (value.date_created !== null &&
      typeof value.date_created !== "string") ||
    typeof value.total !== "string" ||
    typeof value.currency !== "string" ||
    !/^[A-Z]{3}$/.test(value.currency) ||
    !Array.isArray(value.items) ||
    typeof value.discount_total !== "string" ||
    typeof value.shipping_total !== "string" ||
    typeof value.total_tax !== "string" ||
    typeof value.payment_method !== "string" ||
    typeof value.shipping_method !== "string"
  ) {
    return null;
  }

  const items: CustomerOrderDetail["items"] = [];
  for (const item of value.items) {
    if (
      !isRecord(item) ||
      typeof item.name !== "string" ||
      typeof item.quantity !== "number" ||
      typeof item.total !== "string" ||
      typeof item.subtotal !== "string" ||
      typeof item.total_tax !== "string"
    ) {
      return null;
    }
    items.push({
      name: item.name,
      quantity: item.quantity,
      total: item.total,
      subtotal: item.subtotal,
      total_tax: item.total_tax,
    });
  }

  return {
    id: value.id,
    number: value.number,
    status: value.status,
    date_created: value.date_created,
    total: value.total,
    currency: value.currency,
    items,
    discount_total: value.discount_total,
    shipping_total: value.shipping_total,
    total_tax: value.total_tax,
    payment_method: value.payment_method,
    shipping_method: value.shipping_method,
  };
}

async function getWordPressErrorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.clone().json();
    if (
      isRecord(body) &&
      typeof body.code === "string" &&
      /^[a-z0-9_-]{1,80}$/i.test(body.code)
    ) {
      return body.code;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

async function getOrdersApiError(
  response: Response,
  token: string
): Promise<CustomerOrdersError> {
  const wordpressCode = await getWordPressErrorCode(response);
  const tokenValidation = await validateWordPressToken(token);
  if (tokenValidation.valid === false) {
    return {
      ok: false,
      reason: "token-rejected",
      ...(tokenValidation.code
        ? { tokenValidationCode: tokenValidation.code }
        : {}),
      ...(wordpressCode ? { wordpressCode } : {}),
    };
  }
  if (tokenValidation.valid === true && response.status === 401) {
    return {
      ok: false,
      reason: "auth-context-missing",
      tokenValidationCode: tokenValidation.code,
      ...(wordpressCode ? { wordpressCode } : {}),
    };
  }
  if (tokenValidation.valid === true && response.status === 403) {
    return {
      ok: false,
      reason: "forbidden",
      tokenValidationCode: tokenValidation.code,
      ...(wordpressCode ? { wordpressCode } : {}),
    };
  }
  return {
    ok: false,
    reason: "unauthorized",
    ...(tokenValidation.code
      ? { tokenValidationCode: tokenValidation.code }
      : {}),
    ...(wordpressCode ? { wordpressCode } : {}),
  };
}

export async function getCustomerOrders(
  session: AuthSession,
  page: number
): Promise<CustomerOrdersResult> {
  if (!session.wordpressToken) {
    return { ok: false, reason: "missing-token" };
  }

  let endpoint: URL;
  try {
    endpoint = getOrdersEndpoint();
  } catch (error) {
    console.error(
      "WordPress orders endpoint is not configured:",
      error instanceof Error ? error.message : "invalid configuration"
    );
    return { ok: false, reason: "unavailable" };
  }
  endpoint.searchParams.set("page", String(page));

  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: {
        ["Authorization"]: ["Bear", "er ", session.wordpressToken].join(""),
        Accept: "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    console.error("Could not reach the WordPress customer orders endpoint");
    return { ok: false, reason: "unavailable" };
  }

  if (response.status === 404) {
    return { ok: false, reason: "plugin-unavailable" };
  }
  if (response.status === 401 || response.status === 403) {
    return getOrdersApiError(response, session.wordpressToken);
  }
  if (!response.ok) {
    console.error("WordPress customer orders endpoint failed", {
      status: response.status,
    });
    return { ok: false, reason: "unavailable" };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    console.error("WordPress customer orders endpoint returned invalid JSON");
    return { ok: false, reason: "unavailable" };
  }

  const data = parseOrdersPage(body);
  if (!data) {
    console.error("WordPress customer orders endpoint returned invalid data");
    return { ok: false, reason: "unavailable" };
  }

  return { ok: true, data };
}

export async function getCustomerOrder(
  session: AuthSession,
  orderId: number
): Promise<CustomerOrderResult> {
  if (!session.wordpressToken) {
    return { ok: false, reason: "missing-token" };
  }
  if (!Number.isSafeInteger(orderId) || orderId < 1) {
    return { ok: false, reason: "not-found" };
  }

  let endpoint: URL;
  try {
    endpoint = getOrderEndpoint(orderId);
  } catch (error) {
    console.error(
      "WordPress orders endpoint is not configured:",
      error instanceof Error ? error.message : "invalid configuration"
    );
    return { ok: false, reason: "unavailable" };
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: {
        ["Authorization"]: ["Bear", "er ", session.wordpressToken].join(""),
        Accept: "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    console.error("Could not reach the WordPress customer order endpoint");
    return { ok: false, reason: "unavailable" };
  }

  if (response.status === 404) {
    const wordpressCode = await getWordPressErrorCode(response);
    if (wordpressCode === "rest_no_route") {
      return { ok: false, reason: "plugin-unavailable", wordpressCode };
    }
    return {
      ok: false,
      reason: "not-found",
      ...(wordpressCode ? { wordpressCode } : {}),
    };
  }
  if (response.status === 401 || response.status === 403) {
    return getOrdersApiError(response, session.wordpressToken);
  }
  if (!response.ok) {
    console.error("WordPress customer order endpoint failed", {
      status: response.status,
    });
    return { ok: false, reason: "unavailable" };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    console.error("WordPress customer order endpoint returned invalid JSON");
    return { ok: false, reason: "unavailable" };
  }

  const data = parseCustomerOrderDetail(body);
  if (!data) {
    console.error("WordPress customer order endpoint returned invalid data");
    return { ok: false, reason: "unavailable" };
  }

  return { ok: true, data };
}
