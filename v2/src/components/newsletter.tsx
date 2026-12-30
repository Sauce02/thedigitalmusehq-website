'use client';
import { subscribe } from '@/app/actions/shop';
import { ActionForm, Field, Submit } from './form';
export const Newsletter = ({ source }: { source: string }) => (
  <ActionForm action={subscribe} hideOnOk className="newsletter grid max-w-lg gap-3">
    {(s) => (
      <>
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
          <Field
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            state={s}
          />
          <Submit busy="Adding…" className="btn !min-h-12">
            Join the list
          </Submit>
        </div>
        <input type="hidden" name="source" value={source} />
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <small className="text-sm text-muted">
          By joining you agree to receive emails with new resources and offers. Every one has an unsubscribe
          link.
        </small>
      </>
    )}
  </ActionForm>
);
