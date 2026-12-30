# Design system

Defined in `src/app/globals.css`. Use the names, not raw colours.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` / `surface` / `sunk` | ivory #f7f2e8 / #fffcf5 / #ede5d6 | #0f0d12 / #1b1821 / #16131b | Page, fields, quiet panels |
| `text` / `muted` | #141116 / #5a5361 | #f4eee2 / #b0a7b9 | Words |
| `lavender`, `champagne`, `sage` | #cdc0f0, #ead9b5, sage | deep versions | Full panels that group things by subject, never small decoration |
| `accent` | #56418f | #c9bbef | Hover and focus |

- **Type.** Bodoni Moda for headings, Commissioner for everything else. Sentence case. Italic marks one word at most.
- **Shape.** 2 px corners, one-pixel lines, no gradients or glass. The only shadow is under a book.
- **Buttons.** One solid button per view; the other choice is outlined. 52 px high, 44 px for small.
- **Covers** are shown as physical books (`Book`). The shop opens with the flagship at double size.
- **Motion** explains or rewards: the hero opens, covers turn, words appear once. With reduced motion everything is still.
- **States.** Every list has an empty state with a next step. Errors sit by the field and take focus.
- **Contrast** is WCAG AA in both themes, checked by the page tests.

The UI/UX Pro Max skill reviewed these pages. Its suggested palette and fonts were declined because the owner's brief sets them.
