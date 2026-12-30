import 'server-only';
/**
 * The public pages can also be built as plain files for free hosting (npm run static). There is no server behind them,
 * so accounts, the cart, the AI tools, community, email sign-up and forms are left out, never shown as broken.
 */
export const STILL = process.env.STATIC_SITE === '1';
/** Free files that download straight from the plain-file site, by product address. They live in plain/files. */
export const FREE_FILES: Record<string, string> = {
  'application-tracker-lite': '/files/Application-Tracker-Lite.xlsx',
  'career-readiness-self-check': '/files/Career-Readiness-Self-Check.xlsx',
};
