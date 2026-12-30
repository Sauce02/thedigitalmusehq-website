import { signOut } from '@/app/actions/account';
import { Title } from '@/components/account-bits';
import { DeleteForm, PasswordForm, ProfileForm } from '@/components/settings-forms';
import { requireUser } from '@/lib/auth';
import { asUser } from '@/lib/db';
export default async function Settings() { const u = await requireUser('/account/settings/'), [p] = await asUser(u.id, (tx) => tx`select preferred_currency from profiles where id = ${u.id}`);
  const row = 'grid gap-6 border-t py-12 lg:grid-cols-[1fr_1.6fr]';
  return <><Title>Settings</Title><section className={row}><h2 className="!text-3xl">Your details</h2><ProfileForm name={u.name} email={u.email} currency={p?.preferred_currency ?? ''} /></section><section className={row}><h2 className="!text-3xl">Password</h2><PasswordForm /></section>
    <section className={row}><div><h2 className="!text-3xl">Your data</h2></div><div className="grid gap-5"><p className="max-w-[56ch]">Download a copy of what we hold about you: your details, orders, library, learning, saved items, reviews and Muse AI conversations.</p><a href="/api/my-data/" className="btn btn-ghost justify-self-start">Download my data</a></div></section>
    <section className={row}><h2 className="!text-3xl">Delete my account</h2><DeleteForm /></section><form action={signOut} className="lg:hidden"><button className="btn btn-ghost">Sign out</button></form></>; }
