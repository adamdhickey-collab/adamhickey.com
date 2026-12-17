# Spacing

The rules for space on adamhickey.com: one 4px unit, nine fixed steps, four
fluid ramps, one gutter, one measure, and four breakpoints. Nothing on the
site should use a margin, padding, or gap value that is not on this page.

This document is normative. If it and the stylesheet say different things, one
of the two has gone stale; find out which before editing either. The audit in §7
says which is which today.

**One regime since 2026-10-30.** The six case studies that ran on Tailwind
("regime B" below) moved onto the write-up template that day, and their cards
are named rules in `case-study/case-cards.css`, in these same tokens. Every
page loads `style.css`. What this document says about regime B, its counts,
its breakpoint uses, and its seam, is the record of how the two were joined,
kept because the decisions in it still hold; none of it describes a page
any more.

Spacing is the last of the three axes to be written down. Type and color
already have specs; this one is the biggest of the three by volume — 536
box-spacing declarations against **zero** tokens — and the easiest to get
wrong quietly, because a wrong color is visible and a wrong margin just
looks like slightly worse taste.

---

## 1. The unit

**Every space on this site is a multiple of 4px.**

That is not an arbitrary import. It is already true of most of the site:
of 511 spacing values written in `rem`, **401 of them (78.5%) already land
on a 4px grid**, and the six most-used values — 24, 16, 8, 32, 40, 12 — are
all multiples of 4 and account for half of all uses. The grid is not being
introduced. It is being finished.

4px is also what the six Tailwind case studies already use: Tailwind's
default spacing scale is `n × 0.25rem`, so `p-6` is 24px whether anyone
intended a grid or not. Both regimes are on the same unit today by accident.
This makes it on purpose.

### Why the other 21% missed

The 110 off-grid uses are not a scattering of random numbers. They are
almost all **round decimals of a rem that are not round numbers of pixels**:

| Written | Computes to | Nearest step | Off by |
|---|---|---|---|
| `0.6rem` | 9.6px | 8px | 1.6px |
| `0.4rem` | 6.4px | 8px | 1.6px |
| `0.9rem` | 14.4px | 16px | 1.6px |
| `1.1rem` | 17.6px | 16px | 1.6px |
| `0.7rem` | 11.2px | 12px | 0.8px |
| `0.85rem` | 13.6px | 12px | 1.6px |

Thirty-three values, and every miss is 0.8px or 1.6px — which is to say
0.05rem or 0.1rem. Someone typed a nice decimal and got an ugly pixel. That
is the whole bug, repeated thirty-three times, and it is why the rule is
stated in pixels and not in rem: **4px is a round number and 0.1rem is not.**

### The words

| Word | Means |
|---|---|
| **inset** | Space *inside* a box, between its border and its content. Padding. |
| **gap** | Space *between* siblings in a row, grid, or stack. |
| **stack** | The vertical gap in a run of prose — heading to paragraph, paragraph to paragraph. |
| **gutter** | The horizontal breathing room between the page edge and the container's content. |
| **section rhythm** | The tall vertical padding that separates one full-width band of the page from the next. |
| **measure** | The width of a column of prose, counted in characters, not pixels. |

---

## 2. The step scale

Nine steps. Fixed — a 16px gap is 16px on every screen.

| Token | px | rem | Tailwind | Job |
|---|---|---|---|---|
| `--space-2xs` | 4 | 0.25 | `1` | Hairline separation. A label off its icon; a tag off its neighbor. |
| `--space-xs` | 8 | 0.5 | `2` | The tightest real gap. Inside a pill, between stacked metadata lines. |
| `--space-sm` | 12 | 0.75 | `3` | A dense inset, a tight row gap. |
| `--space-md` | 16 | 1 | `4` | The default. When no reason says otherwise, this. |
| `--space-lg` | 20 | 1.25 | `5` | A comfortable inset for a small card. |
| `--space-xl` | 24 | 1.5 | `6` | The most-used space on the site. Card padding, grid gap, the standard stack. |
| `--space-2xl` | 32 | 2 | `8` | Between components. A card off the next card. |
| `--space-3xl` | 40 | 2.5 | `10` | A generous inset for a large card or a panel. |
| `--space-4xl` | 48 | 3 | `12` | The largest fixed step. Beyond this, use a ramp. |

**`--space-2xs` is the gap beside an icon, not the offset under it.** The row
above describes the *horizontal* distance between a mark and its label — the
`gap` on the row. What centres that mark on the label's first line is a
different measurement, derived from the line rather than picked from this
scale, and usually not a multiple of 4 at all; §4 has it.

