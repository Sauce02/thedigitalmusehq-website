'use client';
import { useEffect, useRef, useState } from 'react';
import type { AiTool } from '@/lib/ai/tools';
type Turn = { role: 'user' | 'assistant'; text: string; html?: string };
export function ToolForm({
  tool,
  initial = [],
  session: s0 = null,
  left,
}: {
  tool: AiTool;
  initial?: Turn[];
  session?: string | null;
  left: number;
}) {
  const [turns, setTurns] = useState<Turn[]>(initial),
    [session, setSession] = useState(s0),
    [live, setLive] = useState<string | null>(null),
    [error, setError] = useState(''),
    [priv, setPriv] = useState(false),
    [rest, setRest] = useState(left),
    [said, setSaid] = useState(''),
    [draft, setDraft] = useState<Record<string, string>>({});
  const ctl = useRef<AbortController | null>(null),
    end = useRef<HTMLDivElement>(null),
    form = useRef<HTMLFormElement>(null),
    busy = live !== null;
  useEffect(() => () => ctl.current?.abort(), []);
  const first = !turns.length;
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setSaid('');
    const v = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const shown = first
      ? tool.fields
          .map((f) =>
            v[f.name]?.trim()
              ? tool.fields.length === 1
                ? v[f.name].trim()
                : `${f.label}\n${v[f.name].trim()}`
              : '',
          )
          .filter(Boolean)
          .join('\n\n')
      : v.message.trim();
    ctl.current = new AbortController();
    setDraft(v);
    setLive('');
    let text = '',
      done = false;
    try {
      const r = await fetch('/api/ai/', {
        method: 'POST',
        signal: ctl.current.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: tool.slug,
          private: priv,
          session,
          ...(first
            ? { fields: Object.fromEntries(tool.fields.map((f) => [f.name, v[f.name] ?? ''])) }
            : { message: v.message }),
          ...(priv ? { history: turns.map((t) => ({ role: t.role, content: t.text })) } : {}),
        }),
      });
      if (!r.ok || !r.body) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error ?? 'The answer did not come through. Try again.');
      }
      setTurns((t) => [...t, { role: 'user', text: shown }]);
      setRest((n) => Math.max(0, n - 1));
      const rd = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = '';
      for (;;) {
        const { value, done: over } = await rd.read();
        if (over) break;
        buf += value;
        const lines = buf.split('\n');
        buf = lines.pop()!;
        for (const l of lines) {
          const j = JSON.parse(l);
          if (j.t) {
            text += j.t;
            setLive(text);
          }
          if (j.error) throw new Error(j.error);
          if (j.done) {
            done = true;
            setTurns((t) => [...t, { role: 'assistant', text: j.text, html: j.html }]);
            if (j.session) setSession(j.session);
            setSaid('The answer is ready.');
            setDraft({});
            form.current?.reset();
          }
        }
      }
      if (!done) throw new Error('The answer stopped early. Try again.');
    } catch (x) {
      if (!done) {
        setTurns((t) => (t.length % 2 ? t.slice(0, -1) : t));
        setError(
          ctl.current?.signal.aborted
            ? 'Stopped.'
            : x instanceof TypeError
              ? 'You seem to be offline. Try again.'
              : (x as Error).message,
        );
      }
    } finally {
      setLive(null);
    }
  }
  // Follow the answer only while the reader is at its end; scrolling up to read stops it.
  useEffect(() => {
    const y = end.current?.getBoundingClientRect().top;
    if (live !== null && y !== undefined && y > innerHeight && (live === '' || y < innerHeight + 160))
      end.current!.scrollIntoView({ block: 'nearest' });
  }, [live]);
  return (
    <div className="grid gap-10">
      <p role="status" className="sr-only">
        {busy ? 'Writing the answer.' : said}
      </p>
      {(turns.length > 0 || busy) && (
        <div className="grid gap-8">
          {turns.map((t, i) =>
            t.role === 'user' ? (
              <div key={i} className="stage-0 ml-auto max-w-[46rem] whitespace-pre-wrap break-words p-5">
                {t.text}
              </div>
            ) : (
              <div key={i} className="max-w-[46rem]">
                {t.html ? (
                  <div className="prose" dangerouslySetInnerHTML={{ __html: t.html }} />
                ) : (
                  <p className="whitespace-pre-wrap">{t.text}</p>
                )}
                <Copy text={t.text} />
              </div>
            ),
          )}
          {busy && (
            <div className="max-w-[46rem] whitespace-pre-wrap text-lg">
              {live || <span className="text-muted">Thinking…</span>}
            </div>
          )}
          <div ref={end} />
        </div>
      )}
      <form ref={form} onSubmit={send} className="grid max-w-[46rem] gap-6">
        {first ? (
          tool.fields.map((f) => (
            <label key={f.name} className="field">
              <span>{f.label}</span>
              {f.hint && <small>{f.hint}</small>}
              {f.options ? (
                <select name={f.name} defaultValue={draft[f.name]} className="input" required={f.required}>
                  {!f.required && <option value="">Choose</option>}
                  {f.options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : f.long ? (
                <textarea
                  name={f.name}
                  defaultValue={draft[f.name]}
                  className="input"
                  rows={5}
                  maxLength={16000}
                  required={f.required}
                />
              ) : (
                <input
                  name={f.name}
                  defaultValue={draft[f.name]}
                  className="input"
                  maxLength={2000}
                  required={f.required}
                />
              )}
            </label>
          ))
        ) : (
          <label className="field">
            <span>{tool.follow}</span>
            <textarea name="message" className="input" rows={4} maxLength={16000} required />
          </label>
        )}
        {first && (
          <label className="check">
            <input
              type="checkbox"
              checked={priv}
              onChange={(e) => setPriv(e.target.checked)}
              disabled={busy}
            />
            <span>Private: do not save this conversation to my account</span>
          </label>
        )}
        {error && (
          <p role="alert" className="note note-bad">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          {busy ? (
            <button type="button" className="btn btn-ghost" onClick={() => ctl.current?.abort()}>
              Stop
            </button>
          ) : (
            <button className="btn" disabled={!rest}>
              {first ? tool.go : 'Send'}
            </button>
          )}
          {!first && !busy && (
            <a href={`/ai-tools/${tool.slug}/`} className="link">
              Start again
            </a>
          )}
          <span className="text-muted tnum">
            {rest} {rest === 1 ? 'message' : 'messages'} left today
          </span>
        </div>
        <p className="text-muted">
          AI can be wrong. Check anything that matters. Leave out passwords, card details and ID numbers.
        </p>
      </form>
    </div>
  );
}
function Copy({ text }: { text: string }) {
  const [s, set] = useState('Copy');
  return (
    <button
      type="button"
      className="mt-3 min-h-11 underline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set('Copied');
        } catch {
          set('Could not copy');
        }
        setTimeout(() => set('Copy'), 2000);
      }}
    >
      {s}
    </button>
  );
}
