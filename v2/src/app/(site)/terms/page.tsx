import { Legal } from '@/components/legal';
import { terms as text } from '@/content/legal';
export const metadata = {
  title: 'Terms and conditions',
  description:
    'Terms for using this website and buying digital products from The Digital Muse, including your licence.',
  alternates: { canonical: '/terms/' },
};
export default function Terms() {
  return <Legal title="Terms and conditions" updated="14 December 2026" path="/terms/" md={text} />;
}