Two tiers, and the change of tier is the point:

- **4 → 24 in steps of 4.** Small space needs fine resolution, because at
  8px a 4px error is 50%.
- **24 → 48 in steps of 8.** Large space does not. At 40px a 4px error is
  10%, invisible, and a step nobody can see is a step nobody should have to
  choose between.

That is the same shape as the type scale — arithmetic where the eye is
sharp, coarser where it is not — arrived at from the other end.

**The nine steps are exactly Tailwind's `1 2 3 4 5 6 8 10 12`.** Not by
compromise: the eight most-used numeric spacing utilities across the six
case studies are eight of these nine, in order. The ninth, `12` (48px),
ranks below two utilities that are not steps at all — `20` (80px), which is
section-scale and belongs to §3, and `1.5` (6px), which is the one Tailwind
default that misses the 4px grid and is used 30 times. Both regimes
converged on this scale independently. It is being written down, not
imposed.

### What was dropped, and why

`28px` (18 uses) and `36px` (9 uses) are on the grid and are not steps.
Looking at where they are used settles it: `.hero-cta` takes `margin-top:
1.75rem` on mobile and `2.25rem` on desktop; `.eng3-step` takes `1.75rem
1.5rem` and then `2.25rem 2.5rem`. These are not a distinct job needing a
distinct size. They are 24 and 32 with a thumb on the scale. They fold to
`--space-xl` and `--space-2xl`.

Everything from 56px up is section-scale and belongs to §3.

---

## 3. The section ramps

Fixed steps stop at 48px. Above that, space is fluid, for the same reason
type is: a 96px band that is right on a 1440px monitor is a quarter of the
viewport on a phone.

All four ramps share **one window: 400px → 1280px** — the same window as the
type ramps in `TYPOGRAPHY.md` §3.

| Token | px range | Job |
|---|---|---|
| `--space-section` | 64 → 96 | The vertical padding on a standard full-width band. |
| `--space-section-lg` | 80 → 128 | The same, for a section that carries a full-bleed treatment: the hero, the story. |
| `--space-block` | 48 → 72 | Between major blocks *inside* a section. Row gaps in a product list, the space above a closing CTA. |
| `--gutter` | 24 → 32 | Container padding: the page edge to the content. |

```css
--space-section:    clamp(4rem,   calc(4rem   + 2   * (100vw - 25rem) / 55), 6rem);   /* 64 -> 96  */
--space-section-lg: clamp(5rem,   calc(5rem   + 3   * (100vw - 25rem) / 55), 8rem);   /* 80 -> 128 */
--space-block:      clamp(3rem,   calc(3rem   + 1.5 * (100vw - 25rem) / 55), 4.5rem); /* 48 -> 72  */
--gutter:           clamp(1.5rem, calc(1.5rem + 0.5 * (100vw - 25rem) / 55), 2rem);   /* 24 -> 32  */
```

The shared window buys the same thing it buys for type: at any viewport
width every ramp sits at the same fractional progress between its own
endpoints. An ordering that holds at 400px and at 1280px holds at every
width between — provably, with nothing to test.

**What the shared window does not buy, stated honestly.** Type and space do
not hold a constant *ratio* to each other, because their endpoints do not
share a ratio: `h1` doubles across the window (34 → 68) while
`--space-section` grows by half (64 → 96). Headings therefore gain on their
surrounding space as the viewport widens, and the page reads denser at
1280px than at 400px. That is the right direction — a wide screen can carry
a tighter relationship between a headline and its band — but it is a
consequence to know about, not a property to claim.

### What the ramps replace

Ten sections, ten different padding pairs, each stepping at a breakpoint
instead of flowing:

| Section | Mobile | Desktop |
|---|---|---|
| `.earlier-experience` | 56 / 80 | 72 / 104 |
| `.case-studies` | 60 / 52 | 80 / 72 |
| `.case-section` | 64 | *(no override)* |
| `.problems`, `.shelf` | 72 | 88 |
| `.built`, `.contact` | 72 | 96 |
| `.eng3-how` | 72 / 80 | 88 / 96 |
| `.still-evolving` | 80 | 104 |
| `.story` | 80 / 96 | 112 / 128 |
| `.eng3-hero-inner` | 104 / 64 | 144 / 88 |

Nine of these do the same job. Two ramps replace all ten pairs and delete
the media-query overrides that carry them.

