import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { SitePageLayout } from "@/components/layout/site-page-layout";
import { getProducts } from "@/lib/wordpress";
import { decodeHtmlEntities, stripHtml } from "@/lib/metadata";
import { formatCurrency } from "@/lib/utils";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Shop",
  description: "Browse organic products from Farm2Hope.",
};

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <SitePageLayout title="Shop" contentClassName="site-page__content--wide">
      {products.length === 0 ? (
        <p>No products are available right now.</p>
      ) : (
        <ul className="grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const price = formatCurrency(
              product.prices.price,
              product.prices.currency_code,
              product.prices.currency_minor_unit
            );
            const name = decodeHtmlEntities(product.name);
            const summary = stripHtml(
              decodeHtmlEntities(
                product.short_description || product.description
              )
            );

            return (
              <li
                key={product.id}
                className="overflow-hidden rounded-lg border bg-card"
              >
                <Link
                  href={`/products/${product.slug}`}
                  className="group block h-full"
                >
                  {product.images[0] ? (
                    <div className="relative aspect-square overflow-hidden bg-muted">
                      <Image
                        src={product.images[0].src}
                        alt={product.images[0].alt || name}
                        fill
                        unoptimized
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform group-hover:scale-105"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-square items-center justify-center bg-muted text-sm text-muted-foreground">
                      Image not available
                    </div>
                  )}
                  <div className="space-y-2 p-5">
                    <h2 className="text-lg font-semibold leading-snug group-hover:underline">
                      {name}
                    </h2>
                    {summary && (
                      <p className="line-clamp-3 text-sm text-muted-foreground">
                        {summary}
                      </p>
                    )}
                    {price && (
                      <p className="pt-1 text-lg font-semibold">{price}</p>
                    )}
                    {!product.is_in_stock && (
                      <p className="text-sm text-destructive">Out of stock</p>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </SitePageLayout>
  );
}
