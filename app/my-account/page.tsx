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
  { id: "dashboard", label: "Tổng quan", icon: UserRound },
  { id: "orders", label: "Đơn hàng", icon: Package },
  { id: "downloads", label: "Tệp tải xuống", icon: Download },
  { id: "addresses", label: "Địa chỉ", icon: MapPin },
  { id: "account-details", label: "Thông tin tài khoản", icon: UserRound },
] as const;

type AccountSection = (typeof accountSections)[number]["id"];

type AccountPageProps = {
  searchParams: Promise<{ tab?: string; page?: string; order?: string }>;
};

function formatOrderAmount(amount: string, currency: string) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency,
  }).format(Number(amount));
}

function getOrdersErrorMessage(error: CustomerOrdersError) {
  if (error.reason === "plugin-unavailable") {
    return "API đơn hàng Next.js chưa được cài hoặc kích hoạt trên WordPress. Hãy xem hướng dẫn cài plugin trong README.";
  }
  if (error.reason === "missing-token") {
    return "Phiên hiện tại không có JWT cần thiết để truy cập WooCommerce. Hãy đăng xuất rồi đăng nhập lại bằng form Next.js.";
  }
  if (error.reason === "token-rejected") {
    return "WordPress không chấp nhận JWT. Đăng nhập lại để lấy token mới; nếu vẫn xảy ra, kiểm tra JWT_AUTH_SECRET_KEY và header Authorization trên máy chủ WordPress.";
  }
  if (error.reason === "auth-context-missing") {
    return "JWT hợp lệ nhưng WordPress chưa gắn token với user trong endpoint đơn hàng. Kiểm tra cấu hình header Authorization trên hosting.";
  }
  if (error.reason === "unauthorized") {
    return "WordPress chưa nhận diện JWT của phiên đăng nhập. Hãy kiểm tra cấu hình chuyển tiếp header Authorization trong .htaccess hoặc cấu hình máy chủ, rồi đăng nhập lại.";
  }
  if (
    error.reason === "forbidden" &&
    error.wordpressCode === "jwt_auth_bad_config" &&
    error.tokenValidationCode === "jwt_auth_valid_token"
  ) {
    return "Endpoint kiểm tra trả jwt_auth_valid_token, nhưng endpoint đơn hàng lại trả jwt_auth_bad_config. Hãy kiểm tra log WordPress/plugin JWT khi gọi API đơn hàng.";
  }
  if (error.wordpressCode === "jwt_auth_bad_config") {
    return `Endpoint đơn hàng trả jwt_auth_bad_config; mã endpoint kiểm tra JWT: ${error.tokenValidationCode || "không xác định"}.`;
  }
  if (error.reason === "forbidden") {
    return `WordPress trả lỗi ${error.wordpressCode || "403"} dù JWT hợp lệ. Kiểm tra mã lỗi này trong log WordPress và quy tắc bảo mật/WAF đang chặn REST API.`;
  }
  if (error.reason === "not-found") {
    return "Không tìm thấy đơn hàng này hoặc bạn không có quyền xem đơn hàng.";
  }
  return "Không thể tải đơn hàng từ WooCommerce. Hãy thử lại sau hoặc kiểm tra cấu hình WordPress.";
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
        <p className="text-sm text-muted-foreground">Tài khoản của tôi</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Xin chào, {session.name}
        </h1>
      </header>

      <div className="grid gap-8 md:grid-cols-[240px_minmax(0,1fr)]">
        <nav
          aria-label="Điều hướng tài khoản"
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
              Đăng xuất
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
                Tổng quan
              </h2>
              <p className="mt-3 leading-7 text-muted-foreground">
                Từ trang tài khoản, bạn có thể xem và quản lý thông tin tài
                khoản. Xin chào <strong className="text-foreground">{session.name}</strong>.
              </p>
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <div className="rounded-md border p-4">
                  <p className="text-sm text-muted-foreground">Tên tài khoản</p>
                  <p className="mt-1 font-medium">{session.name}</p>
                </div>
                <div className="rounded-md border p-4">
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="mt-1 break-all font-medium">
                    {session.email || "Chưa có email"}
                  </p>
                </div>
              </div>
              <Link
                href="/my-account?tab=account-details"
                className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                Xem thông tin tài khoản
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
                Thông tin tài khoản
              </h2>
              <dl className="mt-6 divide-y">
                <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-sm text-muted-foreground">Tên hiển thị</dt>
                  <dd className="font-medium">{session.name}</dd>
                </div>
                <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-sm text-muted-foreground">Địa chỉ email</dt>
                  <dd className="break-all font-medium">
                    {session.email || "Chưa có email"}
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Thông tin được đồng bộ từ tài khoản WordPress. Chỉnh sửa hồ sơ
                và đổi mật khẩu cần được bật qua REST API trên WordPress.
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
                    ← Quay lại danh sách đơn hàng
                  </Link>
                  {orderDetail.ok ? (
                    <>
                      <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                        <div>
                          <h2
                            id="account-section-title"
                            className="text-xl font-semibold"
                          >
                            Đơn hàng #{orderDetail.data.number}
                          </h2>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {orderDetail.data.date_created
                              ? new Date(
                                  orderDetail.data.date_created
                                ).toLocaleString("vi-VN")
                              : "Chưa có ngày"}
                          </p>
                        </div>
                        <span className="rounded-full bg-muted px-3 py-1 text-sm">
                          {orderDetail.data.status}
                        </span>
                      </div>
                      <h3 className="mt-6 font-semibold">Sản phẩm</h3>
                      <ul className="mt-2 divide-y">
                        {orderDetail.data.items.map((item, index) => (
                          <li
                            key={`${orderDetail.data.id}-${index}`}
                            className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                          >
                            <div>
                              <p className="font-medium">{item.name}</p>
                              <p className="mt-1 text-sm text-muted-foreground">
                                Số lượng: {item.quantity}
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
                                  Tạm tính:{" "}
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
                          <dt className="text-muted-foreground">Giảm giá</dt>
                          <dd>
                            {formatOrderAmount(
                              orderDetail.data.discount_total,
                              orderDetail.data.currency
                            )}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Vận chuyển</dt>
                          <dd>
                            {formatOrderAmount(
                              orderDetail.data.shipping_total,
                              orderDetail.data.currency
                            )}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">Thuế</dt>
                          <dd>
                            {formatOrderAmount(
                              orderDetail.data.total_tax,
                              orderDetail.data.currency
                            )}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
                          <dt>Tổng cộng</dt>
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
                                Phương thức thanh toán
                              </dt>
                              <dd className="mt-1 font-medium">
                                {orderDetail.data.payment_method}
                              </dd>
                            </div>
                          )}
                          {orderDetail.data.shipping_method && (
                            <div>
                              <dt className="text-muted-foreground">
                                Phương thức vận chuyển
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
                    Đơn hàng
                  </h2>
              {ordersPage?.ok ? (
                <>
                  {ordersPage.data.orders.length === 0 ? (
                    <p className="mt-4 leading-7 text-muted-foreground">
                      Bạn chưa có đơn hàng nào.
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
                                Đơn hàng #{order.number}
                              </p>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {order.date_created
                                  ? new Date(
                                      order.date_created
                                    ).toLocaleDateString("vi-VN")
                                  : "Chưa có ngày"}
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
                                  {new Intl.NumberFormat("vi-VN", {
                                    style: "currency",
                                    currency: order.currency,
                                  }).format(Number(item.total))}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <p className="border-t pt-3 text-right text-sm">
                            Tổng cộng:{" "}
                            <strong>
                              {new Intl.NumberFormat("vi-VN", {
                                style: "currency",
                                currency: order.currency,
                              }).format(Number(order.total))}
                            </strong>
                          </p>
                          <Link
                            href={`/my-account?tab=orders&order=${order.id}`}
                            className="mt-4 inline-flex text-sm font-medium text-primary hover:underline"
                          >
                            Xem chi tiết đơn hàng
                          </Link>
                        </article>
                      ))}
                    </div>
                  )}
                  {ordersPage.data.total_pages > 1 && (
                    <nav
                      aria-label="Phân trang đơn hàng"
                      className="mt-6 flex items-center justify-between"
                    >
                      {ordersPage.data.page > 1 ? (
                        <Link
                          href={`/my-account?tab=orders&page=${ordersPage.data.page - 1}`}
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          ← Trang trước
                        </Link>
                      ) : (
                        <span />
                      )}
                      <span className="text-sm text-muted-foreground">
                        Trang {ordersPage.data.page} /{" "}
                        {ordersPage.data.total_pages}
                      </span>
                      {ordersPage.data.page < ordersPage.data.total_pages ? (
                        <Link
                          href={`/my-account?tab=orders&page=${ordersPage.data.page + 1}`}
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          Trang sau →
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
                    : "Không thể tải đơn hàng từ WooCommerce."}
                </p>
              )}
                </>
              )}
            </>
          )}

          {activeSection === "downloads" && (
            <>
              <h2 id="account-section-title" className="text-xl font-semibold">
                Tệp tải xuống
              </h2>
              <p className="mt-3 leading-7 text-muted-foreground">
                Endpoint đơn hàng hiện chỉ đọc thông tin đơn hàng. Muốn hiển
                thị tệp tải xuống cần bổ sung endpoint riêng kiểm tra quyền sở
                hữu từng mục download của khách hàng.
              </p>
            </>
          )}

          {activeSection === "addresses" && (
            <>
              <h2 id="account-section-title" className="text-xl font-semibold">
                Địa chỉ
              </h2>
              <p className="mt-3 leading-7 text-muted-foreground">
                Endpoint này không trả địa chỉ thanh toán hoặc giao hàng. Cần
                thêm endpoint riêng để đọc/cập nhật địa chỉ qua tài khoản JWT.
              </p>
            </>
          )}
        </section>
      </div>
    </SitePageLayout>
  );
}