**A section's vertical padding is symmetric.** Seven of the ten pairs above
differ top-to-bottom, and in every case but one the difference is 8 or 16px
— the same thumb-on-the-scale that put 28px and 36px in the size list. One
ramp goes on both edges.

The exception is `.eng3-hero-inner`, and it earns it: the top of a hero has
to clear the fixed 80px nav before the kicker starts, so it takes
`--space-section-lg` on top and `--space-section` on the bottom. A page
*ending* is the other legitimate asymmetry — `.case-footer`'s bottom air is
the end of the document, not a gap to the next thing. Everything else is
symmetric.

---

## 4. The frame

**Container.** `--container-max: 1280px`, already in `shell.css`, and already
agreed by both regimes — every Tailwind case study uses `max-w-7xl`, which
is 1280px.

**Gutter.** `--gutter`, 24 → 32px. Regime A already does this in two steps at
a breakpoint; the ramp makes it continuous. The six Tailwind case studies
use `px-4` (16px) on mobile, which is 8px tighter, and reconciling them is a
real visual change — see §8 step 5.

Those six pages carry **three** gutter mechanisms, and they did not agree
with each other. The sticky table of contents and the closing block are
hand-written CSS at 24 → 32px, matching the rest of the site; the body copy
is Tailwind's `px-4 md:px-8`, which is 16px on mobile. So at 375px the
section links indented 24px while the heading each one points at indented
16px — the contents sat 8px outside its own page. Measured, not inferred.

**Measure.** A column of prose is sized in **characters, not pixels**, and
the comfortable range for continuous reading is 60–75.

The site is outside it. Measured in Chromium at 1440px:

| Column | Width | Size | Characters per line |
|---|---|---|---|
| `.about-beat-text` (index) | 926px | 18px | **104** |
| `.case-narrow` (every case study, every engagement page) | 832px | 18px | **91** |
| `.section-head p` (index) | 672px | 18px | 75 |
| `.eng3-step` prose | 640px | 18px | 69 |

`.case-narrow` is the long-form reading column on nine pages and it runs
about a quarter too wide. `.about-beat-text` has no cap at all — it inherits
the 1280px container and renders at 926px, the widest body text on the site.

The rule: **`--measure: 52ch`** — 70 characters.

**In `ch`, not in `rem`.** A rem value cannot serve prose at more than one
size, and this site sets prose at 12, 14, 16, 18, and 24px. The proof was
already in the stylesheet: figcaptions were capped at the same `40rem` as
the 18px body copy, which is 70 characters at 18px and **115 at 12px**. One
number, two very different lines. `ch` scales with the element's own font
size, so one token is correct at every size.

Measured in Chromium against a real paragraph: one `ch` is 1.349 average
characters in Montserrat and 1.324 in Crimson Text — close enough that a
single token serves both families, and constant across sizes by
construction. So 52ch is 70 characters, whatever the type is doing.

**Put the cap on an element that carries the prose's own `font-size`.** `ch`
resolves against the element it is written on, so a 16px container capping an
18px paragraph measures the wrong glyph and the column comes out too narrow.

The earlier form of this rule said *never on a wrapper*, which was the right
instinct and the wrong rule. A wrapper is fine — better, even — when it sets
the font-size itself. The essays are the case: `.writing-measure` carries both
`font-size: var(--text-lg)` and `max-width: var(--measure)`, so the cap
resolves at exactly the size the paragraphs inherit, and it lands at 620px,
58–69 characters a line. Doing it once on the wrapper also brings the headings
and lists inside the same column, which is what an essay wants and what a case
study does not: a case study caps only its paragraphs, because the figures and
step cards beside them want the whole container.

The test is not whether the cap sits on a wrapper. It is whether the element
holding the cap is set in the type the cap is meant to measure.

**The measure caps prose, not the column that holds it.** The figures, fact
lists, and step cards in a reading column want more room than the text, and
capping the container would have shrunk every figure on the build write-ups
by 23%. The paragraphs take the measure; the column does not.

**One edge, three widths.** Since 2026-10-30 a page's reading column
(`.container.case-narrow`) is the whole frame, and every block in it starts
on the frame's left edge, the line the logo is on. Each block takes one of
three widths:

