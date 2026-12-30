'use client';
import { newsletterChoice } from '@/app/actions/account';
import { ActionForm, Submit } from './form';
export const NewsletterChoice = ({ token, go }: { token: string; go: 'confirm' | 'unsubscribe' }) => (
  <ActionForm action={newsletterChoice} hideOnOk className="grid max-w-lg justify-items-start gap-4">
    <input type="hidden" name="t" value={token} />
    <input type="hidden" name="go" value={go} />
    <Submit>{go === 'confirm' ? 'Yes, add me' : 'Unsubscribe me'}</Submit>
  </ActionForm>
);
