'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
/** Counts pages, not people: no cookie, no identifier. */
export function Pageview() {
  const path = usePathname();
  useEffect(() => {
    if (
      !(navigator as { doNotTrack?: string }).doNotTrack ||
      (navigator as { doNotTrack?: string }).doNotTrack !== '1'
    )
      fetch('/api/view/', { method: 'POST', body: JSON.stringify({ path }), keepalive: true }).catch(
        () => {},
      );
  }, [path]);
  return null;
}