| Width | Token | At 1440 | Takes it |
|---|---|---|---|
| text | `--measure` | 620px | Paragraphs, headings, lists, an essay's `.writing-measure` |
| wide | `--col-wide` | 832px | The default for any other block: diagrams, screenshots, pairs, a three-step rail |
| full | `--col-full` | 1216px | A rail of four or five, a row of phones, a rail of scenes, Shortlist's map, Shortlist's decisions, and the Related cards at a page's foot |

**An article's margin.** From 72rem (1152px) an article is two columns:
the text at the measure, and beside it a margin: whatever the frame has
left after the measure and a `--space-4xl` gap. That is 548px at 1440 and
420 at 72rem. A scene, the
pull, a split, the Design psychology note, and the loop float into it.
Each comes just before a paragraph in the source, so its top meets that
paragraph's first line: the latest paragraph of its section where it
still ends before the next h2, which is the one it illustrates when there
is room. Every h2 clears the margin, so nothing in it runs on into the
next section, and `scripts/margins.mjs` holds both rules at 1440. A rail,
a flow, and a number row span both at `full`; the hero is kicker, title,
and dek on every article. Below 72rem the margin would be under 420px, too narrow for a
split's two lists, so the article is one column as it was. Only the five
articles take it; the case studies that use `.writing-measure` do not.
`style.css`, THE MARGIN, has the mechanism.

Nothing in the column centers itself. A figure that wants more than the
text grows to the right. Before this, `.case-narrow` was an 896px column
centered in the frame: its text hung on the column's left while its figures
centered on it, at 620, 750, 832, 983, 990, or 1216. At 1440 a paragraph
centered on x=614 and a figure on x=720, so every figure looked pushed right
of the words around it, and a case study's title and body started 192px
apart. Seventeen pages moved; the others were already on the edge. `wide` is
the 832px those blocks measured in the centered column, so nothing shrank.

A `.case-narrow` nested inside a `.container` is not a page's column (the
cockpit's are) and keeps 56rem. A grid column inside a block, such as the
text beside an About photograph, is a column of that block, not a second
edge.

**A caption takes its picture's alignment.** A picture whose content sits
centered in its box, as a pair's drawings do in lesson 7, gets its caption
centered under it; a picture that fills its box edge to edge, or hangs on
the column's left, keeps a left caption on that edge. A left caption under
a centered drawing starts 20px or more left of anything it names, and reads
as a label for the cell rather than for the picture (owner, 2026-11-16).
This is the one exception to the rule above, and it is about a caption
under its own picture, never a paragraph in the column.

A centered caption in a lesson is always the hero's: Crimson italic at
`--text-lg`, charcoal, with no bold lead, since the serif is never bold.
`writing/shift.css` gives `.shift-hero-caption` and `.shift-pair-label`
one rule, so the two cannot drift apart. The "From my work" screenshots
fill their figure, so their captions stay left and in the sans.

The five engagement pages have since left `.case-narrow` for `.case-wide`,
the same column at `--container-max`, the 1280px frame the home page and the
nav already use. Their step cards are two-column objects — number, prose, gap,
figure — and inside the 832px the narrow column gave them, the prose came out
at 370px, about 43 characters, with the illustration held to 280px. At the
full frame the prose reaches 608px beside a 360px illustration. The paragraphs
outside the cards still take `--measure`, so the wide column reads no longer;
only the objects that were cramped read bigger. The `.case-narrow` row in the
table above is the case studies' and essays' column now, not every engagement
page's.

Short display prose may sit deliberately tighter than the measure. `.about-lede`
was the case for a while, at 46ch, about 60 characters, on the reasoning that
large type wants fewer characters per line. It no longer carries a cap of its
own: it and the plain sentence above it sit in `.about-intro`, which is 60ch
in the sentence's 18px, about 715px, so the two paragraphs share one right
edge instead of the lede stopping 160px short. The lede lands at about 59 of
its own characters there, which is still inside the 60–75 the measure aims
for.

`.hero-invite` was the other one, at 44ch. It no longer carries a cap — the
promise line now runs the headline's full width so the two read as one
column, and measured at 1440 it lands at 64 characters, inside the 60–75 the
measure aims for. A cap is one way to reach a comfortable line; a column
narrow enough not to need one is another.

### Corners

**A radius is a length, so §1 already governs it: multiples of 4px.** That rule
was never written down for corners, and corners are where it is least observed.

Three tokens name the three jobs a corner does here.

| token | value | what earns it |
|---|---|---|
| `--radius-pill` | 9999px | A shape whose corners are its short side: a tag, a back button, a progress bar |
| `--radius-xl` | 20px | A panel — a card, a thumbnail, a framed figure |
| `--shell-radius` | 18 / 26 / 30px | A device shell, and only that. Per device, because it is a drawing of an object; see below |

