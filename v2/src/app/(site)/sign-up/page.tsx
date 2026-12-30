import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignUp } from '@/components/auth-forms';
import { AuthPage } from '@/components/auth-page';
import type { Search } from '@/components/shop-view';
import { getUser, safeNext } from '@/lib/auth';
export const metadata = { title: 'Create an account', robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Search }) {
  const s = await searchParams,
    next = safeNext(s.next);
  if (await getUser()) redirect(next);
  return (
    <AuthPage
      title="Create your account"
      foot={
        <>
          Already have one? <Link href={`/sign-in/?next=${encodeURIComponent(next)}`}>Sign in</Link>
        </>
      }
    >
      <SignUp next={next} email={String(s.email ?? '').slice(0, 200)} />
    </AuthPage>
  );
}
