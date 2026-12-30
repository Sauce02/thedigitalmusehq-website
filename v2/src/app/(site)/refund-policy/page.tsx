import { Legal } from '@/components/legal';
import { refundPolicy as text } from '@/content/legal';
export const metadata = {
  title: 'Refund policy',
  description: 'Ask for a full refund within 14 days of purchase.',
  alternates: { canonical: '/refund-policy/' },
};
export default function RefundPolicy() {
  return <Legal title="Refund policy" updated="17 December 2026" path="/refund-policy/" md={text} />;
}
