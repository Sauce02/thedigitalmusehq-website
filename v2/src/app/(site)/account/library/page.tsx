import Link from 'next/link';
import { Empty, size, Title } from '@/components/account-bits';
import { Book } from '@/components/book';
import { Icon } from '@/components/icons';
import { ReviewForm } from '@/components/review-form';
import { requireUser } from '@/lib/auth';
import { library } from '@/lib/library';
export default async function Library() {
  const u = await requireUser('/account/library/'),
    own = await library(u.id);
  if (!own.length)
    return (
      <>
        <Title>Your library</Title>
        <Empty title="Nothing here yet" href="/shop/" cta="Browse the shop">
          Free files you ask for with {u.email} appear here. For anything you bought on Selar or Nestuge, open
          the email that store sent you: the download link is in it.
        </Empty>
      </>
    );
  return (
    <>
      <Title
        intro={
          <>
            Everything you have here, always the newest version. Bought on Selar or Nestuge? The download link
            is in the email from that store. <Link href="/account/downloads/">See past downloads</Link>
          </>
        }
      >
        Your library
      </Title>
      <ul className="grid gap-14">
        {own.map((o) => (
          <li key={o.id} className="grid gap-7 border-t pt-8 sm:grid-cols-[8rem_1fr] sm:gap-10">
            <div className="w-28 sm:w-auto">
              <Book cover={o.cover} name={o.name} sizes="128px" />
            </div>
            <div>
              <h2 className="!text-3xl">
                <Link href={`/products/${o.slug}/`} className="no-underline hover:underline">
                  {o.name}
                </Link>
              </h2>
              {o.files.length ? (
                <ul className="mt-5 grid gap-2">
                  {o.files.map((f) => (
                    <li key={f.id}>
                      <a
                        href={`/api/download/?e=${o.id}&f=${f.id}`}
                        className="btn btn-ghost !justify-start max-sm:w-full text-left"
                      >
                        <Icon name="down" />
                        <span className="min-w-0 break-words">{f.filename}</span>
                      </a>
                      <p className="mt-1 text-muted">
                        Version {f.version}, {size(f.size)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                !o.courses.length && <p className="mt-4 text-muted">There are no files for this yet.</p>
              )}
              {o.courses.map((c) => (
                <p key={c.slug} className="mt-4">
                  <Link href={`/learn/${c.slug}/`} className="btn btn-ghost">
                    Open the course: {c.title}
                  </Link>
                </p>
              ))}
              {o.updates.length > 0 && (
                <div className="note mt-5">
                  <b>What changed</b>
                  {o.updates.map((x) => (
                    <p key={x.version} className="mt-1">
                      Version {x.version}: {x.notes}
                    </p>
                  ))}
                </div>
              )}
              <details className="mt-5">
                <summary className="min-h-11 py-2 font-[560] underline underline-offset-4">
                  {o.review ? 'Edit your review' : 'Write a review'}
                </summary>
                <ReviewForm product={o.productId} review={o.review} name={u.name.split(' ')[0]} />
              </details>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
