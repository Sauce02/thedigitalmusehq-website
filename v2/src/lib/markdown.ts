import 'server-only';
import { marked } from 'marked';
import clean from 'sanitize-html';
import { env } from './env';
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[^;]+;/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
const esc = (t: string) =>
  t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** ```chart blocks: `title:`, `unit:` and `source:` lines, then one `Label | number` line for each bar. Returns null when a number or the source is missing. */
function chart(block: string) {
  const m: Record<string, string> = {},
    rows: [string, number][] = [];
  for (const l of block
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)) {
    const k = l.match(/^(title|unit|source):\s*(.+)$/i),
      r = l.match(/^(.+?)\s*\|\s*(\d+(?:\.\d+)?)$/);
    if (k) m[k[1].toLowerCase()] = k[2];
    else if (r) rows.push([r[1], +r[2]]);
    else return null;
  }
  if (!m.title || !m.source || !rows.length) return null;
  const unit = m.unit ?? '',
    top = unit === '%' ? 100 : Math.max(...rows.map((r) => r[1])) || 1;
  return `<figure class="chart"><figcaption>${esc(m.title)}</figcaption><ul>${rows.map(([l, n]) => `<li><span>${esc(l)}</span><b>${n}${esc(unit)}</b><i aria-hidden="true" style="--v:${Math.min(100, (n / top) * 100).toFixed(1)}%"></i></li>`).join('')}</ul><p>Source: ${esc(m.source)}</p></figure>`;
}
/** Markdown from staff or from AI to safe HTML. Scripts, styles, frames and event handlers never survive. */
/** Charts are for articles, where an editor has checked the source. Everywhere else, AI answers included, a chart block stays plain text. */
export function markdown(src: string, { charts: drawn = false } = {}) {
  const charts: string[] = [];
  src = src.replace(/\r\n/g, '\n').replace(/^```chart\n([\s\S]*?)\n```$/gm, (all, b: string) => {
    const c = drawn && chart(b);
    return c ? `\n\nMUSECHART${charts.push(c) - 1}X\n\n` : all;
  });
  const html = clean(marked.parse(src, { async: false, gfm: true }) as string, {
    allowedTags: [
      'h2',
      'h3',
      'h4',
      'p',
      'ul',
      'ol',
      'li',
      'strong',
      'em',
      'a',
      'blockquote',
      'code',
      'pre',
      'hr',
      'br',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'img',
      'del',
    ],
    allowedAttributes: {
      a: ['href', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      th: ['align'],
      td: ['align'],
      ol: ['start'],
    },
    allowedSchemes: ['https', 'mailto'],
    allowProtocolRelative: false,
    transformTags: {
      h1: 'h2',
      img: clean.simpleTransform('img', { loading: 'lazy' }),
      a: (t, a) => ({
        tagName: t,
        attribs: {
          href: a.href ?? '',
          ...(/^https:/.test(a.href ?? '') && !a.href.startsWith(env.siteUrl) ? { rel: 'noopener' } : {}),
        },
      }),
    },
  });
  const heads: { id: string; text: string }[] = [];
  return {
    heads,
    html: html
      .replace(/<p>MUSECHART(\d+)X<\/p>/g, (_, i: string) => charts[+i] ?? '')
      .replace(/<h2>(.*?)<\/h2>/gs, (_, t: string) => {
        const id = slug(t) || `part-${heads.length + 1}`;
        heads.push({ id, text: clean(t, { allowedTags: [] }) });
        return `<h2 id="${id}">${t}</h2>`;
      })
      .replace(
        /<table>/g,
        '<div class="overflow-x-auto" tabindex="0" role="region" aria-label="Table"><table class="table">',
      )
      .replace(/<\/table>/g, '</table></div>'),
  };
}
