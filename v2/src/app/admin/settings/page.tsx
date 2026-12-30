import { saveSettings } from '@/app/actions/admin';
import { Form } from '@/components/admin/form';
import { Head } from '@/components/admin/ui';
import { requireStaff } from '@/lib/auth';
import { fromPairs } from '@/lib/blocks';
import { CURRENCIES, CURRENCY_NAMES } from '@/lib/money';
import { settings } from '@/lib/settings';
export const metadata = { title: 'Settings' };
export default async function Settings() {
  await requireStaff();
  const s = await settings();
  return (
    <>
      <Head title="Settings" />
      <Form
        action={saveSettings}
        fields={[
          {
            group: 'Announcement bar',
            name: 'aText',
            label: 'Words',
            hint: 'Leave blank to hide the bar.',
            value: s.announcement.text,
          },
          { name: 'aHref', label: 'Link', value: s.announcement.href },
          {
            group: 'Contact',
            name: 'supportEmail',
            label: 'Support email',
            type: 'email',
            value: s.supportEmail,
          },
          {
            name: 'social',
            label: 'Social links',
            hint: 'A name, then its https:// address on the next line. Blank line between them.',
            type: 'long',
            value: fromPairs(s.social.map((x) => [x.label, x.url])),
          },
          { name: 'newsletter', label: 'Show the newsletter form', type: 'check', value: s.newsletter },
          {
            name: 'communityOpen',
            label: 'Open the community',
            hint: 'New members can post straight away.',
            type: 'check',
            value: s.communityOpen,
          },
          {
            group: 'Taking payment on this website',
            name: 'countries',
            label: 'Countries',
            hint: 'Leave blank to sell only through Selar and Nestuge, as decided on 30 December 2026. Adding a two-letter code, such as NG, opens the website’s own checkout there. Ask an accountant about sales tax first.',
            value: s.selling.countries.join(', '),
          },
          ...CURRENCIES.map((c) => ({
            name: `sell${c}`,
            label: `Take payment in ${CURRENCY_NAMES[c]}`,
            type: 'check' as const,
            value: s.selling.currencies.includes(c),
          })),
          { group: 'About you', name: 'fName', label: 'Name', value: s.founder.name },
          { name: 'fRole', label: 'Role', value: s.founder.role },
          { name: 'fIntro', label: 'Introduction', type: 'long', value: s.founder.intro },
          { name: 'fShow', label: 'Show this on the About page', type: 'check', value: s.founder.show },
        ]}
        submit="Save settings"
      />
    </>
  );
}
