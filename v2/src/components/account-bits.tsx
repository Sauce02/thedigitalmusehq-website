import Link from 'next/link';
export const Title = ({ children, intro }: { children: React.ReactNode; intro?: React.ReactNode }) => (
  <header className="mb-10">
    <h1 className="!text-title">{children}</h1>
    {intro && <p className="mt-3 max-w-[58ch] text-lg text-muted">{intro}</p>}
  </header>
);
export const Empty = ({
  title,
  children,
  href,
  cta,
}: {
  title: string;
  children: React.ReactNode;
  href: string;
  cta: string;
}) => (
  <div className="stage-3 p-7 sm:p-12">
    <p className="display text-3xl">{title}</p>
    <p className="mt-3 max-w-[52ch] text-lg">{children}</p>
    <Link href={href} className="btn mt-7">
      {cta}
    </Link>
  </div>
);
const S: Record<string, string> = {
  pending: 'Waiting for payment',
  paid: 'Paid',
  fulfilled: 'Complete',
  failed: 'Not paid',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};
export const OrderStatus = ({ s }: { s: string }) => (
  <span className="status" data-s={s}>
    {S[s] ?? s}
  </span>
);
export const size = (b: number) =>
  b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
