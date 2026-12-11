import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SitePageLayout } from "@/components/layout/site-page-layout";
import { ContactForm } from "@/components/contact/contact-form";
import { getPageBySlug } from "@/lib/wordpress";
import { stripHtml } from "@/lib/metadata";
import { siteConfig } from "@/site.config";

export const dynamic = "force-dynamic";

const headlessPageSlugs = new Set([
  "projects",
  "plants",
  "sea-berry",
  "gardening",
  "contact-us",
]);

function formatProjectsContent(content: string): string {
  const copyReplacements = [
    [
      "Farm2Hope builds urban gardens in collaboration with organisations that share a mission to serve the community. The current partners include two community organisations and a channel partner promoting organic, healthy products.",
      "Farm2Hope strategy is to build ‘Urban Gardens’ in collaboration with entities who share a common mission to serve the community. Currently Farm2Hope is working with 2 such entities as follows:",
    ],
    [
      "Farm2Hope has formalised an agreement with FAST to build and manage an urban garden and provide services for FAST beneficiaries.",
      "Farm2Hope has recently formalised the agreement with FAST to build, manage the offer various services using ‘Urban Garden’ at FAST to the FAST beneficiaries.",
    ],
  ] as const;

  for (const [currentCopy, originalCopy] of copyReplacements) {
    if (!content.includes(currentCopy)) {
      throw new Error("Projects page content does not match the expected source copy.");
    }
    content = content.replace(currentCopy, originalCopy);
  }

  const fastDetailsPattern =
    /(<ul\b[^>]*class="[^"]*\bwp-block-list\b[^"]*"[^>]*>[\s\S]*?<\/ul>\s*<p\b[^>]*>[\s\S]*?<\/p>\s*<figure\b[^>]*>[\s\S]*?<\/figure>)/;
  const fastDetails = content.match(fastDetailsPattern)?.[1];
  if (!fastDetails) {
    throw new Error("Projects page is missing the FAST project details.");
  }

  const fastIntro =
    '<p class="wp-block-paragraph">Farm2Hope will be developing services to the following categories of FAST beneficiaries:</p>';
  return content.replace(
    fastDetailsPattern,
    `<div class="projects-fast-details">${fastIntro}${fastDetails}</div>`,
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!headlessPageSlugs.has(slug)) return {};

  const page = await getPageBySlug(slug);
  if (!page) return {};

  const description = page.excerpt?.rendered
    ? stripHtml(page.excerpt.rendered)
    : stripHtml(page.content.rendered).slice(0, 200);

  return {
    title: page.title.rendered,
    description,
    alternates: { canonical: `/${slug}` },
    openGraph: {
      title: page.title.rendered,
      description,
      url: `${siteConfig.site_domain}/${slug}`,
      type: "website",
    },
  };
}

export default async function WordPressPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!headlessPageSlugs.has(slug)) notFound();

  const page = await getPageBySlug(slug);
  if (!page) notFound();

  const content =
    slug === "projects"
      ? formatProjectsContent(page.content.rendered)
      : page.content.rendered;

  return (
    <SitePageLayout
      title={page.title.rendered}
      className={`site-page--wordpress site-page--${slug}`}
      titleClassName={slug === "contact-us" ? undefined : "sr-only"}
    >
      <article
        className="site-page__article"
        dangerouslySetInnerHTML={{ __html: content }}
      />
      {slug === "contact-us" && <ContactForm />}
    </SitePageLayout>
  );
}
