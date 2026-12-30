'use client';
import Link from 'next/link';
import { useActionState, useEffect, useRef } from 'react';
import { enterCode } from '@/app/actions/two-step';
import { Submit } from './form';
type P = { stage: 'setup' | 'code' | 'on'; qr: string | null; secret: string | null; left: number; next: string };
export function TwoStep({ stage, qr, secret, left, next }: P) {
  const [s, run] = useActionState(enterCode, {}), alert = useRef<HTMLParagraphElement>(null), done = useRef<HTMLHeadingElement>(null);
  useEffect(() => { (s.codes ? done : alert).current?.focus(); }, [s]);
  if (s.codes) return <div className="grid gap-5"><h2 ref={done} tabIndex={-1} className="!text-3xl outline-none">Keep these recovery codes</h2><p>Each one signs you in once if you lose your phone. Save them in a password manager or print them. We cannot show them again.</p>
    <ul data-codes className="tnum grid grid-cols-1 gap-2 bg-sunk p-5 text-lg min-[26rem]:grid-cols-2">{s.codes.map((c) => <li key={c}>{c}</li>)}</ul><Link href="/admin/" className="btn">I have saved them</Link></div>;
  return <form action={run} className="grid gap-5" noValidate>
    <input type="hidden" name="next" value={next} />
    {s.error && <p ref={alert} role="alert" tabIndex={-1} className="note note-bad">{s.error}</p>}
    {stage === 'setup' && <><p>Staff accounts need a code from your phone as well as a password. Open an authenticator app, such as Google Authenticator or Microsoft Authenticator, and scan this square.</p>
      <div role="img" aria-label="Setup square for your authenticator app" className="w-52 bg-white p-2" dangerouslySetInnerHTML={{ __html: qr! }} />
      <p>If you are on your phone, type this key into the app instead:<br /><span data-secret className="tnum mt-1 block break-words text-lg font-medium">{secret!.match(/.{4}/g)!.join(' ')}</span></p></>}
    {stage === 'code' && <p>Open your authenticator app and type the six-digit code for The Digital Muse. A recovery code works too.</p>}
    {stage === 'on' && <><p>You have {left} recovery {left === 1 ? 'code' : 'codes'} left. To make new ones, or to move to another phone, enter a code from your app.</p><p><Link href="/admin/">Go to the admin area</Link></p></>}
    <div className="field"><label htmlFor="code">{stage === 'setup' ? 'Six-digit code' : 'Code'}</label><input id="code" name="code" className="input" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} inputMode={stage === 'setup' ? 'numeric' : 'text'} aria-invalid={s.error ? true : undefined} required /></div>
    {stage === 'on' ? <div className="flex flex-wrap gap-3"><Submit name="want" value="codes" busy="Checking…">Make new recovery codes</Submit><Submit name="want" value="move" className="btn btn-ghost" busy="Checking…" confirm="Remove this phone and set up another?">Move to another phone</Submit></div> : <Submit busy="Checking…">{stage === 'setup' ? 'Turn on' : 'Continue'}</Submit>}
    {stage === 'code' && <p className="text-muted">Lost your phone and your recovery codes? Ask another admin to reset it for you.</p>}
  </form>;
}
