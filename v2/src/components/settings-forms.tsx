'use client';
import { changePassword, deleteAccount, endOther, saveProfile } from '@/app/actions/account';
import { CURRENCIES, CURRENCY_NAMES } from '@/lib/money';
import { ActionForm, Field, Submit } from './form';
export const ProfileForm = ({ name, email, currency }: { name: string; email: string; currency: string }) => (
  <ActionForm action={saveProfile} className="grid max-w-lg gap-5">
    {(s) => (
      <>
        <Field label="Name" name="name" autoComplete="name" defaultValue={name} state={s} />
        <p>
          <b className="font-[560]">Email address</b>
          <br />
          {email}
          <br />
          <span className="text-muted">
            To change it, <a href="/contact/">contact us</a> so that we can move your purchases safely.
          </span>
        </p>
        <Field
          label="Currency for prices"
          name="currency"
          defaultValue={currency}
          options={[
            { value: '', label: 'Choose for me' },
            ...CURRENCIES.map((c) => ({ value: c, label: CURRENCY_NAMES[c] })),
          ]}
        />
        <Submit className="btn justify-self-start" busy="Saving…">
          Save
        </Submit>
      </>
    )}
  </ActionForm>
);
export const PasswordForm = () => (
  <ActionForm action={changePassword} className="grid max-w-lg gap-5">
    {(s) => (
      <>
        <Field
          label="Current password"
          name="current"
          type="password"
          autoComplete="current-password"
          state={s}
        />
        <Field
          label="New password"
          hint="At least 10 characters."
          name="password"
          type="password"
          autoComplete="new-password"
          state={s}
        />
        <Submit className="btn justify-self-start" busy="Saving…">
          Change password
        </Submit>
      </>
    )}
  </ActionForm>
);
export const DeleteForm = () => (
  <ActionForm action={deleteAccount} className="grid max-w-lg gap-5">
    {(s) => (
      <>
        <p>
          This removes your profile, saved items, learning progress, community posts and AI conversations for
          good. We keep order records for tax and accounting. If you come back with the same email address,
          your purchases will still be there.
        </p>
        <Field
          label="Your password"
          name="current"
          type="password"
          autoComplete="current-password"
          state={s}
        />
        <Submit
          className="btn btn-danger justify-self-start"
          busy="Deleting…"
          confirm="Delete your account for good?"
        >
          Delete my account
        </Submit>
      </>
    )}
  </ActionForm>
);

export const Devices = ({ list }: { list: { id: string; name: string; seen: string; here: boolean }[] }) => (
  <div className="grid max-w-lg gap-4">
    <ul>
      {list.map((d) => (
        <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3">
          <span>
            <b className="font-[560]">{d.name}</b>
            <br />
            <span className="text-muted">{d.here ? 'This device' : `Last used ${d.seen}`}</span>
          </span>
          {!d.here && (
            <ActionForm action={endOther}>
              <input type="hidden" name="id" value={d.id} />
              <Submit className="min-h-11 underline" busy="Signing out…">
                Sign out<span className="sr-only"> {d.name}</span>
              </Submit>
            </ActionForm>
          )}
        </li>
      ))}
    </ul>
    {list.length > 1 && (
      <ActionForm action={endOther}>
        <Submit className="btn btn-ghost" busy="Signing out…">
          Sign out everywhere else
        </Submit>
      </ActionForm>
    )}
  </div>
);
