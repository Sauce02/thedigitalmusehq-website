import { Title } from '@/components/account-bits';
import { DeleteForm, Devices, PasswordForm, ProfileForm } from '@/components/settings-forms';
import { requireUser } from '@/lib/auth';
import { asSystem, asUser } from '@/lib/db';
export default async function Settings() {
  const u = await requireUser('/account/settings/'),
    [p] = await asUser(u.id, (tx) => tx`select preferred_currency from profiles where id = ${u.id}`);
  const all = await asSystem(
    (tx) =>
      tx`select id, user_agent, last_seen_at from sessions where user_id = ${u.id} and expires_at > now() order by last_seen_at desc limit 50`,
  );
  const named = (a: string) => {
    const b = /Edg\//.test(a)
        ? 'Edge'
        : /OPR\/|Opera/.test(a)
          ? 'Opera'
          : /SamsungBrowser/.test(a)
            ? 'Samsung Internet'
            : /Firefox|FxiOS/.test(a)
              ? 'Firefox'
              : /Chrome|CriOS/.test(a)
                ? 'Chrome'
                : /Safari/.test(a)
                  ? 'Safari'
                  : 'A browser',
      o = /Android/.test(a)
        ? 'Android'
        : /iPhone|iPad/.test(a)
          ? 'iPhone or iPad'
          : /Windows/.test(a)
            ? 'Windows'
            : /Mac OS/.test(a)
              ? 'Mac'
              : /Linux/.test(a)
                ? 'Linux'
                : '';
    return o ? `${b} on ${o}` : b;
  };
  const row = 'grid gap-6 border-t py-12 lg:grid-cols-[1fr_1.6fr]';
  return (
    <>
      <Title>Settings</Title>
      <section className={row}>
        <h2 className="!text-3xl">Your details</h2>
        <ProfileForm name={u.name} email={u.email} currency={p?.preferred_currency ?? ''} />
      </section>
      <section className={row}>
        <h2 className="!text-3xl">Password</h2>
        <PasswordForm />
      </section>
      <section className={row}>
        <h2 className="!text-3xl">Where you are signed in</h2>
        <Devices
          list={all.map((s) => ({
            id: s.id,
            name: named(s.user_agent ?? ''),
            seen:
              s.last_seen_at.toLocaleString('en-GB', {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: 'Africa/Lagos',
              }) + ', Lagos time',
            here: s.id === u.sessionId,
          }))}
        />
      </section>
      <section className={row}>
        <div>
          <h2 className="!text-3xl">Your data</h2>
        </div>
        <div className="grid gap-5">
          <p className="max-w-[56ch]">
            Download a copy of what we hold about you: your details, orders, library, learning, saved items,
            reviews and AI conversations.
          </p>
          <a href="/api/my-data/" className="btn btn-ghost justify-self-start">
            Download my data
          </a>
        </div>
      </section>
      <section className={row}>
        <h2 className="!text-3xl">Delete my account</h2>
        <DeleteForm />
      </section>
    </>
  );
}
