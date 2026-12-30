import Link from 'next/link';
import { Verify } from '@/components/auth-forms';
import { AuthPage } from '@/components/auth-page';
import type { Search } from '@/components/shop-view';
import { safeNext } from '@/lib/auth';
export const metadata = {
  title: 'Confirm your email address',
  robots: { index: false },
  referrer: 'no-referrer' as const,
};
export default async function Page({ searchParams }: { searchParams: Search }) {
  const s = await searchParams,
    t = String(s.t ?? '');
  return (
    <AuthPage title="Confirm your email address">
      {t ? (
        <Verify t={t} next={safeNext(s.next)} />
      ) : (
        <p>
          This link is not complete. <Link href="/sign-in/">Sign in</Link> and we will send a new one.
        </p>
      )}
    </AuthPage>
  );
}
