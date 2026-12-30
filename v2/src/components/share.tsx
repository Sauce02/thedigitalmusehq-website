'use client';
import { useState } from 'react';
import { Icon } from './icons';
const cls = 'inline-flex min-h-11 items-center gap-2 font-medium no-underline hover:underline';
/** Send a page to someone: WhatsApp, or copy the link. Loads nothing from other companies. */
export function Share({ title, url, what = 'page' }: { title: string; url: string; what?: string }) {
  const [said, say] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      say('Link copied');
    } catch {
      say(`Copy this link: ${url}`);
    }
    setTimeout(() => say(''), 6000);
  };
  return (
    <div className="flex flex-wrap items-center gap-x-6" role="group" aria-label={`Share this ${what}`}>
      <a
        className={cls}
        href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`}
        target="_blank"
        rel="noopener"
      >
        <Icon name="send" />
        Send on WhatsApp<span className="sr-only"> (opens in a new tab)</span>
      </a>
      <button type="button" className={cls} onClick={copy}>
        <Icon name="link" />
        Copy link
      </button>
      <span role="status" className="text-muted [overflow-wrap:anywhere]">
        {said}
      </span>
    </div>
  );
}
