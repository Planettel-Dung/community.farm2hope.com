import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Prose } from "@/components/craft";
import { SitePageLayout } from "@/components/layout/site-page-layout";
import { getProductBySlug } from "@/lib/wordpress";
import { decodeHtmlEntities, stripHtml } from "@/lib/metadata";
import { formatCurrency } from "@/lib/utils";

export const revalidate = 3600;

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) return {};

  return {
    title: decodeHtmlEntities(product.name),
    description:
      decodeHtmlEntities(
        stripHtml(product.short_description || product.description)
      ).slice(0, 200) || decodeHtmlEntities(product.name),
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  const price = formatCurrency(
    product.prices.price,
    product.prices.currency_code,
    product.prices.currency_minor_unit
  );

  return (
    <SitePageLayout
      title={decodeHtmlEntities(product.name)}
      contentClassName="site-page__content--wide"
    >
      <Link
        href="/products/"
        className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        &larr; Back to products
      </Link>

      <div className="grid gap-8 md:grid-cols-2 md:items-start">
        {product.images[0] ? (
          <div className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
            <Image
              src={product.images[0].src}
              alt={product.images[0].alt || decodeHtmlEntities(product.name)}
              fill
              priority
              unoptimized
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        ) : (
          <div className="flex aspect-square items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">
            Image not available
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
            <p className="text-sm text-destructive">This product is out of stock.</p>
          )}

          {product.is_purchasable && product.is_in_stock && (
            <a
              href={product.permalink}
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Buy product
            </a>
          )}
        </div>
      </div>

      {product.description && (
        <Prose className="site-page__article">
          <h2>Product description</h2>
          <div dangerouslySetInnerHTML={{ __html: product.description }} />
        </Prose>
      )}
    </SitePageLayout>
  );
}
