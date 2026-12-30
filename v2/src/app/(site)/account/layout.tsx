import { signOut } from '@/app/actions/account';
import { AccountNav } from '@/components/account-nav';
import { aiOpen } from '@/lib/ai/status';
import { requireUser } from '@/lib/auth';
import { settings } from '@/lib/settings';
export const metadata = { title: 'Your account', robots: { index: false } };
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser(),
    [ai, s] = await Promise.all([aiOpen(), settings()]);
  return (
    <div className="wrap grid gap-8 pt-6 pb-28 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16 lg:pt-14">
      <div className="lg:sticky lg:top-28 lg:h-fit">
        <AccountNav staff={u.role !== 'customer'} ai={ai} community={s.communityOpen} />
        <form action={signOut} className="mt-4 hidden lg:block">
          <button className="min-h-11 text-muted underline">Sign out</button>
        </form>
      </div>
      <div className="min-w-0">{children}</div>
      <form action={signOut} className="border-t pt-4 lg:hidden">
        <button className="min-h-11 underline">Sign out</button>
      </form>
    </div>
  );
}
