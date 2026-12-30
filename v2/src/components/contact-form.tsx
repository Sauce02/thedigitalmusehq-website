'use client';
import { sendSupport } from '@/app/actions/shop';
import { ActionForm, Field, Submit } from './form';
export const TOPICS = [
  { value: 'order', label: 'An order, download or refund' },
  { value: 'product', label: 'A question about a product' },
  { value: 'business', label: 'Business, licences or working together' },
  { value: 'privacy', label: 'My personal data' },
  { value: 'other', label: 'Something else' },
];
export const ContactForm = ({ name = '', email = '' }: { name?: string; email?: string }) => (
  <ActionForm action={sendSupport} hideOnOk className="grid gap-6">
    {(s) => (
      <>
        <Field label="What is it about?" name="topic" options={TOPICS} state={s} />
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Your name" name="name" autoComplete="name" defaultValue={name} state={s} required />
          <Field
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={email}
            state={s}
            required
          />
        </div>
        <Field label="Subject" name="subject" state={s} required maxLength={200} />
        <Field
          label="Message"
          hint="For an order, include the order number. It starts with DM."
          name="message"
          textarea
          rows={7}
          state={s}
          required
          maxLength={5000}
        />
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <Submit busy="Sending…" className="btn justify-self-start">
          Send message
        </Submit>
      </>
    )}
  </ActionForm>
);
