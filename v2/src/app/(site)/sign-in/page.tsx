import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignIn } from '@/components/auth-forms';
import { AuthPage } from '@/components/auth-page';
import type { Search } from '@/components/shop-view';
import { getUser, safeNext } from '@/lib/auth';
export const metadata = { title: 'Sign in', robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Search }) {
  const next = safeNext((await searchParams).next);
  if (await getUser()) redirect(next);
  return (
    <AuthPage
      title="Welcome back"
      foot={
        <>
          New here? <Link href={`/sign-up/?next=${encodeURIComponent(next)}`}>Create an account</Link>
        </>
      }
    >
      <SignIn next={next} />
    </AuthPage>
  );
}
