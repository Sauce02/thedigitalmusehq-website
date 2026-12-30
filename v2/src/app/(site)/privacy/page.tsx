import { Legal } from '@/components/legal';
import { privacy as text } from '@/content/legal';
export const metadata = {
  title: 'Privacy policy',
  description: 'How The Digital Muse collects, uses and protects your personal data, and your rights.',
  alternates: { canonical: '/privacy/' },
};
export default function Privacy() {
  return <Legal title="Privacy policy" updated="15 December 2026" path="/privacy/" md={text} />;
}
