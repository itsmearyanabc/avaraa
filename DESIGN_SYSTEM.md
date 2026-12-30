# Avara design system

The product is a travel scrapbook that happens to work like an app. Everything on screen is either a piece of paper, a photograph, or a mark made by hand. If a new element is none of those, it probably doesn't belong.

Three rules keep it from turning into clutter:

1. **One hero idea per screen.** A page header gets one colour of paper and at most one small composition of art.
2. **Lime means "do this" or "chosen".** It is never decoration on a control that is neither.
3. **Working screens are calm.** Forms, settings, checkout and the itinerary editor use flat sheets and dashed rules. Tape, tilt and doodles stay on photographs and headings.

## Logo

`public/brand/avara-logo-original.png` is the supplied file, untouched. `avara-logo-transparent.png` is the same artwork with the flat teal background removed, so it can sit on textured teal. Nothing was redrawn.

Use `<AvaraLogo />` from `src/components/brand/logo.tsx`. Keep it on teal, keep its proportions, and never set the name in type as a substitute.

## Colour

Tokens live in `src/styles/brand.css` under `@theme`, which the website and the admin panel share. That makes each one a Tailwind class (`bg-teal`, `text-lime`). Teal, lime and ivory are sampled from the logo file, so they differ slightly from the hex values in the original brief.

| Token | Hex | Used for |
| --- | --- | --- |
| `teal` | `#014046` | Navigation, footer, night scenes, headings on light paper |
| `teal-deep` | `#012e33` | Depth behind teal |
| `ivory` | `#fef5d3` | Default page background, text on teal |
| `paper` | `#fffdf3` | Sheets, cards, fields |
| `lime` | `#ccfb48` | Primary actions, selected states, headings on teal |
| `ocean`, `ocean-deep` | `#43d9c5`, `#0a6f6c` | Sea, link underlines; the deep one is for text and icons |
| `sunset`, `sunset-deep` | `#ff7248`, `#b93a14` | Doodles and tickets; the deep one is for warnings and errors |
| `sun`, `sand`, `sky` | `#ffd65a`, `#f3e5c8`, `#cdedf6` | Section backgrounds, one per section |
| `ink`, `ink-soft` | `#172b2a`, `#48605e` | Body text, secondary text |
| `line` | `#d9cda6` | Hairlines and unselected outlines |

### Contrast

Measured ratios for the pairs in use (4.5 is the AA minimum for body text, 3 for large text):

| Text | Background | Ratio |
| --- | --- | --- |
| ink | paper / ivory | 14.6 / 13.6 |
| teal | paper / ivory / sky / sun | 11.3 / 10.5 / 9.3 / 8.2 |
| lime | teal | 9.6 |
| ink-soft | paper / ivory / sand | 6.6 / 6.2 / 5.4 |
| sunset-deep | paper / ivory | 5.6 / 5.2 |
| ocean-deep | paper / ivory | 5.9 / 5.5 |

Never set text in `lime` or `sunset` on light paper (1.1 and 2.5). `teal` on `sunset` is 4.3, so use `ink` there for anything small.

## Type

| Level | Face | Class | Where |
| --- | --- | --- | --- |
| Display | Bagel Fat One | `h-xl`, `h-lg`, `h-md`, `display` | Headlines, place names, ticket numbers |
| Interface | DM Sans (Hind for Devanagari) | default, `h-sm`, `num` | Everything you read, tap or compare |
| Hand | Kalam | `hand` | Captions, asides, stamps |

Bagel Fat One was chosen because its soft, swollen strokes sit beside the logo's lettering without imitating it. It has no ₹ glyph, so **prices are always set in DM Sans** with `num` for even digits. Kalam covers Latin and Devanagari, which lets "आवारा" sit in the same hand as English notes.

Handwriting is for things a person would scribble. Never use it for instructions, prices or errors.

## Materials

Defined in `src/styles/paper.css`.

