/** Where products are sold. The order here is the order the buttons appear in. */
export const STORES = { Selar: ['selar.com', 'selar.co'], Nestuge: ['nestuge.com'] } as const;
export type Store = keyof typeof STORES;
export type Links = Partial<Record<Store, string>>;
export const storeLinks = (l: Links) =>
  (Object.keys(STORES) as Store[]).flatMap((s) => (l[s] ? [{ store: s, url: l[s]! }] : []));
export function isStoreLink(s: Store, url: string) {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      !u.username &&
      STORES[s].some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`))
    );
  } catch {
    return false;
  }
}
