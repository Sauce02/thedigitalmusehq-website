import 'server-only';
import { cache } from 'react';
import { sql } from './db';
import type { Currency } from './money';
import { STILL } from './still';
export type Settings = {
  announcement: { text: string; href: string };
  social: { label: string; url: string }[];
  founder: { show: boolean; name: string; role: string; intro: string };
  /** Empty until the owner adds an ID. ga4 also turns on the cookie question and the matching policy wording. */
  analytics: { ga4: string; wordingApproved: boolean; google: string; bing: string };
  supportEmail: string;
  ai: { model: string; monthlyBudgetUsd: number };
  communityOpen: boolean;
  newsletter: boolean;
  selling: { countries: string[]; currencies: Currency[] };
};
export const DEFAULTS: Settings = {
  announcement: { text: '', href: '' },
  social: [],
  founder: { show: false, name: '', role: '', intro: '' },
  analytics: { ga4: '', wordingApproved: false, google: '', bing: '' },
  supportEmail: 'support@thedigitalmusehq.com',
  ai: { model: 'claude-opus-5-6', monthlyBudgetUsd: 0 }, // 0 keeps AI closed until the owner sets a budget
  communityOpen: false,
  newsletter: true,
  selling: { countries: [], currencies: ['NGN'] },
};
export const settings = cache(async (): Promise<Settings> => {
  const rows = await sql`select key, value from settings`;
  const s = { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) } as Settings;
  return STILL ? { ...s, communityOpen: false, newsletter: false, selling: DEFAULTS.selling } : s;
});
export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  await sql`insert into settings (key, value) values (${key}, ${sql.json(value as never)})
    on conflict (key) do update set value = excluded.value, updated_at = now()`;
}
/** True once a Google Analytics ID is set on the plain-file site, the only place that uses it,
    and the owner has approved the policy wording that goes with it. */
export const measuring = async () => {
  const a = (await settings()).analytics;
  return STILL && a.wordingApproved && /^G-[A-Z0-9]+$/.test(a.ga4);
};
