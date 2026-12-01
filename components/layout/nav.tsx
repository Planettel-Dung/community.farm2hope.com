import { Button } from "@/components/ui/button";
import { MobileNav } from "@/components/nav/mobile-nav";
import { siteConfig } from "@/site.config";
import { cn } from "@/lib/utils";
import type { WordPressMenuLink } from "@/lib/wordpress";
import Image from "next/image";
import Link from "next/link";

interface NavProps {
  links: WordPressMenuLink[];
  session: { name: string } | null;
  className?: string;
  children?: React.ReactNode;
  id?: string;
}

export function Nav({ links, session, className, children, id }: NavProps) {
  return (
    <nav
      aria-label="Main navigation"
      className={cn("site-nav sticky z-50 top-0 bg-background", className)}
      id={id}
    >
      <div
        id="nav-container"
        className="site-nav__inner mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-3 sm:px-8"
      >
        <Link
          className="site-brand shrink-0 transition-opacity hover:opacity-80"
          href="/"
        >
          <Image
            src={siteConfig.site_logo}
            alt={siteConfig.site_name}
            loading="eager"
            width={150}
            height={55}
            className="site-brand__logo h-auto w-36 sm:w-40"
          />
        </Link>
        {children}
        <div className="flex items-center gap-2">
          <div className="site-nav__links mx-2 hidden items-center xl:flex">
            {links.map(({ label, href }) => (
              <Button
                key={href}
                asChild
                variant="ghost"
                size="sm"
                className="site-nav__link"
              >
                <Link href={href} prefetch={false}>
                  {label}
                </Link>
              </Button>
            ))}
            {session && (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/my-account">My account</Link>
                </Button>
                <form action="/api/auth/logout" method="post">
                  <Button type="submit" variant="ghost" size="sm">
                    Đăng xuất
                  </Button>
                </form>
              </>
            )}
          </div>
          <MobileNav links={links} session={session} />
        </div>
      </div>
    </nav>
  );
}
