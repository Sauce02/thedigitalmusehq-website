import { Forgot } from '@/components/auth-forms';
import { AuthPage } from '@/components/auth-page';
export const metadata = { title: 'Reset your password', robots: { index: false } };
export default function Page() {
  return (
    <AuthPage title="Reset your password">
      <Forgot />
    </AuthPage>
  );
}
