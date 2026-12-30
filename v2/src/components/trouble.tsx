'use client';
import { useEffect, useState } from 'react';
/** What people see when a page fails. A lost connection is not our fault or theirs, so it gets its own words. */
export function Trouble({ reset }: { reset: () => void }) {
  const [offline, set] = useState(false);
  useEffect(() => {
    const look = () => set(!navigator.onLine);
    look();
    addEventListener('online', look);
    addEventListener('offline', look);
    return () => {
      removeEventListener('online', look);
      removeEventListener('offline', look);
    };
  }, []);
  return (
    <div className="wrap py-24 lg:py-40">
      <h1 className="max-w-[14ch]">{offline ? 'You are offline' : 'Something went wrong here'}</h1>
      <p className="lede mt-6">
        {offline
          ? 'This page needs a connection. When yours is back, try again.'
          : 'It is our fault, not yours. Nothing you paid for is lost.'}
      </p>
      <p className="mt-9 flex flex-wrap gap-3">
        <button className="btn" onClick={reset}>
          Try again
        </button>
        {!offline && (
          <a className="btn btn-ghost" href="/contact/">
            Tell us about it
          </a>
        )}
      </p>
    </div>
  );
}
