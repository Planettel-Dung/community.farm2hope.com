import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SitePageLayoutProps {
  children: ReactNode;
  title?: ReactNode;
  variant?: "standard" | "home";
  className?: string;
  contentClassName?: string;
  titleClassName?: string;
}

export function SitePageLayout({
  children,
  title,
  variant = "standard",
  className,
  contentClassName,
  titleClassName,
}: SitePageLayoutProps) {
  return (
    <main
      className={cn(
        "site-page",
        variant === "home" && "site-page--home",
        className,
      )}
    >
      {title && (
        <header className="site-page__header">
          <h1 className={cn("site-page__title", titleClassName)}>{title}</h1>
        </header>
      )}
      <div className={cn("site-page__content", contentClassName)}>
        {children}
      </div>
    </main>
  );
}
