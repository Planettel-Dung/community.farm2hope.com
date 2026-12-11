import {
  ArrowRight,
  Download,
  MapPin,
  Package,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth/session";
import { SitePageLayout } from "@/components/layout/site-page-layout";
import {
  getCustomerOrder,
  getCustomerOrders,
  type CustomerOrdersError,
} from "@/lib/auth/wordpress-orders";

export const dynamic = "force-dynamic";

const accountSections = [
  { id: "dashboard", label: "Dashboard", icon: UserRound },
  { id: "orders", label: "Orders", icon: Package },
  { id: "downloads", label: "Downloads", icon: Download },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "account-details", label: "Account details", icon: UserRound },
] as const;

type AccountSection = (typeof accountSections)[number]["id"];

type AccountPageProps = {
  searchParams: Promise<{ tab?: string; page?: string; order?: string }>;
};

function formatOrderAmount(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(Number(amount));
}

function getOrdersErrorMessage(error: CustomerOrdersError) {
  if (error.reason === "plugin-unavailable") {
    return "The Next.js orders API is not installed or enabled on WordPress. See the plugin installation instructions in the README.";
  }
  if (error.reason === "missing-token") {
    return "Your session is missing the JWT required to access WooCommerce. Sign out and sign in again using the Next.js login form.";
  }
  if (error.reason === "token-rejected") {
    return "WordPress rejected the JWT. Sign in again to get a new token. If the problem persists, check JWT_AUTH_SECRET_KEY and the Authorization header on the WordPress server.";
  }
  if (error.reason === "auth-context-missing") {
    return "The JWT is valid, but WordPress did not associate it with a user in the orders endpoint. Check the Authorization header configuration on the hosting server.";
  }
  if (error.reason === "unauthorized") {
    return "WordPress did not recognize the JWT for this session. Check that the Authorization header is forwarded in .htaccess or the server configuration, then sign in again.";
  }
  if (
    error.reason === "forbidden" &&
    error.wordpressCode === "jwt_auth_bad_config" &&
    error.tokenValidationCode === "jwt_auth_valid_token"
  ) {
    return "The token validation endpoint returned jwt_auth_valid_token, but the orders endpoint returned jwt_auth_bad_config. Check the WordPress/JWT plugin logs for the orders API request.";
  }
  if (error.wordpressCode === "jwt_auth_bad_config") {
    return `The orders endpoint returned jwt_auth_bad_config. JWT validation endpoint code: ${error.tokenValidationCode || "unknown"}.`;
  }
  if (error.reason === "forbidden") {
    return `WordPress returned error ${error.wordpressCode || "403"} even though the JWT is valid. Check the WordPress logs and any security/WAF rules blocking the REST API.`;
  }
  if (error.reason === "not-found") {
    return "This order could not be found, or you do not have permission to view it.";
  }
  return "Could not load orders from WooCommerce. Please try again later or check the WordPress configuration.";
}