A circle is `border-radius: 50%`, and it is **not on this scale**. Eight rules
use it — portraits, the round video wrap — and they are describing a shape, not
choosing a corner. Nothing about the grid applies.

Focus rings are the other exception. `a:focus-visible` uses 4px and the nav's
icon buttons 8px, and both are drawn to sit just outside the thing they ring
rather than to match its corner.

#### What the code does today

Fifty `border-radius` declarations in the authored stylesheets. **Thirteen use a
token.** The other thirty-seven are written by hand, and they are not thirty-
seven considered decisions — they are five spellings of "a rounded panel":

| written | uses | on the 4px grid | note |
|---|---|---|---|
| `50%` | 8 | n/a | a circle, correctly outside this scale |
| `999px` | 6 | n/a | means `--radius-pill`, and is **not the same number** as it |
| `10px` | 4 | **no** | the only off-grid radius on the site |
| `12px` | 3 | yes | `--radius-xl` is 20px; nothing names 12 |
| `0.5rem` | 3 | yes | 8px, written in the other notation |
| `16px` | 2 | yes | |
| `0.75rem` | 2 | yes | 12px, written in the other notation |
| `8px` | 2 | yes | the same 8px as `0.5rem` above |
| `4px`, `2px`, `1px` | 6 | yes | rings and list bullets, not panels |
| `inherit` | 1 | n/a | `.about-media img` taking its frame's corner, which is right |

That is 37, and 37 plus the thirteen tokenized is the 50. The rows are listed so
the arithmetic can be checked rather than trusted.

Two things in that table are bugs rather than variety.

**`999px` is not `--radius-pill`.** The token is `9999px`; six rules write
`999px`. Both exceed half the height of anything they are on, so they render
identically and always will — which is exactly why nobody noticed that the site
has two pill radii differing by a factor of ten.

**Panels are rounded at 8, 10, 12, 16, and 20px** across five spellings, with one
token covering only the 20. That is the shape of the problem COLOR.md §7
describes for shadows: a token exists, most consumers bypass it, and each new
panel picks a plausible neighbor. `10px` is how it ends — a value on no grid,
chosen four times because 8 looked tight and 12 looked loose.

This section states the rule. Applying it is a separate change: every value
above is one somebody can see, so it wants the same before-and-after
measurement the ramps got in §3, not a search and replace.

### Device frames are artwork

A phone mockup's frame is a drawing of a physical object, not space around
content, so it does not answer to the scale — the carve-out COLOR.md section 6
makes for the same artwork's color. Changing how much room a card gives its
contents must never change how a phone looks.

That exemption is from the *scale*, not from having one value. The three live
mockups had frames of 5, 8, and 10px, one idea written three ways, and if
anything inverted: the 190px-wide mockup carried the 10px frame while the
218px one carried 5px. They now share one `--bezel`, defined in `style.css`
rather than `shell.css` precisely because it is not a system token.

One rule governs the geometry, and it is the reason a frame reads as a frame:
**the screen's corner must be concentric with the shell's** — inner radius =
outer radius − bezel. Three of the four were off by a pixel, so the ring
quietly changed width around every corner. The inner radius is now derived
with `calc()` from each device's own shell radius, so it cannot drift again.

### A mark on a line of text

An icon, a tick, a chevron, a swatch — any mark set beside running text in a
row aligned to the top — is **centred on the first line box of that text**, and
the offset that centres it is **derived, never chosen**.

Top-aligned is the condition, and it is why the question arises at all.
`align-items: flex-start`, or a grid's `align-items: start`, is what keeps the
mark on line one when the text wraps to two or three, which is the whole point
of a mark that opens a line. It also means nothing centres the mark for you.
`align-items: center` would, and on a row that cannot wrap that is the right
answer; on one that can, it drags the mark to the middle of the whole block.

Two spellings, and which one applies turns on whether the mark keeps a size of
its own.

- **The mark is sized in `em` and can take the line's height:** `height: 1lh`.
  The box becomes the line box, and an SVG's viewBox centres itself inside it —
  `preserveAspectRatio` defaults to centring — so the glyph sits on the first
  line by construction, in whatever leading the row happens to set, and there
  is no second number to keep in step.
