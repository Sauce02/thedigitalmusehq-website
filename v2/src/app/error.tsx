'use client';
export default ({ reset }: { reset: () => void }) => (
  <main id="main" className="wrap py-24 lg:py-40">
    <h1 className="max-w-[14ch]">Something went wrong here</h1>
    <p className="lede mt-6">It is our fault, not yours. Nothing you paid for is lost.</p>
    <p className="mt-9 flex flex-wrap gap-3">
      <button className="btn" onClick={reset}>
        Try again
      </button>
      <a className="btn btn-ghost" href="/contact/">
        Tell us about it
      </a>
    </p>
  </main>
);