export default async function MyAccountPage({
  searchParams,
}: AccountPageProps) {
  const [session, { tab, page: pageValue, order: orderValue }] = await Promise.all([
    getAuthSession(),
    searchParams,
  ]);
  if (!session) redirect("/bm-login?next=%2Fmy-account");

  const activeSection: AccountSection = accountSections.some(
    (section) => section.id === tab
  )
    ? (tab as AccountSection)
    : "dashboard";
  const requestedPage = Number(pageValue || "1");
  const orderId =
    orderValue && /^\d{1,15}$/.test(orderValue) ? Number(orderValue) : null;
  const ordersPage =
    activeSection === "orders" && !orderValue
      ? await getCustomerOrders(
          session,
          Number.isInteger(requestedPage) && requestedPage > 0
            ? Math.min(requestedPage, 1000)
            : 1
        )
      : undefined;
  const orderDetail =
    activeSection === "orders" && orderValue
      ? orderId && Number.isSafeInteger(orderId)
        ? await getCustomerOrder(session, orderId)
        : { ok: false as const, reason: "not-found" as const }
      : undefined;

  return (
    <SitePageLayout contentClassName="site-page__content--wide">
      <header className="mb-8 border-b pb-6">
        <p className="text-sm text-muted-foreground">My account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Hello, {session.name}
        </h1>
      </header>

      <div className="grid gap-8 md:grid-cols-[240px_minmax(0,1fr)]">
        <nav
          aria-label="Account navigation"
          className="flex flex-col gap-1"
        >
          {accountSections.map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              href={id === "dashboard" ? "/my-account" : `/my-account?tab=${id}`}
              aria-current={activeSection === id ? "page" : undefined}
              className={`flex items-center gap-3 rounded-md px-4 py-3 text-sm transition-colors ${
                activeSection === id
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </Link>
          ))}
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-md px-4 py-3 text-left text-sm text-foreground transition-colors hover:bg-muted"
            >
              <ArrowRight aria-hidden="true" className="size-4" />
              Log out
            </button>
          </form>
        </nav>

        <section
          aria-labelledby="account-section-title"
          className="min-h-72 rounded-lg border bg-card p-6 sm:p-8"
        >
          {activeSection === "dashboard" && (
            <>
              <h2
                id="account-section-title"
                className="text-xl font-semibold"
              >
                Dashboard
              </h2>
              <p className="mt-3 leading-7 text-muted-foreground">
                From your account dashboard, you can view and manage your
                account details. Hello, <strong className="text-foreground">{session.name}</strong>.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="rounded-md border p-4">
                  <p className="text-sm text-muted-foreground">Account name</p>
                  <p className="mt-1 font-medium">{session.name}</p>
                </div>
                <div className="rounded-md border p-4">
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="mt-1 break-all font-medium">
                    {session.email || "No email address"}
                  </p>
                </div>
              </div>
              <Link
                href="/my-account?tab=account-details"
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                View account details
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </>
          )}

          {activeSection === "account-details" && (
            <>
              <h2
                id="account-section-title"
                className="text-xl font-semibold"
              >
                Account details
              </h2>
              <dl className="mt-6 divide-y">
                <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-sm text-muted-foreground">Display name</dt>
                  <dd className="font-medium">{session.name}</dd>
                </div>
                <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-sm text-muted-foreground">Email address</dt>
                  <dd className="break-all font-medium">
                    {session.email || "No email address"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                This information is synced from your WordPress account. Profile
                editing and password changes must be enabled through the WordPress REST API.
              </p>
            </>
          )}

          {activeSection === "orders" && (
            <>
              {orderDetail ? (
                <>
                  <Link
                    href="/my-account?tab=orders"
                    className="text-sm font-medium text-primary hover:underline"
                  >
                    ← Back to orders
                  </Link>
                  {orderDetail.ok ? (
                    <>
                      <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                        <div>
                          <h2
                            id="account-section-title"
                            className="text-xl font-semibold"
                          >
                            Order #{orderDetail.data.number}
                          </h2>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {orderDetail.data.date_created
                              ? new Date(
                                  orderDetail.data.date_created
                                ).toLocaleString("en-US")
                              : "Date unavailable"}
                          </p>
                        </div>
                        <span className="rounded-full bg-muted px-3 py-1 text-sm">
                          {orderDetail.data.status}
                        </span>
                      </div>
                      <h3 className="mt-6 font-semibold">Products</h3>
                      <ul className="mt-2 divide-y">
                        {orderDetail.data.items.map((item, index) => (
                          <li
                            key={`${orderDetail.data.id}-${index}`}
                            className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                          >
                            <div>
                              <p className="font-medium">{item.name}</p>
                              <p className="mt-1 text-sm text-muted-foreground">
                                Quantity: {item.quantity}
                              </p>
                            </div>
                            <div className="text-sm sm:text-right">
                              <p>
                                {formatOrderAmount(
                                  item.total,
                                  orderDetail.data.currency
                                )}
                              </p>
                              {item.subtotal !== item.total && (
                                <p className="text-muted-foreground">
                                  Subtotal:{" "}
                                  {formatOrderAmount(
                                    item.subtotal,
                                    orderDetail.data.currency
                                  )}
                                </p>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                      <dl className="mt-2 space-y-2 border-t pt-4 text-sm">
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Discount</dt>
                          <dd>
                            {formatOrderAmount(
                              orderDetail.data.discount_total,
                              orderDetail.data.currency
                            )}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Shipping</dt>
                          <dd>
                            {formatOrderAmount(
                              orderDetail.data.shipping_total,
                              orderDetail.data.currency
                            )}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Tax</dt>
                          <dd>
                            {formatOrderAmount(
                              orderDetail.data.total_tax,
                              orderDetail.data.currency
                            )}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
                          <dt>Total</dt>
                          <dd>
                            {formatOrderAmount(
                              orderDetail.data.total,
                              orderDetail.data.currency
                            )}
                          </dd>
                        </div>
                      </dl>
                      {(orderDetail.data.payment_method ||
                        orderDetail.data.shipping_method) && (
                        <dl className="mt-6 grid gap-4 border-t pt-4 text-sm sm:grid-cols-2">
                          {orderDetail.data.payment_method && (
                            <div>
                              <dt className="text-muted-foreground">
                                Payment method
                              </dt>
                              <dd className="mt-1 font-medium">
                                {orderDetail.data.payment_method}
                              </dd>
                            </div>
                          )}
                          {orderDetail.data.shipping_method && (
                            <div>
                              <dt className="text-muted-foreground">
                                Shipping method
                              </dt>
                              <dd className="mt-1 font-medium">
                                {orderDetail.data.shipping_method}
                              </dd>
                            </div>
                          )}
                        </dl>
                      )}
                    </>
                  ) : (
                    <p role="alert" className="mt-4 leading-7 text-muted-foreground">
                      {getOrdersErrorMessage(orderDetail)}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <h2
                    id="account-section-title"
                    className="text-xl font-semibold"
                  >
                    Orders
                  </h2>
              {ordersPage?.ok ? (
                <>
                  {ordersPage.data.orders.length === 0 ? (
                    <p className="mt-4 leading-7 text-muted-foreground">
                      You have no orders yet.
                    </p>
                  ) : (
                    <div className="mt-6 space-y-4">
                      {ordersPage.data.orders.map((order) => (
                        <article
                          key={order.id}
                          className="rounded-md border p-4 sm:p-5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                            <div>
                              <p className="font-semibold">
                                Order #{order.number}
                              </p>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {order.date_created
                                  ? new Date(
                                      order.date_created
                                    ).toLocaleDateString("en-US")
                                  : "Date unavailable"}
                              </p>
                            </div>
                            <span className="rounded-full bg-muted px-3 py-1 text-sm">
                              {order.status}
                            </span>
                          </div>
                          <ul className="divide-y">
                            {order.items.map((item, index) => (
                              <li
                                key={`${order.id}-${index}`}
                                className="flex justify-between gap-4 py-3 text-sm"
                              >
                                <span>
                                  {item.name}{" "}
                                  <span className="text-muted-foreground">
                                    × {item.quantity}
                                  </span>
                                </span>
                                <span className="shrink-0">
                                  {new Intl.NumberFormat("en-US", {
                                    style: "currency",
                                    currency: order.currency,
                                  }).format(Number(item.total))}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <p className="border-t pt-3 text-right text-sm">
                            Total:{" "}
                            <strong>
                              {new Intl.NumberFormat("en-US", {
                                style: "currency",
                                currency: order.currency,
                              }).format(Number(order.total))}
                            </strong>
                          </p>
                          <Link
                            href={`/my-account?tab=orders&order=${order.id}`}
                            className="mt-4 inline-flex text-sm font-medium text-primary hover:underline"
                          >
                            View order details
                          </Link>
                        </article>
                      ))}
                    </div>
                  )}
                  {ordersPage.data.total_pages > 1 && (
                    <nav
                      aria-label="Orders pagination"
                      className="mt-6 flex items-center justify-between"
                    >
                      {ordersPage.data.page > 1 ? (
                        <Link
                          href={`/my-account?tab=orders&page=${ordersPage.data.page - 1}`}
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          ← Previous
                        </Link>
                      ) : (
                        <span />
                      )}
                      <span className="text-sm text-muted-foreground">
                        Page {ordersPage.data.page} of{" "}
                        {ordersPage.data.total_pages}
                      </span>
                      {ordersPage.data.page < ordersPage.data.total_pages ? (
                        <Link
                          href={`/my-account?tab=orders&page=${ordersPage.data.page + 1}`}
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          Next →
                        </Link>
                      ) : (
                        <span />
                      )}
                    </nav>
                  )}
                </>
              ) : (
                <p role="alert" className="mt-4 leading-7 text-muted-foreground">
                  {ordersPage
                    ? getOrdersErrorMessage(ordersPage)
                    : "Could not load orders from WooCommerce."}
                </p>
              )}
                </>
              )}
            </>
          )}

          {activeSection === "downloads" && (
            <>
              <h2 id="account-section-title" className="text-xl font-semibold">
                Downloads
              </h2>
              <p className="mt-3 leading-7 text-muted-foreground">
                The orders endpoint currently only returns order information.
                A separate endpoint is needed to verify ownership and display
                your downloadable files.
              </p>
            </>
          )}

          {activeSection === "addresses" && (
            <>
              <h2 id="account-section-title" className="text-xl font-semibold">
                Addresses
              </h2>
              <p className="mt-3 leading-7 text-muted-foreground">
                This endpoint does not return billing or shipping addresses.
                A separate endpoint is needed to view or update addresses using
                your JWT account.
              </p>
            </>
          )}
        </section>
      </div>
    </SitePageLayout>
  );
}
