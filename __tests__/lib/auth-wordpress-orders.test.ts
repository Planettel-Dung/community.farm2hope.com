import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

describe("WordPress customer orders", () => {
  const session = {
    sub: "customer",
    name: "Test Customer",
    wordpressToken: "header.payload.signature",
    expiresAt: 1_900_000_000,
  };

  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("WORDPRESS_URL", "https://wordpress.example");
    vi.stubGlobal("fetch", vi.fn());
  });

  it("requests only the server-side customer orders endpoint with the JWT", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          orders: [
            {
              id: 12,
              number: "10012",
              status: "Processing",
              date_created: "2026-11-18T10:00:00+00:00",
              total: "25.00",
              currency: "USD",
              items: [{ name: "Product", quantity: 1, total: "25.00" }],
            },
          ],
          page: 2,
          per_page: 10,
          total: 11,
          total_pages: 2,
        }),
        { status: 200 }
      )
    );

    const { getCustomerOrders } = await import(
      "@/lib/auth/wordpress-orders"
    );
    const result = await getCustomerOrders(session, 2);

    expect(result).toMatchObject({
      ok: true,
      data: { page: 2, total: 11, orders: [{ number: "10012" }] },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      new URL(
        "https://wordpress.example/wp-json/next-account/v1/orders?page=2"
      ),
      expect.objectContaining({
        cache: "no-store",
        headers: {
          Authorization: "Bearer header.payload.signature",
          Accept: "application/json",
        },
      })
    );
  });

  it("requests a single customer order with the server-side JWT", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 12,
          number: "10012",
          status: "Processing",
          date_created: "2026-11-18T10:00:00+00:00",
          total: "25.00",
          currency: "USD",
          items: [
            {
              name: "Product",
              quantity: 1,
              subtotal: "30.00",
              total: "25.00",
              total_tax: "0.00",
            },
          ],
          discount_total: "5.00",
          shipping_total: "0.00",
          total_tax: "0.00",
          payment_method: "Credit card",
          shipping_method: "",
        }),
        { status: 200 }
      )
    );
    const { getCustomerOrder } = await import("@/lib/auth/wordpress-orders");

    await expect(getCustomerOrder(session, 12)).resolves.toMatchObject({
      ok: true,
      data: {
        id: 12,
        number: "10012",
        items: [{ subtotal: "30.00", total: "25.00" }],
        discount_total: "5.00",
        payment_method: "Credit card",
      },
    });
    const [requestedUrl, options] = vi.mocked(fetch).mock.calls[0];
    expect(String(requestedUrl)).toBe(
      "https://wordpress.example/wp-json/next-account/v1/orders/12"
    );
    expect(options).toMatchObject({
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });
    expect(options?.headers).toHaveProperty("Authorization");
  });

  it("does not fetch an invalid order ID", async () => {
    const { getCustomerOrder } = await import("@/lib/auth/wordpress-orders");

    await expect(getCustomerOrder(session, 0)).resolves.toEqual({
      ok: false,
      reason: "not-found",
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("reports an order the current user cannot access as not found", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          code: "next_account_order_not_found",
          data: { status: 404 },
        }),
        { status: 404 }
      )
    );
    const { getCustomerOrder } = await import("@/lib/auth/wordpress-orders");

    await expect(getCustomerOrder(session, 12)).resolves.toEqual({
      ok: false,
      reason: "not-found",
      wordpressCode: "next_account_order_not_found",
    });
  });

  it("reports when the detail endpoint is not installed", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ code: "rest_no_route" }), { status: 404 })
    );
    const { getCustomerOrder } = await import("@/lib/auth/wordpress-orders");

    await expect(getCustomerOrder(session, 12)).resolves.toEqual({
      ok: false,
      reason: "plugin-unavailable",
      wordpressCode: "rest_no_route",
    });
  });

  it("does not call WordPress without a JWT", async () => {
    const fetchMock = vi.mocked(fetch);
    const { getCustomerOrders } = await import(
      "@/lib/auth/wordpress-orders"
    );

    await expect(
      getCustomerOrders({ ...session, wordpressToken: undefined }, 1)
    ).resolves.toEqual({ ok: false, reason: "missing-token" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports WordPress rejecting the JWT separately from a missing local token", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
        JSON.stringify({
          code: "rest_forbidden",
          message: "Sorry, you are not allowed to do that.",
          data: { status: 401 },
        }),
        { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
        JSON.stringify({
          code: "jwt_auth_invalid_token",
          message: "Invalid token",
          data: { status: 403 },
        }),
        { status: 403 }
        )
      );
    const { getCustomerOrders } = await import(
      "@/lib/auth/wordpress-orders"
    );

    await expect(getCustomerOrders(session, 1)).resolves.toEqual({
      ok: false,
      reason: "token-rejected",
      tokenValidationCode: "jwt_auth_invalid_token",
      wordpressCode: "rest_forbidden",
    });
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      new URL("https://wordpress.example/wp-json/jwt-auth/v1/token/validate"),
      expect.objectContaining({ method: "POST" })
    );
  });

  it("reports missing Authorization forwarding when the JWT validates independently", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: "next_account_unauthorized",
            data: { status: 401 },
          }),
          { status: 401 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: "jwt_auth_valid_token",
            data: { status: 200 },
          }),
          { status: 200 }
        )
      );
    const { getCustomerOrders } = await import(
      "@/lib/auth/wordpress-orders"
    );

    await expect(getCustomerOrders(session, 1)).resolves.toEqual({
      ok: false,
      reason: "auth-context-missing",
      tokenValidationCode: "jwt_auth_valid_token",
      wordpressCode: "next_account_unauthorized",
    });
  });

  it("includes the WordPress error code when a valid token gets a forbidden response", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: "rest_forbidden",
            message: "Sorry, you are not allowed to do that.",
            data: { status: 403 },
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ code: "jwt_auth_valid_token" }),
          { status: 200 }
        )
      );
    const { getCustomerOrders } = await import(
      "@/lib/auth/wordpress-orders"
    );

    await expect(getCustomerOrders(session, 1)).resolves.toEqual({
      ok: false,
      reason: "forbidden",
      tokenValidationCode: "jwt_auth_valid_token",
      wordpressCode: "rest_forbidden",
    });
  });

  it("does not treat an unrelated HTTP 200 response as a valid JWT", async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: "jwt_auth_bad_config",
            data: { status: 403 },
          }),
          { status: 403 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Unexpected response" }), {
          status: 200,
        })
      );
    const { getCustomerOrders } = await import(
      "@/lib/auth/wordpress-orders"
    );

    await expect(getCustomerOrders(session, 1)).resolves.toEqual({
      ok: false,
      reason: "unauthorized",
      wordpressCode: "jwt_auth_bad_config",
    });
  });

  it("reports when the WordPress endpoint has not been installed", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 404 }));
    const { getCustomerOrders } = await import(
      "@/lib/auth/wordpress-orders"
    );

    await expect(getCustomerOrders(session, 1)).resolves.toEqual({
      ok: false,
      reason: "plugin-unavailable",
    });
  });

  it("rejects malformed order data", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ orders: [{ id: 1 }] }), { status: 200 })
    );
    const { getCustomerOrders } = await import(
      "@/lib/auth/wordpress-orders"
    );

    await expect(getCustomerOrders(session, 1)).resolves.toEqual({
      ok: false,
      reason: "unavailable",
    });
  });
});
