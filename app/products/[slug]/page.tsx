import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Prose } from "@/components/craft";
import { SitePageLayout } from "@/components/layout/site-page-layout";
import { getProductBySlug } from "@/lib/wordpress";
import { stripHtml } from "@/lib/metadata";

export const revalidate = 3600;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

function formatPrice(
  price: string,
  currencyCode: string,
  minorUnit: number
): string | undefined {
  const amount = Number(price) / 10 ** minorUnit;

  if (!Number.isFinite(amount)) return undefined;

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode,
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toFixed(minorUnit)}`;
  }
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) return {};

  return {
    title: product.name,
    description:
      stripHtml(product.short_description || product.description).slice(
        0,
        200
      ) || product.name,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const price = formatPrice(
    product.prices.price,
    product.prices.currency_code,
    product.prices.currency_minor_unit
  );

  return (
    <SitePageLayout
      title={product.name}
      contentClassName="site-page__content--wide"
    >
      <Link
        href="/"
        className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        &larr; Quay lại danh sách sản phẩm
      </Link>

      <div className="grid gap-8 md:grid-cols-2 md:items-start">
        {product.images[0] ? (
          <div className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
            <Image
              src={product.images[0].src}
              alt={product.images[0].alt || product.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="flex aspect-square items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
            Chưa có hình ảnh
          </div>
        )}

        <div className="space-y-6">
          <Prose>
            {product.short_description && (
              <div
                dangerouslySetInnerHTML={{
                  __html: product.short_description,
                }}
              />
            )}
          </Prose>

          {price && <p className="text-2xl font-semibold">{price}</p>}

          {!product.is_in_stock && (
            <p className="text-sm text-destructive">Sản phẩm hiện đã hết hàng.</p>
          )}

          {product.is_purchasable && product.is_in_stock && (
            <a
              href={product.permalink}
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Mua sản phẩm
            </a>
          )}
        </div>
      </div>

      {product.description && (
        <Prose className="site-page__article">
          <h2>Mô tả sản phẩm</h2>
          <div dangerouslySetInnerHTML={{ __html: product.description }} />
        </Prose>
      )}
    </SitePageLayout>
  );
}
