# Design system

Defined in `src/app/globals.css`. Use the names, not raw colours.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` / `surface` / `sunk` | Warm Ivory #f7f5f0 / #fffefa / #ebe7dd | #0f1826 / #19283d / #142031 | Page, fields, quiet panels |
| `text` / `muted` | Midnight Navy #19283d / #505c6d | #f7f5f0 / #adb7c5 | Words |
| `lavender`, `champagne`, `sage` | #b8a6d9, #d7c6a6, #a7b8b0 | #3d3562, #493f2d, #2c413a | Full panels that group things by subject, always with navy text in light mode |
| `accent` | #56418f | #c9bbe8 | Hover, focus and small marks. Lavender itself is too pale for a line on ivory |

## Type

Bodoni Moda for headings of 2 rem and up, Commissioner for everything else. Sentence case. Italic marks one word at most.

| Role | Class | Size |
| --- | --- | --- |
| Home headline, `h1`, `h2` | element default | fluid, up to 7, 6 and 4 rem |
| Page title | `!text-title` | 2.25 to 4.5 rem |
| Lead heading | `!text-lead` | 2 to 2.75 rem |
| Section headings | `!text-5xl`, `!text-4xl`, `!text-3xl` | 3, 2.5, 2 rem |
| Text | `text-2xl`, `text-xl`, `text-lg`, body, `text-sm` | 1.5, 1.25, 1.125, 1.0625, .9375 rem |

## Layout

- **Spacing** uses the 4 px steps of Tailwind. Sections use `.sect` (4.5 to 9 rem above and below). `.wrap` is at most 96 rem wide with a gutter of 1.125 to 4 rem.
- **Grid.** One column on phones, two from 640 px where both halves stay readable, up to twelve from 1024 px.
- **Breakpoints** 640, 768, 1024 and 1280 px. Every page type is tested at 320, 360, 390, 430, 768, 1024, 1440 and 1920 px.
- **Openings differ on purpose.** Home: covers in front of the opening book. Shop: straight to the shelf. Journal: a small masthead and the lead story. Thinking Room: a dark room with the tools. Community: a full champagne panel with the way to join. Product: the object beside its price.
- **Shape.** 2 px corners, one-pixel lines, no glass. The only shadow is on the ground under a book.

## Parts

| Part | Where | Rule |
| --- | --- | --- |
| Buttons | `.btn`, `.btn-ghost`, `.btn-sm`, `.btn-danger` | One solid button per view. 52 px high, 44 px for small. Hover only where a pointer can hover |
| Links | `.link` | Underlined, with a taller area to tap |
| Forms | `Field`, `ActionForm`, `Submit` | Label above, hint below it, error by the field, focus moves to the first problem |
| Navigation | `layout/header.tsx`, `controls.tsx` | Sections that are not open stay out of the main menu. The phone menu keeps focus inside and closes with Escape |
| Product cards | `ProductCard`, `ComingSoon`, `Book` | The cover is an object. No price unless it can be bought |
| Badges and states | `.status` | A word beside the dot, never colour alone |
| Dialogs | browser confirm | Only for actions that cannot be undone |
| Tables | `.table` | Scroll inside their own frame on phones |
| Notices | `.note`, `.note-ok`, `.note-bad` | Read out by screen readers |
| Icons | `Icon` | One set, 24 px grid, 1.5 px line. A word beside every icon that is not universal |
| Charts | ```` ```chart ```` in an article | One series, every value written out, a source required |
| Empty states | `Empty` and each list | Say what belongs here and give one next step |

## Motion

It explains or rewards. The opening artwork settles within 4.5 seconds and then moves only with the pointer or the scroll. Covers turn, words appear once. 200 to 500 ms for interface changes. With reduced motion everything is still.

## Contrast

WCAG AA in both themes, checked by the page tests at 390 and 1440 px.

The UI/UX Pro Max skill reviewed these pages. Its suggested palette and fonts were declined because the owner's brief sets them.
