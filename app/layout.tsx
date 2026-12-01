import "./globals.css";

import { Inter as FontSans } from "next/font/google";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Nav } from "@/components/layout/nav";
import { Footer } from "@/components/layout/footer";
import { Analytics } from "@vercel/analytics/react";
import { getAuthSession } from "@/lib/auth/session";
import { mainMenu, contentMenu } from "@/menu.config";

import { siteConfig } from "@/site.config";
import { cn } from "@/lib/utils";
import type { WordPressMenuLink } from "@/lib/wordpress";

import type { Metadata } from "next";

const isAuthenticationLink = ({ label }: { label: string }) =>
  /login|register|đăng nhập|đăng ký/i.test(label);

const font = FontSans({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.site_name,
    template: `%s | ${siteConfig.site_name}`,
  },
  description: siteConfig.site_description,
  metadataBase: new URL(siteConfig.site_domain),
  alternates: {
    canonical: "/",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authSession = await getAuthSession();
  const menuLinks: WordPressMenuLink[] = Object.entries(mainMenu).map(
    ([label, href]) => ({
      label: label.replace(/\b\w/g, (letter) => letter.toUpperCase()),
      href,
    }),
  );
  const footerLinks: WordPressMenuLink[] = Object.entries({
    ...mainMenu,
    ...contentMenu,
  }).map(([label, href]) => ({
    label: label.replace(/\b\w/g, (letter) => letter.toUpperCase()),
    href,
  }));
  const visibleMenuLinks = authSession
    ? menuLinks.filter((link) => !isAuthenticationLink(link))
    : menuLinks;
  const footer = {
    links: authSession
      ? footerLinks.filter((link) => !isAuthenticationLink(link))
      : footerLinks,
    copyright: `Copyright ${new Date().getFullYear()} ${siteConfig.site_name}`,
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head />
      <body className={cn("min-h-screen font-sans antialiased", font.variable)}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          disableTransitionOnChange
        >
          <Nav
            links={visibleMenuLinks}
            session={authSession ? { name: authSession.name } : null}
          />
          {children}
          <Footer footer={footer} />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
