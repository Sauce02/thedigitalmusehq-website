import type { Product } from './catalog';
import { SITE } from './site';
/** Search results cut a title at about 60 characters, so a long one goes without the brand name at the end. */
export const docTitle = (t: string) =>
  `${t} | ${SITE.name}`.length > 62 || t.includes(SITE.name) ? { absolute: t } : t;
/** One plain sentence or two from a body of markdown, cut at a word, for pages that have no description of their own. */
export const excerpt = (md: string, max = 155) => {
  const t = md
    .replace(/^#+ .*$|^```[\s\S]*?^```$/gm, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return t.length <= max ? t : `${t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[,;:.]$/, '')}…`;
};
/** A page with nothing on it yet but a name. Visitors can read it; search engines are asked to wait until there is more. */
export const thin = (p: Pick<Product, 'included' | 'faqs' | 'kind'>) =>
  p.kind !== 'bundle' && !p.included.length && !p.faqs.length;