- **The mark keeps a fixed size:** `margin-top: calc((1lh - <size>) / 2)`.
  Half the difference between the line and the mark is the entire arithmetic.
  It is the same rule written out by hand, for a 20px tick or a 4px bar that
  cannot become line-tall without stretching.

**`1lh` is the unit because the thing being matched is a line, not a box.** It
resolves against the element's own computed `line-height`, so an offset written
this way follows `--leading-ui` to `--leading-body`, follows a size change at a
breakpoint, and follows the mark's own size. A number typed in its place is
correct for exactly one combination of the three, and silently wrong for the
rest.

**This is a carve-out from §1, and deliberately so.** A derived offset is not a
multiple of 4px and is not meant to be: a 20px tick on a 25.6px line wants
2.8px. It is exempt for the same reason a circle is not on the radius scale —
it is a consequence of two other measurements rather than a space anybody
chose.

#### What this does not cover

Two arrangements sit a mark beside a label and are correct as they are.

- **A stacked icon-over-label link.** `.icon-link` in the nav is
  `flex-direction: column`. The icon is above the label, not beside it, and
  there is no line to centre on.
- **A single-line centred row.** `.ra-btn` in the read-aloud bar is
  `align-items: center` around one glyph, or a speed that does not wrap. Centre alignment
  already is the answer, and asking for the first line is asking for the only
  line.
Until 2026-09-27 there was a third: `.disclosure-row` in `style.css` — the
site's one disclosure, worn by the cockpit's `.ckw-more`, `.ck-note`, and
`.ck-misses`, by the design system's `.ds-usage` and, as a copy, by the case
studies' `.case-method-row` — trailed its chevron at the far edge of the row
and centred it on the whole block. It leads now, one `--space-xs` off its
label on a top-aligned row, with the `height: 1lh` spelling above, and it is
an instance of the rule rather than an exception to it. The 44px target it
used to get from a `min-height` it gets from a padding derived the same way:
`calc((2.75rem - 1lh) / 2)` above and below, which is 44px on one line and a
line more on two.

Leading is the common case, not the condition. The cockpit's sort arrow
*follows* its column head's label and still takes the line-tall box, because
the head is a top-aligned row and "At pickup by" wraps to two lines under it.

#### Why this is written down

It was fixed three times on 2026-09-20, across two stylesheets, before anyone
wrote the rule. The cockpit's line-head rows nudged a 1em glyph with
`margin-top: 0.15em` and `0.25em` and sat up to 1.4px above their first line;
the engagement checklist's tick used `--space-2xs` where its line wanted 2.8px
and sat 1.5px high; the sort arrow and the factor key's bar sample used
`0.125em` and `0.45em` and sat 1.2px and 1.1px high. Every one of those numbers
was close, which is exactly why every one of them shipped.

**`--space-2xs` is a gap, not an offset.** §2 gives it as "a label off its
icon," and that is the *horizontal* distance between the two — the `gap` on the
row. Reaching for the same token to push the icon *down* is how the checklist
went wrong: 4px is a step on the scale, 2.8px is what the line asked for, and
the scale has no opinion about the second number because the second number is
not a space. It is half of a subtraction.

One hand-picked offset is left standing. `.ds-guide svg` on the design system
page takes `margin-top: 3px` and measures dead centre on its line today, so
nothing was gained by touching it. It is right by coincidence rather than by
construction, which is the clearest statement of what the rule buys: nothing
about that 3px will move when its leading does.

---

## 5. Breakpoints

Four, and they are Tailwind's, because regime B is already using them and
regime A already uses two of them:

| Name | Width | Today |
|---|---|---|
| `sm` | 640px | 6 uses in regime A, 2 in regime B. |
| `md` | **768px** | **43 uses in regime A, 424 in regime B.** The primary breakpoint of the site. |
| `lg` | 1024px | 11 uses in regime B; regime A uses 1000px and 1100px instead. |
| `xl` | 1280px | 6 uses in regime B; the container max. |

Regime A currently carries **twelve** distinct widths: 560, 620, 640, 700,
767.98, 768, 860, 899, 900, 999.98, 1000, 1100. Three of those are pairs
describing one boundary from both sides — `768`/`767.98`, `900`/`899`,
`1000`/`999.98` — which is correct technique, so the number that matters is
the count of boundaries: **nine**.

Two of the nine are already `sm` and `md`. Five of the other seven — 560,
620, 700, 1000, 1100 — were each chosen for one component rather than for
the page, and fold into the four above.

