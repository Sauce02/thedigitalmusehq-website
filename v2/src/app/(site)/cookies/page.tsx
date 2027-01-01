import { Legal } from '@/components/legal';
import { cookies as text, cookiesMeasured } from '@/content/legal';
import { measuring } from '@/lib/settings';
export const metadata = {
  title: 'Cookies',
  description:
    'Which cookies The Digital Muse website uses, how we count visits without tracking you, and what our checkout provider may set.',
  alternates: { canonical: '/cookies/' },
};
export default async function Cookies() {
  return (
    <Legal
      title="Cookies"
      updated="15 December 2026"
      path="/cookies/"
      md={(await measuring()) ? cookiesMeasured : text}
    />
  );
}