| Class or component | What it is |
| --- | --- |
| `.grain` | Paper fibre over any coloured surface |
| `.sheet` | A loose sheet of paper with a shadow |
| `<Edge>` / `<Drop>` | Torn paper seam above a section, or hanging below the navigation |
| `<Tape>` | Washi tape in four patterns |
| `<Print>`, `<Photo>` | A photo print with a border, or the bare photograph |
| `<Cutout>` | A real photograph cut out with a white border |
| `<Art>` | A paper illustration from the paper studio |
| `<Strip>` | A tiling band: waves, crowd, skyline |
| `<PassportStamp>`, `<Postmark>` | Ink stamps |
| `<BadgePatch>` | A cloth patch for a badge, or its stitching until it's earned |
| `<Doodle>` | Hand-drawn strokes: underline, circle, arrow, star and others |
| `.ticket` | Punched notches cut with a mask, so it works on any background |

Every illustration is lit from the top left. Keep that if you add one.

### Torn edges

`<Edge colour="sand" />` goes first inside a section and hangs above it. The section must be `position: relative` with **no stacking context of its own** if something from the section above needs to overlap the tear, as the label on a trip cover does.

## Controls

| Class or component | Notes |
| --- | --- |
| `Button`, `ButtonLink` | `look`: primary (lime), `teal`, `paper`, `ghost`. One primary per view |
| `.slip` | Selectable paper slip for filters and choices. Selected is lime with a teal outline |
| `.field` | Inputs and selects, 48px tall |
| `Field` | Label, hint and error wired together for screen readers |
| `Tick`, `PasswordField`, `Fault` | In `components/account`: a sentence to agree to, a password that can be shown, and what went wrong with a whole form |
| `SyncNote` | One line about where someone's things are kept. Grey when all is well, ink with a coral icon when something needs doing |
| `Choices`, `Checks`, `Stepper`, `Range`, `SwitchRow` | Built on native inputs |
| `Dialog` | Native `<dialog>`. Centred on desktop, a sheet from the bottom on phones |
| `Tabs`, `Menu`, `FilterSelect` | Keyboard support included |
| `Empty`, `Failure`, `Skeletons` | Every list has all three states |
| `DemoTag`, `Verified` | Say plainly when something is sample data. `Verified` renders from a `VerificationRecord` and nothing else |

Touch targets are at least 44px. Corners are slightly uneven on purpose: copy an existing `border-radius` rather than using a round number.

A button that makes its whole card clickable uses `after:absolute after:-inset-[100vmax]` inside a `relative overflow-hidden` card. A plain `after:inset-0` flickers, because the hover lift turns the button into its own containing block.

## Layout

- `.wrap` is the page container: 82rem wide, with side padding that scales from 18 to 48px.
- `<PageHead>` and `<Sheet>` open every inner page. From tablets up, a header's words keep to the left 62% and its art to the right 36%. Size the art in percentages so the two never meet. A test checks this.
- Breakpoints are Tailwind's defaults plus `xs` (26rem) and `3xl` (112rem).
- Phones get their own compositions: postcards and tickets become swipeable rows, filters move into a sheet, the planner splits into Chat and Itinerary tabs.
- Grids on phones need `grid-cols-[minmax(0,1fr)]`, or a wide child stretches the page.

## Voice

A friend who always has a plan for the weekend. Short sentences, specific nouns, a dry joke now and then.

| Say | Not |
| --- | --- |
| "Nothing packed. Classic." | "Your packing list is empty!" |
| "₹5,600 over your ₹30,000" | "Budget exceeded" |
| "This demo can't take payments, so everything here is a practice run." | "Booking confirmed" |

No invented numbers, no countdown pressure, no reviews nobody wrote, no promise that a place is safe.

## Making more artwork

`tools/paper-studio` holds the Python scripts that drew the illustrations, textures and torn edges, plus the one that cuts photographs out. They need Python 3.12 or later with Pillow, NumPy, SciPy and an SVG renderer. `cutout.py` also uses Apple's Vision framework, so it only runs on a Mac.

`node tools/share-card.mjs` re-creates the social preview image from the live homepage hero.