**900 stays, and it is earned.** Both of the rules that live there were
tried at 1024 and both were worse. The story section's two-column pinned
layout works from 900: at 960 the desktop composition reads well and the
mobile stack it would have fallen back to leaves an oversized illustration
filling the viewport. And `.nav-links` is `display: none` below its
breakpoint, so moving it to 1024 hid the site's primary navigation on every
screen from 900 to 1023 — a usability regression, not a styling nuance.
(Below 900 the same links have opened from a menu button since 2026-09-06;
before that, nothing replaced them on a phone at all.)
860 folds up to 1024 rather than down, because the figure it puts beside
its text gets a 443px column there instead of a cramped one.

The rule that produced this: **a breakpoint has to be justified by a
component that genuinely breaks, not by a policy that wants fewer numbers.**
Four boundaries with one of them explained beats three with something broken
inside them.

**This was the riskiest part of the whole spec, and it was right to be.**
Moving a 900px breakpoint to 1024px changes what the layout does across a
124px-wide band of viewport widths. Done as a find-and-replace it silently
hid the primary navigation across that entire band. It has to be done one
component at a time, with the layout looked at either side of every move —
which is how the nav was caught.

---

## 6. Choosing

When something needs space, the question is not "how much" but "what kind."

1. **Is it inside a box?** An inset. Take a step from §2. The default is
   `--space-xl` (24) for a card, `--space-md` (16) for something small.
2. **Is it between siblings?** A gap. Take a step from §2. Match the inset of
   the things it separates or go one step down — never up.
3. **Is it between two bands of the page?** Section rhythm.
   `--space-section`, or `--space-section-lg` if the band is full-bleed.
   Never a fixed step.
4. **Is it between blocks inside a band?** `--space-block`.
5. **Is it the page edge?** `--gutter`. There is one, and it is on
   `.container`.

**Space belongs to the parent, not the child.** A gap between two cards is
the grid's `gap`, not a `margin-bottom` on the card — otherwise the last card
carries a margin it does not need and the grid cannot be reused anywhere the
gap should differ. `margin-bottom` on a run of prose is the exception,
because prose has no grid.

**Never space with both.** If a container has `gap`, its children have no
margins. Picking one is what makes the number in the stylesheet the number
on the screen.

---

## 7. What the code does today

Measured across `style.css`, `site-nav.css`, `design-system/ds.css`, and the
six Tailwind case studies' inline `<style>` blocks.

### Regime A — 9 pages loading `style.css`

| | Count |
|---|---|
| Box-spacing declarations | 536 |
| Distinct values | 87 |
| Distinct `rem` values | **59** |
| Values on the 4px grid | 25 distinct / 401 uses (78.5%) |
| Values off the grid | 33 distinct / 110 uses |
| **Spacing tokens defined** | **0** |
| **Spacing tokens used** | **0** |

Zero. Not "few" — none. Color had thirteen tokens before it had a spec and
type had its two families; spacing has never had a single one. Every margin,
every padding, and every gap on this site is a literal, and there are 536 of
them.

Distinct `max-width` values for prose columns: **12** (30rem → 64rem).

Distinct breakpoint widths: **12**, describing **9** boundaries.

### Regime B — 6 Tailwind case studies

1097 spacing utilities. Distribution by step:

| Step | px | Uses |
|---|---|---|
| `3` | 12 | 150 |
| `4` | 16 | 139 |
| `6` | 24 | 138 |
| `2` | 8 | 124 |
| `5` | 20 | 102 |
| `8` | 32 | 62 |
| `1` | 4 | 62 |
| `10` | 40 | 39 |
| `12` | 48 | 24 |

Those nine are the whole of §2. Two more outrank `12` in the ranking and
neither is a step: `20` (80px) ×33, which is section-scale and belongs to
the ramps in §3, and `1.5` (6px) ×30, which is the one Tailwind default that
is not a multiple of 4. Below them, 15 uses of `16` (64px) and smaller
counts of `24`, `32`, and `14` — all section-scale.

Then **109 arbitrary bracket values**: `[40px]` ×67, `[60px]` ×23, `[30px]`
×5, `[70px]` ×5, `[80px]` ×4, `[-10px]` ×3, `[46px]` ×2. All but the last two
are on the grid, and all of them are a step or a ramp value written as an
escape hatch — `[40px]` is `--space-3xl`, spelled the long way, sixty-seven
times.

### The seam

