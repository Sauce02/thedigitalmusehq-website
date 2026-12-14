// Site-wide settings. Edit these values; every page reads from here.
// Leave a value empty ('') and the site hides whatever depends on it.
export const site = {
  name: 'The Digital Muse',
  url: 'https://thedigitalmusehq.com',
  tagline: 'Ideas into opportunities. Knowledge into action.',
  description:
    'Practical digital guides, templates and tools for building skills, advancing your career, working smarter with AI and creating income in the digital economy.',
  email: {
    support: 'support@thedigitalmusehq.com',
    // PLACEHOLDER: add a business enquiries address when it exists, e.g. hello@thedigitalmusehq.com
    business: '',
  },
  legalName: 'Damilola Ibrahim, trading as The Digital Muse',
  copyrightYear: 2027,
  // PLACEHOLDER: add your profile links. Empty ones are not shown.
  social: [
    { label: 'Instagram', url: '' },
    { label: 'X', url: '' },
    { label: 'LinkedIn', url: '' },
    { label: 'Facebook', url: '' },
    { label: 'TikTok', url: '' },
  ],
  // MailerLite embedded-form action URL (from MailerLite > Forms > Embedded > HTML).
  // Empty = the form validates but tells visitors sign-up is not open yet.
  newsletterAction: '',
  // Contact form: true once the Cloudflare Pages Function in functions/api/contact.ts has its
  // secrets set (RESEND_API_KEY, CONTACT_TO, TURNSTILE_SECRET). False = the form tells people to email instead.
  contactFormLive: false,
  // Cloudflare Turnstile site key (public). Empty = no widget.
  turnstileSiteKey: '',
  // Cloudflare Web Analytics token. Empty = no analytics script.
  cfAnalyticsToken: '',
  ogImage: '/images/og-default.jpg',
};

export const nav = [
  { label: 'Home', href: '/' },
  { label: 'Shop', href: '/shop/' },
  { label: 'Career & Remote Work', href: '/shop/career-remote-work/' },
  { label: 'AI & Productivity', href: '/shop/ai-productivity/' },
  { label: 'Resources', href: '/resources/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
];

// Resources hub categories. An article's `category` must match one of these names.
export const resourceCategories = [
  'Career advice', 'Remote work', 'AI tools', 'Productivity', 'Digital entrepreneurship',
  'Freelancing', 'Professional development', 'Digital business insights',
];
export const slugify = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
