# Exhibit: design direction

**Working name.** "Exhibit" is something shown, and something entered as proof. The product does both, so the name carries the concept: every sentence it writes can point to a numbered exhibit, which is a file and a line in the project.

## Visual identity
The reference is an exhibition catalogue crossed with an assembly drawing. Projects are taken apart, labelled, then reassembled as a page. Three devices carry the identity:

| Device | Meaning | Rule |
| --- | --- | --- |
| Highlighter yellow | "This is backed by evidence", or the one primary action | Never decoration. Always under ink text. |
| Exhibit tag (`Ex. 04`) | A link to a source | Always mono, always clickable in the app |
| Crop ticks | This object is a plate (a page, screen or figure) | Only on plates, never on layout regions |

## Colour
| Token | Value | Use |
| --- | --- | --- |
| paper | `#E7E9E4` | Ground. A cool stone, not cream |
| sheet | `#F7F8F4` | Plates, inputs, documents |
| ink | `#16191B` | Text, primary rules |
| graphite | `#3B4145` | Secondary text |
| mute | `#5A6166` | Captions, metadata (AA on paper) |
| rule | `#C3C7C0` | Hairlines |
| mark | `#FFD91A` | Evidence and primary action |
| blueprint | `#2B4E86` | Leader lines, diagrams, focus, links |
| alert / ok | `#A8321A` / `#2A6644` | Findings only |
| room | `#1A1E20` | The inspection room (dark sections) |

## Typography
- **JetBrains Mono** for the whole interface: headings, text and anything a machine produced. Display is weight 700 with tight negative tracking; interface text is 14px. The code font is part of the identity: the product reads code, so it speaks in code.
- Terminal touches, used sparingly: the logo is lower-case `exhibit` with a blinking yellow cursor (still under reduced motion it stops), and the current navigation item is marked with `>`.
- **Newsreader** appears only in published work. The workspace never uses it, so the published pages feel like a different room.

Scale: 12 / 13 / 15 / 18 / 24 / 34 / 52 / clamp(56–116). Running text stays under 66 characters.

## Grid and spacing
12 columns, 24px gutter, 4px base unit. Page margin 20 / 40 / 56px. Regions are separated by hairlines and space, not by boxes. Corners are square.

## Component language
Primary button: yellow block, ink text. Secondary: ink outline. Tertiary: underlined text. Lists are ledgers with hairline rows. Tabs are text with an ink underline that slides. Status is a shape plus a word, never colour alone.

## Motion
Three verbs only:
1. **Draw**: a leader line connects a claim to its source. 600–900ms.
2. **Settle**: a piece moves from a loose angle into the grid. 700–1100ms, `cubic-bezier(.22,1,.36,1)`.
3. **Mark**: a highlighter sweep confirms. 450ms.

Interface feedback is 160–220ms. The hero plays once and stops; its four phases can be replayed by hand. Nothing loops. With reduced motion (system setting or Settings → Motion) sequences show their finished state.

## Writing
Plain and specific. Name the file, the number or the decision. Never claim more than the evidence supports: the product's credibility is the product.
