import { Section, Container } from "@/components/craft";
import { siteConfig } from "@/site.config";
import Image from "next/image";
import Link from "next/link";
import type { WordPressSiteChrome } from "@/lib/wordpress";

export function Footer({
  footer,
}: {
  footer: WordPressSiteChrome["footer"];
}) {
  return (
    <footer>
      <Section className="site-footer">
        <Container className="grid gap-12 md:grid-cols-[1.5fr_1fr]">
          <div className="flex flex-col gap-6 not-prose">
            <Link href="/" className="w-fit">
              <h3 className="sr-only">{siteConfig.site_name}</h3>
              <Image
                src={siteConfig.site_logo}
                alt={siteConfig.site_name}
                width={150}
                height={55}
                className="h-auto w-36"
              />
            </Link>
            <p>{siteConfig.site_description}</p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
            <h5 className="font-medium text-base">Explore Farm2Hope</h5>
            {footer.links.map(({ label, href }) => (
              <Link
                className="hover:underline underline-offset-4"
                key={href}
                href={href}
              >
                {label}
              </Link>
            ))}
          </nav>
        </Container>
        <Container className="site-footer__bottom not-prose flex flex-col md:flex-row md:gap-2 gap-6 justify-between md:items-center">
          <p className="text-muted-foreground">{footer.copyright}</p>
        </Container>
      </Section>
    </footer>
  );
}
