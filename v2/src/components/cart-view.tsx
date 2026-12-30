'use client';
import { applyCoupon, startCheckout } from '@/app/actions/shop';
import { ActionForm, Field, Submit } from './form';
export function CouponForm({ code }: { code: string | null }) {
  if (code)
    return (
      <ActionForm action={applyCoupon} className="flex flex-wrap items-center justify-between gap-3">
        <span>
          Code <b>{code}</b>
        </span>
        <button name="remove" value="1" className="link">
          Remove code
        </button>
      </ActionForm>
    );
  return (
    <ActionForm action={applyCoupon} className="grid gap-3">
      {(s) => (
        <div className="grid grid-cols-[1fr_auto] items-end gap-3">
          <Field label="Discount code" name="code" state={s} autoComplete="off" />
          <Submit className="btn btn-ghost !min-h-12" busy="Checking…">
            Apply
          </Submit>
        </div>
      )}
    </ActionForm>
  );
}
export function CheckoutForm({
  email,
  name,
  providers,
  total,
}: {
  email: string;
  name: string;
  providers: { id: string; label: string; methods: string }[];
  total: string | null;
}) {
  return (
    <ActionForm action={startCheckout} className="grid gap-6">
      {(s) => (
        <>
          <Field
            label="Email address"
            hint="Your files are sent here, so check the spelling."
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            defaultValue={email}
            state={s}
            required
          />
          <Field label="Full name" name="name" autoComplete="name" defaultValue={name} state={s} required />
          {providers.length > 0 && (
            <fieldset className="grid gap-3">
              <legend className="mb-3">Pay with</legend>
              {providers.map((p, i) => (
                <label
                  key={p.id}
                  className="flex min-h-16 cursor-pointer items-center gap-4 border border-edge bg-surface px-4 has-checked:border-text has-checked:shadow-[inset_0_0_0_1px_var(--text)]"
                >
                  <input
                    type="radio"
                    name="provider"
                    value={p.id}
                    defaultChecked={!i}
                    className="h-5 w-5 accent-[var(--accent)]"
                  />
                  <span>
                    <b className="font-[560]">{p.label}</b>
                    <br />
                    <span className="text-muted">{p.methods}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}
          <div>
            <label className="check">
              <input
                type="checkbox"
                name="terms"
                aria-invalid={s.fields?.terms ? true : undefined}
                aria-describedby={s.fields?.terms ? 'terms-e' : undefined}
              />
              <span>
                I agree to the{' '}
                <a href="/terms/" target="_blank">
                  terms
                </a>{' '}
                and{' '}
                <a href="/refund-policy/" target="_blank">
                  refund policy
                </a>
                , and I want my files delivered straight away.
              </span>
            </label>
            {s.fields?.terms && (
              <small id="terms-e" className="mt-1 block text-danger">
                {s.fields.terms}
              </small>
            )}
          </div>
          <Submit busy={total ? 'Opening secure payment…' : 'Preparing your files…'} className="btn w-full">
            {total ? `Pay ${total}` : 'Get my files'}
          </Submit>
          {total && (
            <p className="text-muted">
              You enter your card or bank details on the payment provider’s own page. We never see them.
            </p>
          )}
        </>
      )}
    </ActionForm>
  );
}
export const RefreshLater = ({ after = 6 }: { after?: number }) => (
  <>
    <meta httpEquiv="refresh" content={String(after)} />
  </>
);
