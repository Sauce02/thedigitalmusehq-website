import Link from 'next/link';
import { Reset } from '@/components/auth-forms';
import { AuthPage } from '@/components/auth-page';
import type { Search } from '@/components/shop-view';
export const metadata = {
  title: 'Choose a new password',
  robots: { index: false },
  referrer: 'no-referrer' as const,
};
export default async function Page({ searchParams }: { searchParams: Search }) {
  const t = String((await searchParams).t ?? '');
  return (
    <AuthPage title="Choose a new password">
      {t ? (
        <Reset t={t} />
      ) : (
        <p>
          This link is not complete. <Link href="/forgot-password/">Ask for a new one</Link>.
        </p>
      )}
    </AuthPage>
  );
}
