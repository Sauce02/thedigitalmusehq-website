'use client';
import { Fragment } from 'react';
import type { State } from '@/app/actions/shop';
import { ActionForm, Field, Submit } from '../form';
export type F = {
  name: string;
  label?: string;
  hint?: string;
  type?: 'text' | 'long' | 'select' | 'check' | 'file' | 'hidden' | 'number' | 'date' | 'email' | 'url';
  value?: string | number | boolean | null;
  options?: [string, string][];
  rows?: number;
  wide?: boolean;
  accept?: string;
  multiple?: boolean;
  group?: string;
};
/** Every admin form: a list of fields and a server action. */
export function Form({
  action,
  fields,
  submit = 'Save',
  confirm,
  danger,
  ghost,
  inline,
}: {
  action: (s: State, f: FormData) => Promise<State>;
  fields: F[];
  submit?: string;
  confirm?: string;
  danger?: boolean;
  ghost?: boolean;
  inline?: boolean;
}) {
  return (
    <ActionForm
      action={action}
      className={
        inline ? 'flex flex-wrap items-end gap-3' : 'grid gap-5 sm:grid-cols-2 [&>.note]:col-span-full'
      }
    >
      {(s) => (
        <>
          {fields.map((f, i) => {
            const v = f.value === null || f.value === undefined ? '' : String(f.value),
              k = `${f.name}${i}`;
            if (f.type === 'hidden') return <input key={k} type="hidden" name={f.name} value={v} />;
            if (f.type === 'check')
              return (
                <label key={k} className="check min-h-11 items-center self-end pb-1">
                  <input
                    type="checkbox"
                    name={f.name}
                    value={f.options?.[0][0] ?? 'on'}
                    defaultChecked={f.value === true}
                    className="!mt-0"
                  />
                  <span>
                    {f.label}
                    {f.hint && <small className="block text-muted">{f.hint}</small>}
                  </span>
                </label>
              );
            return (
              <Fragment key={k}>
                {f.group && <h2 className="col-span-full mt-6 !text-3xl">{f.group}</h2>}
                <div className={f.wide || f.type === 'long' ? 'col-span-full min-w-0' : 'min-w-0'}>
                  <Field
                    label={f.label ?? f.name}
                    name={f.name}
                    hint={f.hint}
                    state={s}
                    defaultValue={f.type === 'file' ? undefined : v}
                    textarea={f.type === 'long'}
                    rows={f.rows ?? 4}
                    options={
                      f.type === 'select' ? f.options!.map(([value, label]) => ({ value, label })) : undefined
                    }
                    {...(f.type === 'file'
                      ? { type: 'file', accept: f.accept, multiple: f.multiple }
                      : f.type === 'number'
                        ? { type: 'text', inputMode: 'decimal' }
                        : f.type === 'date'
                          ? { type: 'datetime-local' }
                          : f.type === 'email'
                            ? { type: 'email' }
                            : {})}
                  />
                </div>
              </Fragment>
            );
          })}
          <div className={inline ? '' : 'col-span-full'}>
            <Submit
              busy="Saving…"
              confirm={confirm}
              className={`btn btn-sm ${danger ? 'btn-danger' : ghost ? 'btn-ghost' : ''}`}
            >
              {submit}
            </Submit>
          </div>
        </>
      )}
    </ActionForm>
  );
}
