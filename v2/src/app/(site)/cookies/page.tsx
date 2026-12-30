import { Legal } from '@/components/legal';
import { cookies as text } from '@/content/legal';
export const metadata = {
  title: 'Cookies',
  description: 'How this website uses cookies.',
  alternates: { canonical: '/cookies/' },
};
export default function Cookies() {
  return <Legal title="Cookies" updated="15 December 2026" path="/cookies/" md={text} />;
}
