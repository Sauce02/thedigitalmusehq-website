import 'server-only';
import { marked } from 'marked';
import clean from 'sanitize-html';
import { env } from './env';
const slug = (s: string) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[^;]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Markdown from staff or from Muse AI to safe HTML. Scripts, styles, frames and event handlers never survive. */
export function markdown(src: string) {
  const html = clean(marked.parse(src, { async: false, gfm: true }) as string, {
    allowedTags: ['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'blockquote', 'code', 'pre', 'hr', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'img', 'del'],
    allowedAttributes: { a: ['href', 'rel'], img: ['src', 'alt', 'width', 'height', 'loading'], th: ['align'], td: ['align'], ol: ['start'] }, allowedSchemes: ['https', 'mailto'], allowProtocolRelative: false,
    transformTags: { h1: 'h2', img: clean.simpleTransform('img', { loading: 'lazy' }), a: (t, a) => ({ tagName: t, attribs: { href: a.href ?? '', ...(/^https:/.test(a.href ?? '') && !a.href.startsWith(env.siteUrl) ? { rel: 'noopener' } : {}) } }) },
  });
  const heads: { id: string; text: string }[] = [];
  return { heads, html: html.replace(/<h2>(.*?)<\/h2>/gs, (_, t: string) => { const id = slug(t) || `part-${heads.length + 1}`; heads.push({ id, text: clean(t, { allowedTags: [] }) }); return `<h2 id="${id}">${t}</h2>`; }).replace(/<table>/g, '<div class="overflow-x-auto" tabindex="0" role="region" aria-label="Table"><table class="table">').replace(/<\/table>/g, '</table></div>') };
}
