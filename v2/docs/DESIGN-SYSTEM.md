# Design system

Defined in `src/app/globals.css`. Use the names, not raw colours.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` / `surface` / `sunk` | Warm Ivory #f7f5f0 / #fffefa / #ebe7dd | #0f1826 / #19283d / #142031 | Page, fields, quiet panels |
| `text` / `muted` | Midnight Navy #19283d / #505c6d | #f7f5f0 / #adb7c5 | Words |
| `lavender`, `champagne`, `sage` | #b8a6d9, #d7c6a6, #a7b8b0 | #3d3562, #493f2d, #2c413a | Full panels that group things by subject, always with navy text in light mode |
| `accent` | #56418f | #c9bbe8 | Hover, focus and small marks. Lavender itself is too pale for a line on ivory |

- **Type.** Bodoni Moda for headings, Commissioner for everything else. Sentence case. Italic marks one word at most.
- **Shape.** 2 px corners, one-pixel lines, no gradients or glass. The only shadow is under a book.
- **Buttons.** One solid button per view; the other choice is outlined. 52 px high, 44 px for small.
- **Covers** are shown as physical books (`Book`). The shop opens with the flagship at double size.
- **Motion** explains or rewards: the hero opens, covers turn, words appear once. With reduced motion everything is still.
- **States.** Every list has an empty state with a next step. Errors sit by the field and take focus.
- **Contrast** is WCAG AA in both themes, checked by the page tests.

The UI/UX Pro Max skill reviewed these pages. Its suggested palette and fonts were declined because the owner's brief sets them.
