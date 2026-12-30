'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireStaffAccount, endSession, issueToken, safeNext, startSession } from '@/lib/auth';
import { asSystem } from '@/lib/db';
import { env } from '@/lib/env';
import { send } from '@/lib/email';
import { allow, audit } from '@/lib/request';
import { issueRecoveryCodes, useCode } from '@/lib/two-step';
export type TwoStepState = { error?: string; codes?: string[]; sent?: boolean };
/** The first setup starts from a link in the staff member's own inbox. */
export async function sendSetupLink(_: TwoStepState): Promise<TwoStepState> {
  const u = await requireStaffAccount();
  if (!(await allow('two-step-link', u.id, 4, 3600)))
    return {
      error:
        'We have sent several links in the last hour. Use the newest one, or wait an hour and try again.',
    };
  const t = await asSystem(async (tx) =>
    (await tx`select 1 from two_step where user_id = ${u.id} and confirmed_at is not null`).length
      ? null
      : issueToken(tx, u.id, 'two_step', 1),
  );
  if (!t) redirect('/two-step/');
  await audit(u, 'two_step.link_sent', 'profile', u.id);
  await send('two_step_link', u.email, { name: u.name, url: `${env.siteUrl}/two-step/?t=${t}` });
  return { sent: true };
}
export async function enterCode(_: TwoStepState, f: FormData): Promise<TwoStepState> {
  const u = await requireStaffAccount(),
    typed = String(f.get('code') ?? '').slice(0, 40),
    want = String(f.get('want') ?? '');
  if (!(await allow('two-step', u.id, 8, 900)))
    return { error: 'Too many attempts. Wait 15 minutes, then try again.' };
  const r = await asSystem(async (tx) => {
    const used = await useCode(tx, u.id, typed, String(f.get('t') ?? '').slice(0, 200));
    if (!used) return null;
    if (want === 'move') await tx`delete from two_step where user_id = ${u.id}`;
    return {
      ...used,
      codes: used.first || want === 'codes' ? await issueRecoveryCodes(tx, u.id) : undefined,
    };
  });
  if (!r) {
    await audit(u, 'two_step.failed', 'profile', u.id);
    return {
      error:
        'That code did not work. Wait for a new one in your app, and check that your phone sets its clock by itself.',
    };
  }
  await audit(
    u,
    want === 'move'
      ? 'two_step.removed'
      : r.first
        ? 'two_step.on'
        : r.recovery
          ? 'two_step.recovery_used'
          : 'two_step.passed',
    'profile',
    u.id,
  );
  await endSession();
  await startSession(u.id, want !== 'move'); // a new session each time, so an older copy gains nothing
  if (r.first) await send('two_step_on', u.email, { name: u.name });
  if (r.recovery || want === 'move')
    await send('two_step_change', u.email, {
      name: u.name,
      what:
        want === 'move'
          ? 'Two-step sign-in was removed so that it could be moved to another phone.'
          : 'A recovery code was used to sign in. Each one works once.',
    });
  revalidatePath('/', 'layout');
  if (r.codes) return { codes: r.codes };
  redirect(want === 'move' ? '/two-step/' : safeNext(f.get('next')));
}
