import { markdown } from '@/lib/markdown';
import { PageHead } from './seo';
/** Legal wording is approved by the owner. Change the text in src/content only with that approval, and update the date. */
export function Legal({
  title,
  updated,
  path,
  md,
}: {
  title: string;
  updated: string;
  path: string;
  md: string;
}) {
  const { html, heads } = markdown(md);
  return (
    <>
      <PageHead title={title} crumbs={[[title, path]]}>
        Last updated {updated}
      </PageHead>
      <div className="wrap grid gap-12 pb-28 lg:grid-cols-[16rem_minmax(0,46rem)] lg:gap-20">
        {heads.length > 2 ? (
          <nav aria-label="On this page" className="h-fit lg:sticky lg:top-28">
            <ul>
              {heads.map((h) => (
                <li key={h.id}>
                  <a
                    className="block py-1.5 text-muted no-underline hover:text-text hover:underline"
                    href={`#${h.id}`}
                  >
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : (
          <div />
        )}
        <div className="prose text-lg" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </>
  );
}
