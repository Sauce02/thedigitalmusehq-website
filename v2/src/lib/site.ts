/** The AI section's names. Change them here and every page, email and admin screen follows. The address stays neutral (/ai-tools/), so links survive a new name. */
export const AI = { name: 'The Thinking Room', nav: 'Thinking Room', chat: 'Thinking Partner' };
export const SITE = {
  name: 'The Digital Muse',
  tagline: 'Think better. Work smarter. Build more.',
  description:
    'A growing library of practical guides, tools and ideas for work and life. Find something useful, learn how it works and put it into action.',
};
export type NavItem = { href: string; label: string };
export const NAV: NavItem[] = [
  { href: '/shop/', label: 'Shop' },
  { href: '/ai-tools/', label: AI.nav },
  { href: '/learn/', label: 'Learn' },
  { href: '/journal/', label: 'Journal' },
  { href: '/free/', label: 'Free resources' },
];
