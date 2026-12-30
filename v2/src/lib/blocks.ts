/** Plain-text editing for lists: one item per line, or a title line followed by its detail with a blank line between items. */
export const lines = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
export const paras = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((x) => x.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean);
export const pairs = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((b) => lines(b))
    .filter((b) => b.length)
    .map(([a, ...r]) => [a, r.join(' ')] as [string, string]);
export const fromPairs = (x: [string, string][]) => x.map(([a, b]) => `${a}\n${b}`).join('\n\n');
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
/** "7.50" to 750. Returns null for blank and NaN for anything that is not a price. */
export const minor = (s: string) => {
  const t = s.replace(/[,\s₦$£€]/g, '');
  return !t ? null : /^\d{1,7}(\.\d{1,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : NaN;
};
/** Quiz text: question, options on their own lines with * on the right one, then "Why: ...". Blank line between questions. */
export function parseQuiz(
  s: string,
): { q: string; options: string[]; answer: number; why: string }[] | string {
  const out = [];
  for (const b of s
    .split(/\n\s*\n/)
    .map(lines)
    .filter((x) => x.length)) {
    const why = b.find((l) => /^why:/i.test(l))?.replace(/^why:\s*/i, '') ?? '',
      [q, ...o] = b.filter((l) => !/^why:/i.test(l)),
      right = o.findIndex((l) => l.startsWith('*'));
    if (o.length < 2) return `“${q}” needs at least two options.`;
    if (right < 0 || o.filter((l) => l.startsWith('*')).length > 1)
      return `“${q}” needs one right answer marked with *.`;
    out.push({ q, options: o.map((l) => l.replace(/^\*\s*/, '')), answer: right, why });
  }
  return out;
}
export const quizText = (x: { q: string; options: string[]; answer: number; why: string }[]) =>
  x
    .map((q) =>
      [
        q.q,
        ...q.options.map((o, i) => (i === q.answer ? `* ${o}` : o)),
        ...(q.why ? [`Why: ${q.why}`] : []),
      ].join('\n'),
    )
    .join('\n\n');
