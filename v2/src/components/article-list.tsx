import Link from 'next/link';
import type { Article } from '@/lib/journal';
import { date } from '@/lib/journal';
export const ArticleList = ({ items }: { items: Article[] }) => (
  <ul>
    {items.map((a) => (
      <li
        key={a.id}
        className="group relative grid gap-3 border-t py-9 lg:grid-cols-[1fr_1.4fr_12rem] lg:gap-12"
      >
        <h2 className="!text-lead">
          <Link
            href={`/journal/${a.slug}/`}
            className="no-underline after:absolute after:inset-0 group-hover:italic"
          >
            {a.title}
          </Link>
        </h2>
        <p className="max-w-[56ch] text-lg text-muted">{a.description}</p>
        <p className="text-muted lg:text-right">
          {a.topic}
          <br />
          {a.minutes} minute read
          <br />
          <time dateTime={a.publishedAt.toISOString()}>{date(a.publishedAt)}</time>
        </p>
      </li>
    ))}
  </ul>
);
