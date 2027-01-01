import { Legal } from '@/components/legal';
import { privacy as text, privacyMeasured } from '@/content/legal';
import { measuring } from '@/lib/settings';
export const metadata = {
  title: 'Privacy policy',
  description: 'How The Digital Muse collects, uses and protects your personal data, and your rights.',
  alternates: { canonical: '/privacy/' },
};
export default async function Privacy() {
  return (
    <Legal
      title="Privacy policy"
      updated="15 December 2026"
      path="/privacy/"
      md={(await measuring()) ? privacyMeasured : text}
    />
  );
}
