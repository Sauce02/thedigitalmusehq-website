import type { Metadata } from 'next';
import { Prose } from '@/components/prose';
import { PageHead } from '@/components/seo';
import { settings } from '@/lib/settings';
export const metadata: Metadata = {
  title: 'Find your download',
  description:
    'How to find and download what you bought from The Digital Muse, and how to get help with access or refunds.',
  alternates: { canonical: '/your-downloads/' },
};
export default async function Downloads() {
  const { supportEmail: m } = await settings();
  return (
    <>
      <PageHead
        title="Find your download"
        crumbs={[
          ['Help', '/help/'],
          ['Find your download', '/your-downloads/'],
        ]}
      >
        You do not need an account to buy or download.
      </PageHead>
      <div className="wrap pb-28">
        <Prose
          className="text-lg"
          md={`## Something you bought

1. Search your email for the receipt from our checkout partner, Selar, sent to the address you used at checkout. Check spam and promotions folders too.
2. Open the link in that email.
3. The download is a ZIP file. On a phone, save it to Files (iPhone) or Downloads (Android), then open it with a file app. On a computer, double-click to unzip it.

## Something free

Free files download straight from [their pages](/free/).

## Still can’t find it?

Email [${m}](mailto:${m}) with the address you paid with and, if you have it, your order number. We will send your link again.

## Refunds

You can ask for a refund within 14 days of purchase: see the [refund policy](/refund-policy/).`}
        />
      </div>
    </>
  );
}
