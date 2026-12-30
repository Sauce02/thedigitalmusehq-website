'use client';
import Link from 'next/link';
import { forgotPassword, resetPassword, signIn, signUp, verifyEmail } from '@/app/actions/account';
import { ActionForm, Field, Submit } from './form';
const Trap = () => (
  <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
);
export const SignIn = ({ next }: { next: string }) => (
  <ActionForm top action={signIn} className="grid gap-5">
    {(s) => (
      <>
        <input type="hidden" name="next" value={next} />
        <Field label="Email address" name="email" type="email" autoComplete="email" state={s} required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          state={s}
          required
        />
        <Submit busy="Signing in…">Sign in</Submit>
        <p>
          <Link href="/forgot-password/">I forgot my password</Link>
        </p>
      </>
    )}
  </ActionForm>
);
export const SignUp = ({ next, email }: { next: string; email: string }) => (
  <ActionForm top action={signUp} hideOnOk className="grid gap-5">
    {(s) => (
      <>
        <input type="hidden" name="next" value={next} />
        <Trap />
        <Field label="Name" name="name" autoComplete="name" state={s} required />
        <Field
          label="Email address"
          hint="Use the address you order with, and those orders join your library."
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={email}
          state={s}
          required
        />
        <Field
          label="Password"
          hint="At least 10 characters."
          name="password"
          type="password"
          autoComplete="new-password"
          state={s}
          required
        />
        <Submit busy="Creating…">Create account</Submit>
        <p className="text-muted">
          By creating an account you agree to the <Link href="/terms/">terms</Link> and{' '}
          <Link href="/privacy/">privacy policy</Link>.
        </p>
      </>
    )}
  </ActionForm>
);
export const Forgot = () => (
  <ActionForm top action={forgotPassword} hideOnOk className="grid gap-5">
    {(s) => (
      <>
        <Field label="Email address" name="email" type="email" autoComplete="email" state={s} required />
        <Submit busy="Sending…">Send me a link</Submit>
      </>
    )}
  </ActionForm>
);
export const Reset = ({ t }: { t: string }) => (
  <ActionForm top action={resetPassword} className="grid gap-5">
    {(s) => (
      <>
        <input type="hidden" name="t" value={t} />
        <Field
          label="New password"
          hint="At least 10 characters."
          name="password"
          type="password"
          autoComplete="new-password"
          state={s}
          required
        />
        <Submit busy="Saving…">Save and sign in</Submit>
      </>
    )}
  </ActionForm>
);
export const Verify = ({ t, next }: { t: string; next: string }) => (
  <ActionForm top action={verifyEmail} className="grid gap-5">
    {(s) => (
      <>
        <input type="hidden" name="t" value={t} />
        <input type="hidden" name="next" value={next} />
        <Field
          label="Your password"
          hint="The one you chose when you signed up."
          name="password"
          type="password"
          autoComplete="current-password"
          state={s}
          required
        />
        <Submit busy="Confirming…">Confirm and sign in</Submit>
      </>
    )}
  </ActionForm>
);
