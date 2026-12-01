import Link from "next/link";
import { SitePageLayout } from "@/components/layout/site-page-layout";
import BackButton from "@/components/back";

interface ArchiveListProps<T> {
  title: string;
  items: T[];
  getItemHref: (item: T) => string;
  getItemLabel: (item: T) => string;
  emptyMessage: string;
}

export function ArchiveList<T extends { id: number | string }>({
  title,
  items,
  getItemHref,
  getItemLabel,
  emptyMessage,
}: ArchiveListProps<T>) {
  return (
    <SitePageLayout title={title}>
      <div className="site-page__archive">
        {items.length > 0 ? (
          <ul className="site-page__archive-list">
            {items.map((item) => (
              <li key={item.id}>
                <Link href={getItemHref(item)}>{getItemLabel(item)}</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">{emptyMessage}</p>
        )}
        <BackButton />
      </div>
    </SitePageLayout>
  );
}