Regime A and regime B agree on the unit (4px), on the container (1280px), and
on the primary breakpoint (768px). They disagree on the mobile gutter (24px
vs 16px) and on nothing else that matters. After the type and color work
this is a much narrower seam than it was, and closing it is step 5.

---

## 8. Applying this

**All eight steps are applied.** They ran in order, each one measured before
and after across fifteen pages at 375, 768, and 1440.

| Step | What it did | Cost |
|---|---|---|
| 1 | Tokens into `shell.css`, no consumers | Provably inert |
| 2 | 33 off-grid values snapped, 110 uses | No move over 2.4px |
| 3a | 230 step literals tokenized in `style.css` | Zero computed change |
| 3b | 28, 36, and 52px folded to their steps | 158 values, every one exactly 4px |
| 4 | Ten section pairs became two ramps | Engagement pages +5.7% at 1440 |
| 5 | One gutter across both regimes | Case studies +1.4–2.9% at 375 |
| 6 | The measure, at 52ch | Build write-ups +4–10% at 1440 |
| 7 | The other stylesheets and the Tailwind seam | Case studies −1–3% at mobile |
| 8 | Breakpoints consolidated; reference page documents it | Nav regression caught and reverted |

Three things changed while being applied, and the change was right each time.

**The measure is `52ch`, not `40rem`.** A rem measure can only be correct at
one size and this site sets prose at five; §4 has the argument.

**Sections pad symmetrically.** Seven of the ten pairs differed top to
bottom, almost always by 8 or 16px. §3 has the two exceptions that earned
their asymmetry.

**There are four breakpoints, not three.** §5 has why 900 survived.

What did not change: the unit, the nine steps, the four ramps, and the
principle that fixed space stops at 48px.

**One value was missed and has since been snapped.** Step 2 swept spacing
*declarations* — padding, margin, gap — so it never saw `.hero-copy`, which
carries its offset inside a `transform`. At 29.6px (`1.85rem`) it was the
last distance on the site sitting on no step. It now takes `--space-xl`.

That move is 5.6px, well past step 2's 2.4px ceiling, and it goes to the
further of the two bracketing steps. Measured at eleven widths from 768 to
1920, 24px is the roomiest of the three candidates on both things that can
go wrong: it leaves the most air above the proof text (64–104px, against
56–96 for 32px), and it is the only one that reduces rather than increases
how far the copy hangs below the hero band. Nothing collides either way —
text overlap is zero at every width for all three — so this is a choice
between comfortable and more comfortable.

**Nearest is the default, not the rule.** Where two steps bracket a value,
measure what each does to its neighbors before picking.

And measure against what a reader can see. The first version of this note
argued for 24px from a near-collision at 1023–1024px, which was measured
against the proof block's padded wrapper rather than its text; the wrapper's
top edge sits 80px above the first line it contains, so the "3.4px gap" was
never a gap anyone could see. Box geometry is not the artifact. Compare the
ink.

## 9. Rules of thumb

- **Everything is a multiple of 4.** If a number is not, it is a mistake, not
  a refinement.
- **Nine steps and four ramps.** If none of them fits, the answer is almost
  never a fourteenth value; it is that the thing being spaced is in the
  wrong container.
- **Fixed below 48px, fluid above it.** Small space is a constant; section
  rhythm is a function of the viewport.
- **Sections pad symmetrically.** An 8px difference between a section's top
  and bottom is drift, not intent. The two exceptions are a hero clearing
  the nav and the page-ending footer.
- **Space belongs to the parent.** Gaps live on the container. Margins on
  children are for prose.
- **Never `gap` and `margin` on the same axis.** One or the other, so the
  number in the file is the number on the screen.
- **Prose is measured in characters.** 60–75. A column that reads badly at
  91 characters does not read better because 832px is a round number of
  pixels.
- **One breakpoint does most of the work.** 768px carries 53 of the site's
  93 queries. The set is 640, 768, 900, 1024; reach for one of those before
  inventing a number no other rule uses.
- **A breakpoint is justified by a component, not by a policy.** 900px
  survived consolidation because the story needs it and the nav breaks
  without it. Four boundaries with one explained beats three with something
  broken inside them.
- **A mark beside text is centred on its first line, by arithmetic.**
  `height: 1lh` when the mark can take the line's height, `margin-top:
  calc((1lh - <size>) / 2)` when it keeps its own. An offset picked by eye is
  close, and close is how the same defect shipped three times in one day.
- **Write the pixel, think the step.** `0.6rem` is 9.6px and looks fine in
  the file. The file is not where it has to look fine.
