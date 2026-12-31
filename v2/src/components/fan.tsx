import Link from 'next/link';
import { Mark } from './mark';
type Leaf = { word: string; href: string; tone: string; img?: string };
/** The mark, opened out: each leaf is a kind of thing you can find here, showing a real page where there is one. */
const LEAVES: Leaf[] = [
  { word: 'Ideas', href: '/journal/', tone: 'leaf-sage' },
  {
    word: 'Templates',
    href: '/shop/templates-digital-tools/',
    tone: 'leaf-lavender',
    img: '/images/previews/tracker-lite-sheet.webp',
  },
  { word: 'Guides', href: '/shop/', tone: 'leaf-ink', img: '/images/previews/ai-work-kit-va-p2.webp' },
  {
    word: 'Prompts',
    href: '/shop/ai-productivity/',
    tone: 'leaf-champagne',
    img: '/images/previews/ai-work-kit-va-p9.webp',
  },
  { word: 'Lessons', href: '/learn/', tone: 'leaf-paper', img: '/images/previews/lesson-page.webp' },
];
export function Fan() {
  return (
    <ul className="fan" aria-label="What you can find here">
      {LEAVES.map((l, i) => (
        <li key={l.word} style={{ '--i': i - 2 } as React.CSSProperties}>
          <Link href={l.href} className={`leaf ${l.tone}`}>
            <span className="leaf-word">{l.word}</span>
            {l.img ? (
              <img src={l.img} alt="" width={700} height={990} fetchPriority={i === 2 ? 'high' : undefined} />
            ) : (
              <span className="leaf-mark">
                <Mark />
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
