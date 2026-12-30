'use client';
import { Trouble } from '@/components/trouble';
export default ({ reset }: { reset: () => void }) => (
  <main id="main">
    <Trouble reset={reset} />
  </main>
);
