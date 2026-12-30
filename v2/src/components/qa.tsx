import { markdown } from '@/lib/markdown';
import type { QA } from '@/content/help';
export const QAList = ({ items }: { items: QA[] }) => (
  <div>
    {items.map((f) => (
      <details key={f.q} className="group border-b">
        <summary className="flex min-h-14 list-none items-center justify-between gap-6 py-4 text-lg font-[560] [&::-webkit-details-marker]:hidden">
          {f.q}
          <span
            aria-hidden="true"
            className="text-2xl font-light transition-transform duration-300 group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="prose pb-6 text-muted" dangerouslySetInnerHTML={{ __html: markdown(f.a).html }} />
      </details>
    ))}
  </div>
);
