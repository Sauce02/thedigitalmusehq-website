'use client';
import { useActionState, useEffect, useRef, useState } from 'react';

type El = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Kept = { value: string; checked?: boolean; files?: FileList | null };
const els = (f: HTMLFormElement) =>
  [...f.elements].filter((e): e is El => 'name' in e && 'value' in e && !(e instanceof HTMLButtonElement));
const keep = (f: HTMLFormElement): Kept[] =>
  els(f).map((e) =>
    e instanceof HTMLInputElement
      ? { value: e.value, checked: e.checked, files: e.type === 'file' ? e.files : null }
      : { value: e.value },
  );
const putBack = (f: HTMLFormElement, kept: Kept[]) =>
  els(f).forEach((e, i) => {
    const k = kept[i];
    if (!k) return;
    if (e instanceof HTMLInputElement && e.type === 'file') {
      if (k.files?.length) e.files = k.files;
    } else if (e instanceof HTMLInputElement && (e.type === 'checkbox' || e.type === 'radio'))
      e.checked = !!k.checked;
    else if (e.type !== 'hidden') e.value = k.value;
  });
/** Redirects and "not found" travel as errors, and Next.js has to see them. */
const isNext = (e: unknown) => String((e as { digest?: string })?.digest ?? '').startsWith('NEXT_');

/**
 * `useActionState` that survives a lost connection. When the request fails, everything typed stays in the form
 * and `lost` says what happened. Before the page's script has loaded, the plain server action is used, so forms work without it.
 */
export function useKeptForm<S extends object>(
  action: (s: Awaited<S>, f: FormData) => Promise<S>,
  initial: Awaited<S>,
) {
  const ref = useRef<HTMLFormElement>(null),
    note = useRef<HTMLParagraphElement>(null),
    kept = useRef<Kept[]>([]),
    [live, setLive] = useState(false);
  type Lost = { lost?: { offline: boolean } };
  const guarded = async (s: Awaited<S>, f: FormData): Promise<S> => {
    try {
      return await action(s, f);
    } catch (e) {
      if (isNext(e)) throw e;
      if (ref.current) kept.current = keep(ref.current);
      return { ...s, lost: { offline: !navigator.onLine || e instanceof TypeError } } as S;
    }
  };
  const [state, run] = useActionState(live ? guarded : action, initial);
  const lost = (state as Lost).lost;
  useEffect(() => setLive(true), []);
  useEffect(() => {
    if (!lost) return;
    if (ref.current) putBack(ref.current, kept.current);
    note.current?.focus();
  }, [lost]);
  return { state, run, ref, note, lost };
}
export const lostText = (l: { offline: boolean }) =>
  l.offline
    ? 'You seem to be offline, so this was not sent. Everything you typed is still here. Check your connection and try again.'
    : 'Something went wrong on our side and this may not have been sent. Everything you typed is still here. Try again, and if it keeps happening, copy your text and reload the page.';
