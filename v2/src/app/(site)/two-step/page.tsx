import { renderSVG } from 'uqr';
import { AuthPage } from '@/components/auth-page';
import type { Search } from '@/components/shop-view';
import { TwoStep } from '@/components/two-step';
import { passedTwoStep, requireStaffAccount, safeNext } from '@/lib/auth';
import { twoStep } from '@/lib/two-step';
export const metadata = { title: 'Two-step sign-in', robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Search }) {
  const u = await requireStaffAccount(),
    s = await searchParams,
    link = typeof s.t === 'string' ? s.t : '',
    t = await twoStep(u.id, link),
    q = s.next,
    next = q ? safeNext(q) : '/admin/';
  const qr =
    t.secret &&
    renderSVG(
      `otpauth://totp/${encodeURIComponent(`The Digital Muse:${u.email}`)}?secret=${t.secret}&issuer=${encodeURIComponent('The Digital Muse')}`,
      { border: 3 },
    );
  return (
    <AuthPage
      title={
        !t.on ? 'Turn on two-step sign-in' : passedTwoStep(u) ? 'Two-step sign-in is on' : 'Enter your code'
      }
    >
      <TwoStep
        stage={t.secret ? 'setup' : !t.on ? 'link' : passedTwoStep(u) ? 'on' : 'code'}
        qr={qr}
        secret={t.secret}
        left={t.left}
        link={link}
        email={u.email}
        next={next}
      />
    </AuthPage>
  );
}
