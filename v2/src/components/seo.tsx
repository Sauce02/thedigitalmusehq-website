import Link from 'next/link';
import { env } from '@/lib/env';
/** Every page names the same publisher, described in full on the home page. */
export const ORG = `${env.siteUrl}/#organization`;
export const JsonLd = ({ data }: { data: object | object[] }) => (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
  />
);
/** Breadcrumb links plus the matching structured data. The last item is the current page. */
export function Crumbs({ items }: { items: [string, string][] }) {
  const all: [string, string][] = [['Home', '/'], ...items];
  return (
    <>
      <nav aria-label="Breadcrumb">
        {/* One link back on phones, where the full trail would wrap onto two or three lines. */}
        <Link href={all.at(-2)![1]} className="inline-flex min-h-11 items-center gap-2 text-muted sm:hidden">
          <span aria-hidden="true">←</span>
          {all.at(-2)![0]}
        </Link>
        <ol className="flex flex-wrap gap-x-2 text-muted max-sm:hidden">
          {all.map(([t, h], i) => (
            <li key={h} className="flex gap-2">
              {i < all.length - 1 ? (
                <>
                  <Link href={h} className="py-1">
                    {t}
                  </Link>
                  <span aria-hidden="true" className="py-1">
                    /
                  </span>
                </>
              ) : (
                <span aria-current="page" className="py-1">
                  {t}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: all.map(([name, h], i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name,
            item: env.siteUrl + h,
          })),
        }}
      />
    </>
  );
}
export const PageHead = ({
  title,
  children,
  crumbs,
  className = '',
}: {
  title: React.ReactNode;
  children?: React.ReactNode;
  crumbs?: [string, string][];
  className?: string;
}) => (
  <header className={`wrap pt-8 pb-12 lg:pt-12 lg:pb-16 ${className}`}>
    {crumbs && <Crumbs items={crumbs} />}
    <h1 className="mt-6 max-w-[16ch]">{title}</h1>
    {children && <div className="lede mt-6">{children}</div>}
  </header>
);
