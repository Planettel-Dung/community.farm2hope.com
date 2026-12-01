import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPageBySlug } from "@/lib/wordpress";
import { stripHtml } from "@/lib/metadata";
import { SitePageLayout } from "@/components/layout/site-page-layout";
import { Farm2HopeHomepage } from "@/components/homepage/farm2hope-homepage";
import { siteConfig } from "@/site.config";

export const revalidate = 3600;

const homepageSlug = "farm2hope-home";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug(homepageSlug);

  if (!page) return {};

  const description = page.excerpt?.rendered
    ? stripHtml(page.excerpt.rendered)
    : stripHtml(page.content.rendered).slice(0, 200);

  return {
    title: siteConfig.site_name,
    description,
  };
}

export default async function Home() {
  const page = await getPageBySlug(homepageSlug);

  if (!page) notFound();

  return (
    <SitePageLayout variant="home">
      <Farm2HopeHomepage content={page.content.rendered} />
    </SitePageLayout>
  );
}
