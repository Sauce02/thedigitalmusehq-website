'use client';
import Link from 'next/link';
import { addToCart, getFree, setCurrency, toggleSave } from '@/app/actions/shop';
import { Newsletter } from './newsletter';
import { ActionForm, Field, Submit } from './form';
import { Icon } from './icons';
import { storeLinks, type Links } from '@/lib/stores';
import { CURRENCY_NAMES, type Currency } from '@/lib/money';
export type BuyMode =
  'cart' | 'external' | 'closed' | 'soon' | 'owned' | 'free' | 'file' | 'switch' | 'abroad';
export function Buy({
  mode,
  variant,
  inCart,
  external,
  name,
  payIn,
  cart,
  me,
  guide,
  file,
  source,
  ask,
}: {
  me?: string;
  /** The price shown is not in naira. */ guide?: boolean;
  /** The free file's own address, on the plain-file site. */ file?: string;
  /** Where an email sign-up is counted. Left out when there is no email list. */ source?: string;
  /** Who to write to when there is no email list. */ ask?: string;
  mode: BuyMode;
  variant: string | null;
  inCart: boolean;
  external: Links;
  name: string;
  cart: boolean;
  payIn?: Currency | null;
}) {
  if (mode === 'owned')
    return (
      <div className="grid gap-2">
        <p>You own this.</p>
        <Link href="/account/library/" className="btn">
          Open in your library
        </Link>
      </div>
    );
  if (mode === 'file')
    return (
      <div className="grid justify-items-start gap-3">
        <a className="btn" href={file} download>
          Download it free
        </a>
        <p className="text-muted">No payment, no account and no email address.</p>
      </div>
    );
  if (mode === 'soon' || mode === 'closed')
    return source ? (
      <div className="note grid gap-3">
        <p>Not on sale yet. Leave your email address to hear when it opens.</p>
        <Newsletter source={source} />
      </div>
    ) : (
      <div className="note grid justify-items-start gap-3">
        <p>Not on sale yet. Write to us and we will tell you when it is.</p>
        <a
          href={`mailto:${ask}?subject=${encodeURIComponent(`Tell me when the ${name} is on sale`)}`}
          className="btn btn-ghost btn-sm"
        >
          Ask to be told
        </a>
        <p className="break-words text-muted">{ask}</p>
      </div>
    );
  if (mode === 'abroad')
    return (
      <p className="note">
        This one is not on sale in your country yet. Save it, or join the email list below to hear when it is.
      </p>
    );
  if (mode === 'switch')
    return (
      <ActionForm action={setCurrency} className="grid gap-2">
        <input type="hidden" name="currency" value={payIn!} />
        <Submit busy="One moment…">Pay in {CURRENCY_NAMES[payIn!]}</Submit>
        <p className="text-muted">
          You can pay on this website in {payIn}. This changes the prices you see to {payIn} as well.
        </p>
      </ActionForm>
    );
  if (mode === 'external')
    return (
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-3">
          {storeLinks(external).map((l, i) => (
            <a key={l.store} href={l.url} className={`btn ${i ? 'btn-ghost' : ''}`} rel="noopener">
              Buy on {l.store}
            </a>
          ))}
        </div>
        <p className="text-muted">
          You pay on{' '}
          {storeLinks(external)
            .map((l) => l.store)
            .join(' or ')}
          , and the download link comes by email from there.
          {/* The stores convert to other currencies themselves, so their total can differ from ours. */}
          {guide && (
            <span data-c="USD">
              {' '}
              The price here is a guide:{' '}
              {storeLinks(external)
                .map((l) => l.store)
                .join(' or ')}{' '}
              shows the exact amount in your currency before you pay.
            </span>
          )}
        </p>
      </div>
    );
  if (mode === 'free')
    return (
      <ActionForm action={getFree} className="grid max-w-lg gap-3">
        {(s) => (
          <>
            <input type="hidden" name="variant" value={variant ?? ''} />
            {me ? (
              <p>We send it to {me} and keep it in your library.</p>
            ) : (
              <Field
                label="Where should we send it?"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                state={s}
                required
              />
            )}
            <div>
              <Submit busy="Preparing your file…">Get it free</Submit>
            </div>
            <p className="text-sm text-muted">
              Your address is used to send this file, not for newsletters. By asking for it you accept the{' '}
              <Link href="/terms/">terms</Link>.
            </p>
          </>
        )}
      </ActionForm>
    );
  if (inCart)
    return (
      <div className="flex flex-wrap items-center gap-4">
        <Link href="/checkout/" className="btn">
          Go to checkout
        </Link>
        <Link href="/cart/" className="link">
          It is in your cart
        </Link>
      </div>
    );
  return (
    <ActionForm action={addToCart} className="grid gap-3">
      <input type="hidden" name="variant" value={variant ?? ''} />
      <div className="flex flex-wrap gap-3">
        <Submit name="go" value="checkout" busy="One moment…">
          Buy now
        </Submit>
        {cart && (
          <Submit className="btn btn-ghost" busy="Adding…">
            Add to cart<span className="sr-only">: {name}</span>
          </Submit>
        )}
      </div>
    </ActionForm>
  );
}
export function Save({
  kind,
  id,
  saved,
  back,
}: {
  kind: 'product' | 'article' | 'course';
  id: string;
  saved: boolean;
  back: string;
}) {
  return (
    <ActionForm action={toggleSave} className="[&>.note-ok]:hidden">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="back" value={back} />
      <Submit busy="Saving…" className="inline-flex min-h-11 items-center gap-2 font-medium">
        <Icon name="save" fill={saved} />
        {saved ? 'Saved' : 'Save for later'}
      </Submit>
    </ActionForm>
  );
}
