'use client';
import { useEffect, useId, useState } from 'react';
import { useFormStatus } from 'react-dom';
import type { State } from '@/app/actions/shop';
import { lostText, useKeptForm } from './kept-form';

export const Lost = ({
  lost,
  note,
}: {
  lost?: { offline: boolean };
  note: React.Ref<HTMLParagraphElement>;
}) =>
  lost ? (
    <p ref={note} role="alert" tabIndex={-1} className="note note-bad">
      {lostText(lost)}
    </p>
  ) : null;

export function Submit({
  children,
  busy = 'Working…',
  className = 'btn',
  name,
  value,
  confirm,
}: {
  children: React.ReactNode;
  busy?: string;
  className?: string;
  name?: string;
  value?: string;
  confirm?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={className}
      aria-live="polite"
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? busy : children}
    </button>
  );
}
type Action = (s: State, f: FormData) => Promise<State>;
/** A form with its server action, error summary and success message. Children can read field errors through <Field>. */
export function ActionForm({
  action,
  children,
  className,
  hideOnOk,
  top,
  initial = {},
}: {
  action: Action;
  children: React.ReactNode | ((s: State) => React.ReactNode);
  className?: string;
  hideOnOk?: boolean;
  /** Show the error above the fields. */ top?: boolean;
  initial?: State;
}) {
  const { state: s, run, ref, note, lost } = useKeptForm<State>(action, initial);
  useEffect(() => {
    if (lost) return;
    if (s.fields && Object.keys(s.fields).length)
      ref.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
    else if (s.error) ref.current?.querySelector<HTMLElement>(':scope > [role=alert]')?.focus();
  }, [s, lost, ref]);
  const err = lost ? (
    <Lost lost={lost} note={note} />
  ) : s.error ? (
    <p role="alert" tabIndex={-1} className="note note-bad">
      {s.error}
    </p>
  ) : null;
  if (s.ok && hideOnOk)
    return (
      <p role="status" className="note note-ok">
        {s.ok}
      </p>
    );
  return (
    <form ref={ref} action={run} className={className} noValidate>
      {top && err}
      {typeof children === 'function' ? children(s) : children}
      {!top && err}
      {s.ok && !lost && (
        <p role="status" className="note note-ok">
          {s.ok}
        </p>
      )}
    </form>
  );
}
type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'children'> & {
  label: string;
  name: string;
  hint?: string;
  state?: State;
  textarea?: boolean;
  rows?: number;
  options?: { value: string; label: string }[];
};
export function Field({
  label,
  name,
  hint,
  state,
  textarea,
  options,
  className = '',
  defaultValue,
  ...rest
}: FieldProps) {
  const [seen, show] = useState(false),
    id = useId(),
    err = state?.fields?.[name],
    v = state?.values?.[name] ?? defaultValue;
  const p = {
    id,
    name,
    className: 'input',
    'aria-invalid': err ? true : undefined,
    'aria-describedby': err ? `${id}-e` : hint ? `${id}-h` : undefined,
    defaultValue: v,
    ...rest,
  } as any;
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {hint && <small id={`${id}-h`}>{hint}</small>}
      {textarea ? (
        <textarea {...p} key={String(v)} />
      ) : options ? (
        <select {...p} key={String(v)}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : rest.type === 'password' ? (
        <span className="relative block">
          <input {...p} type={seen ? 'text' : 'password'} className="input !pr-20" />
          <button
            type="button"
            onClick={() => show(!seen)}
            className="absolute inset-y-0 right-0 min-w-16 px-3 underline"
          >
            {seen ? 'Hide' : 'Show'}
            <span className="sr-only"> password</span>
          </button>
        </span>
      ) : (
        <input {...p} />
      )}
      {err && (
        <small id={`${id}-e`} className="!text-danger">
          {err}
        </small>
      )}
    </div>
  );
}
