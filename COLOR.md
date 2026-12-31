# Color

The rules for color on adamhickey.com: one palette, five grounds, and a
stated minimum contrast for every combination that is allowed. Nothing on the
site should use a color value that is not on this page.

This document is normative, and it is the companion to TYPOGRAPHY.md. When it
disagrees with the stylesheet, do not assume which is at fault: **this one has
been the wrong one twice.** It described `--color-black` in the present tense in
two places, four hundred lines from the step recording that it was deleted, and
it had `style.css` "loaded by nine pages" when the number was twelve. Measure
first. §7 says which is which today.

---

## 1. The point of view

Warm ground, dark ink, one sage accent. Neutrals do the layout work; sage is
the only hue, and it appears in two steps because one of them has to survive
being put on charcoal. When something needs emphasis it gets size or the
accent, never both.

Everything else with a color in it — the flight-story scene, the engagement
illustrations, the product screenshots — is **artwork, not interface**, and is
governed by §6 rather than by this palette.

### The site is light only, and that is a decision

Every one of the eighteen pages carries `<meta name="color-scheme"
content="light">`, and the stylesheets contain **no `prefers-color-scheme`
rule at all**. That is not an omission anyone needs to correct. One palette
against five known grounds is what makes every ratio in §3 a fixed number
rather than a pair of numbers, and it is why a sage on charcoal can be reasoned
about once and then relied on.

It is written down here because it was not written anywhere. The code decided
and the documents never recorded it, which is the shape of gap that produces a
contributor adding a dark branch in good faith and a reviewer having no rule to
point at. **Adding one is a change to this document first.** Every ratio in §3
and §5 assumes exactly one ground per surface; a second set of grounds doubles
the contrast table and re-opens the two-step sage, because a token chosen to
clear 4.5:1 on warm has no claim on a dark equivalent.

---

## 2. The palette

Eleven tokens. Every interface color on the site is one of these, or one of
the alpha steps in §4.

### Grounds

| Token | Value | Use |
|---|---|---|
| `--color-white` | `#ffffff` | The page ground. Case studies, build write-ups, the default. |
| `--color-warm` | `#f5f5f0` | The warm ground. Selected work, the case-study closings, the footer, and since 2026-10-31 a figure card on the white page (the writing rail, the Aisle journey, and the service map), through `--figure-card`. Also the primary ink **on** charcoal. |
| `--color-tea-light` | `#e8ede5` | The feature ground. Hero card and pull-outs. |
| `--color-muted-light` | `#e5e5dd` | The alternate ground, for a section that must separate from its neighbor without changing temperature. |
| `--color-charcoal` | `#252525` | The dark band. Also the primary ink on every light ground. |

### Ink

| Token | Value | On white | On warm | On tea | On muted |
|---|---|---|---|---|---|
| `--color-charcoal` | `#252525` | 15.33 | 14.02 | 12.90 | 12.10 |
| `--color-muted-gray` | `#5c5f5c` | 6.47 | 5.91 | 5.44 | 5.11 |
| `--color-accent-text` | `#556b51` | 5.82 | 5.32 | 4.90 | **4.60** |

All measured, all above 4.5:1, so any of the three is legal as body text on
any of the four light grounds. Note how little headroom `--color-accent-text`
has on `--color-muted-light` — 4.60:1 against a 4.5 floor. That pair is the
first thing to re-measure if either value ever moves.

**Every sage on a light ground is on this list, because there is only one.**
There were two until 2026-09-21 — a text step and a fill step — and the
Accent section below is the record of why that was wrong.

### Accent

Three sages. One for light grounds, its pressed step, and one for charcoal.

| Token | Value | Notes |
|---|---|---|
| `--color-accent-text` | `#556b51` | **Sage on light.** Text *and* fill: small type, links, eyebrows, kickers, button grounds, borders, icons, rules. Clears 4.5:1 on all four light grounds — 4.60 at worst. |
| `--color-accent-hover` | `#445a41` | Its pressed/hover step. Darker than its resting fill by ΔE 7.0 — it was `#5d7559`, which was *lighter* by ΔE 4.0 and read as no change at all. |
| `--color-accent-on-dark` | `#9dbe95` | The counterpart on charcoal: 7.47:1, where `accent-text` manages only 2.63:1. Same hue, lightened. |

| | white | warm | tea | muted | charcoal |
|---|---|---|---|---|---|
| `--color-accent-text` `#556b51` | 5.82 | 5.32 | 4.90 | **4.60** | 2.63 — never |
| `--color-accent-on-dark` `#9dbe95` | 2.05 | 1.88 | 1.73 | 1.62 | 7.47 — only |

### The marked sentence

`--color-mark`, `#cddcc7`, is the fill under a `<mark>`: a highlighter's
green in the light-ground sage's hue, with charcoal on it at 10.70:1. Until
2026-11-24 the mark was `--color-tea-light`, which is 1.09:1 on warm, so a
marked line in a case-study hero read as no mark at all. The owner asked for
more contrast and a green that shows on the tan.

| | white | warm | tea | muted |
|---|---|---|---|---|
| `--color-mark` `#cddcc7` | 1.43 | 1.31 | 1.21 | 1.13 |

The Shift's lessons mark in their chapter's ground instead (section 2, The
Shift's chapter colors), and `writing/shift.css` overrides this fill there.

### Status and collection

Two families that are not the sage, each entered with its measured row.
**Caution** is the status pair the dispatch cockpit spends on a refusal and
a figure it will not vouch for (the deploy console spent it on a reading too,
until it left the site on 2026-10-23); **slate** was the writing index's
"Craft and code" colour, entered 2026-09-28 so an article's progress line could
wear its collection. Since 2026-10-31 every article's progress line is the
sage, whatever its collection (Adam: "standardize all these scroll indicator
bars ... to the default sage"), so slate's one use is the build step's disc
in the loop figure.

| Token | Value | Notes |
|---|---|---|
| `--color-caution-text` | `#96482a` | Caution ink: text, a line, an edge. A figure the system will not vouch for, a verdict it will not change, or, since 2026-10-24, work that stops for a person (below). |
| `--color-caution-light` | `#f6e4dc` | Caution ground: a refusal and nothing else. Charcoal on it 12.44, caution-text 5.23. |
| `--color-slate` | `#56718c` | The loop figure's build disc, under a warm icon. Until 2026-10-31, also the Craft collection's progress line. **Never text.** |
| `--color-available` | `#6bb700` | Microsoft Teams' presence green, since 2026-11-23: the disc of the homepage's Available badge, under a white check, and nothing else. **Never text.** |

| | white | warm | tea | muted | charcoal |
|---|---|---|---|---|---|
| `--color-caution-text` `#96482a` | 6.45 | 5.90 | 5.43 | 5.09 | 2.38 — never |
| `--color-slate` `#56718c` | 5.08 | 4.64 | 4.27 | 4.01 | 3.02 — never |
| `--color-available` `#6bb700` | 2.50 — never | 2.29 — never | 2.10 — never | 1.97 — never | 6.13 — never |

**A rubber stamp's red is the stamp's own ink.** Three attempts in
`writing/beginning-again.html` are stamped "Fail," "Fail," and "Maybe?" The
two failures are `#b3261e`, declared on `.bc-stamp` in
`writing/built-curious.css` since 2026-12-30. It is an ink in a picture of a
thing, like the four on the hare print lower on that page, and not a status
color: 5.98 on warm, where it sits. Nothing else takes it. "Maybe?" is
stamped in the site's green, `--color-accent-text`.

**The screen worth keeping stands on its tags' green.** Under "What I'd keep"
on the same page, the ground is `#ebf2ea`: the green of the "From A" and "From B"
tags, `--color-accent-on-dark` `#9dbe95`, at 20% on white. It is declared on
`.bc-keep` in `writing/built-curious.css` since 2026-12-30, and was warm
before. Charcoal on it 13.45. It is that card's ground and nothing else's.

**A stop for a person is the caution ink's third use**, and only the ink:
the Agent Review write-up's "Pauses for a person" lane (until 2026-10-27, "Stops for a person"), its bracket, and the
mark and "Who acts" answer on the two cards under it, against the sage of
"Goes through" (Adam chose it, 2026-10-24, over charcoal). It is the same
meaning narrowed rather than a new one: the agent will not go on alone.
The caution ground stays a refusal and nothing else. On tea, where the lane
sits, it reads 5.43; on the white cards 6.45.

Slate clears 4.5 only on white and warm, which is why it is never ink. Its
one use is a fill: the build disc sits on the loop's charcoal panel at 3.02,
over the 3:1 a graphic answers to, and carries its warm icon at 4.64.

The rail's card takes a ground that is not slate's: `--color-warm`,
`#f5f5f0`, the footer's. On it charcoal reads 14.02, muted-gray 5.91,
accent-text 5.32, and caution-text 5.90, and the card stands 1.09 off a
white page. The card went warm, then `--color-slate-light` (`#f3f6f8`,
2026-10-23, after warm read as tan behind the drawings), then
`--color-gray-light` (`#f5f5f5`, 2026-10-27, when the slate tint read as
blue), and on 2026-10-31 warm again, when the gray read cold (Adam: "match
this warmer beige instead of the cold gray"). The Aisle journey and the
USDA service map had taken the gray with the card and went warm with it.
Both tints were retired when the card left them; neither had another use. On a tinted chapter the
card is white, by the rule under "A figure card on a ground" below.

The name `accent-text` is now half wrong, and it is kept anyway: 84 rules and
37 Tailwind utilities across six minified case-study pages write it, and
renaming a token to improve a word is not worth a find-and-replace on that
scale. Read it as "the sage that is safe as text", which is what makes it
safe as everything else.

#### There used to be a fill sage, and the argument for it was never tested

`--color-accent-deep`, `#657d60`. The claim in this section was that one sage
cannot do both jobs — that a color dark enough to carry 12px text on the muted
ground is *darker than a button fill wants*, and a color light enough to read
as sage in a filled button fails 4.5:1 as text on three of the four light
grounds.

**The second half is true. The first half had a counterexample sitting on
the homepage the whole time.** The largest, brightest, most-looked-at sage
fill on this site is `.btn-primary`, and it has been filled with
`--color-accent-text` for as long as it has carried warm type, because warm
on `accent-deep` is 4.12:1 and under the text floor. So the fill step was
never the fill the site actually showed people. Nothing was "darker than a
fill wants"; nobody had checked whether it was.

**What the merge bought.** Sixty-four uses, sixty-two of them on a light
ground, where the darker sage is strictly further from what it sits on:

| | was (`#657d60`) | now (`#556b51`) |
|---|---|---|
| white-on-sage in a filled block | 4.51 | 5.82 |
| a sage rule on warm | 4.12 | 5.32 |
| a sage rule on tea-light | 3.80 | 4.90 |
| a sage rule on muted-light | **3.56** | 4.60 |

The row worth watching is unchanged, because it was already this color:
`accent-text` on muted-light at 4.60 against a 4.5 floor. That is still the
pair to re-measure first if either value ever moves.

#### The two uses that were not on a light ground

The global focus ring and one image border resolved to `accent-deep` **on
the charcoal band**, at 3.40:1 — legal against the 3:1 a focus indicator owes
under 1.4.11, and, as §3 has said since it was written, unreadable as a 2px
mark on a dark ground. `accent-text` there is 2.63 and would have been a real
failure, so a straight substitution was not available.

**So the ring became a token a ground sets.** `--color-focus-ring` is the
sage at `:root`, and every charcoal surface re-declares it as
`--color-accent-on-dark` beside the `color: var(--ink-on-dark)` it was
already declaring — the same shape as the ink rule in §3, *decide from the
ground*. Eleven surfaces: the skip link, the footer, `.problems`,
`.still-evolving`, `.eng3-hero`, `.eng3-one`, `.build-chapter.ground-charcoal`,
the read-aloud player, the design system's dark demo, and the cockpit's
selected tab, pressed density button, and table head.

The ring on the dark band goes **3.40:1 → 7.47:1**. One of those eleven had
noticed the problem before and fixed it for links and not for buttons; the
rest had not. The consolidation is what forced it to be looked at, and the
fix is worth more than the token it saved.

| `--color-accent-ring` | `color-mix(in srgb, var(--color-accent-text) 18%, transparent)` | The soft ring behind a focused input and under the hovering cursor. **Derived, never a hex.** |
| `--color-focus-ring` | `var(--color-accent-text)`, re-declared per ground | The 2px focus outline. Set on `:root` and overridden on every charcoal surface. |

`--color-accent-ring` is written as `color-mix()` rather than an equivalent
`rgba()` literal on purpose. The whole reason its predecessor needed fixing is
that a derived color was written out by hand and then drifted from what it
was derived from. Written this way it cannot drift again: move
`--color-accent-text` and the ring moves with it. It mixed from `accent-deep`
until that step was retired; at 18% the two are within a value of each other.
`color-mix()` has been Baseline since 2023.

"Fill" was the job, not an absolute ban on ink, and the same reasoning
survives with one sage: what the floor is depends on what the color is doing
and at what size. `.case-card:hover h3` is 34px sage on warm, which answers to
3:1 rather than 4.5 — it measured 4.12 under the fill step and 5.32 now, over
either. And the fill/text line, where one still has to be drawn, is drawn by
what sits *on* the fill rather than by the fill itself: a sage ground carrying
text has to clear the **text** floor against that text. Warm on `accent-text`
is 5.32 and white on it 5.82, so both are legal, and that is the whole reason
one sage is enough.

There was a `--color-accent-soft` here, documented as the accent at 10%. It
was not — it held the raw sage — and **nothing consumed it**, so it was a dead
token carrying a retired color. Deleted rather than redefined in step 3. A
wash token can come back when something actually needs one.

### Lines

| Token | Value | Use |
|---|---|---|
| `--color-tag-border` | `#e5e5e0` | The quiet hairline: tag outlines, card edges. 1.22:1 — decorative only. |
| `--color-rule` | `#d0d0c8` | The visible rule: fact-block columns, row dividers. 1.55:1 — decorative only. |

**Neither is allowed to be the only thing separating a control from its
ground.** A boundary that carries meaning needs 3:1; see §5.

### A card on a ground needs an edge a reader can see

A rounded surface whose fill differs from the ground behind it — a white card
on warm, a tea-light zone on warm, a muted-light strip on tea — is separated
from that ground by one of two things: its own fill, or a line. When the fill
is close to the ground, the line is all there is, and it has to read.

**The floor is 1.2:1**, and it is not a WCAG number and does not pretend to
be: a card edge is decorative and answers to no success criterion. 1.2 is the
level below which this site's own quiet hairline, `--color-tag-border` on
white at 1.22:1, stops being a line at all.

**The gotcha the rule exists for: a translucent rule token does not composite
against the ground.** `--rule-hairline` is charcoal at 10%, and where it is
used is what decides what it lands on:

| Drawn as | Composites over | On white, over `--color-muted-light` | On white, over `--color-warm` |
|---|---|---|---|
| `border` | The card's **own fill** — `background-clip` is `border-box`, so the card's opaque white is painted under the border area | `#e9e9e9`, **1.04:1** | `#e9e9e9`, **1.09:1** |
| The ring layer of a `box-shadow` | The **ground**, since a ring is painted outside the border box | — | **1.11:1** |

Both are under the floor, and the site drew the second of them for a day.
The cockpit's stale-hours note shipped as the first for nine days, with a
comment in the stylesheet saying `--rule-hairline` was chosen *because* it
was the card-edge token; #255 moved the cockpit's cards to `--shadow-card`,
whose keyline was the same tint drawn the second way. The number being right
on white is not the same as the token being right on a ground — the same
mistake §4 records for washes, in the other direction.

**The answer was the third row of that table, which nobody had drawn.** A
border does composite over the card's own fill — that part is right, and it
is why `--rule-hairline` may never be spent on an outer edge. But the fix is
not to abandon the tint for an opaque swatch; it is to pick the **alpha the
composite needs**. `--rule-card` is charcoal at 24%, which over a white card
paints `rgb(203,203,203)` and reads 1.48:1 on warm, 1.37 on tea-light, and
1.28 on muted-light. At 22% it lands on 1.42 / 1.31 / 1.23 — the opaque
`--color-rule`'s own row to within a hundredth, the same line by the numbers
— and 24% is a shade over it with room to spare.

So the site draws neither of the two rows above: not the 10% border and not
the ring. It draws a 24% border, and §4's ladder is free to spend the shadow
entirely on height.

**A fill that already clears 3:1 against its ground draws no edge.** A
charcoal device mockup on warm is 12.24:1; the sage panel on warm is 4.12; a
warm figure on the charcoal band is 14.02. The fill is the boundary there, and
a gray hairline on the side of a drawn phone is a line on a photograph of an
object, not a card edge. The design system page's ground swatches are out for
the same reason in reverse: their job is to show a ground's own value, and an
edge would be the page reporting a color it does not have.

**Where the count went.** `cards.mjs` named 13 surfaces on the cockpit when
it was merged and 19 site-wide. Making `--shadow-card`'s ring opaque took the
cockpit to 5; the situation's checklist panel coming out on 2026-09-21 took
it to 4; `--rule-card` and the depth ladder took it to 0. The sweep after it
took the other 14:

| Surface | Was | Now |
|---|---|---|
| `.eng3-step` | `--rule-hairline`, painting `#e9e9e9` at 1.11:1 on warm | 1.48 |
| `.glance` | `--color-tag-border`, 1.16:1 on warm | 1.48 |
| `.build-era-art` | `--color-tag-border`, 1.06:1 on tea-light | 1.61 |
| `.eng3-pull` | nothing, tea-light on white at 1.19 | 1.64 |
| `.eng3-proof-card` | nothing, warm on white at 1.09 | 1.75 |
| `.eng3-leave` + `.eng3-fit` + `.eng3-faq` | nothing, white on warm at 1.09 | 1.48 |
| 62 `bg-warm` blocks across six case studies | nothing, warm on white at 1.09 | 1.75 |

Three of those declared a border and painted it under the floor, which is
the same defect one door down; the rest drew nothing at all. **The site is at
zero**, so `cards.mjs` is a step in `checks.yml` as of 2026-09-21 — it was
merged outside the workflow in #247 precisely because it was red, and its own
header said to wire it in the day it passed.

**The case studies take the edge in `case-study/case-cards.css`**, on
`.cc-card`, `.cc-panel`, and `.cc-mini`. Until 2026-10-30 it was a Tailwind
utility in the markup, `border border-[var(--rule-card)]`, on 62 cards; the
cards kept their look when the pages moved onto the write-up template, and
the edge is the same token. None is warm-on-warm, so none of them gains a
line where there was nothing to separate.

### A figure card on a ground

**A figure card is warm on the white page and white on every tinted one.**
The figure cards are the writing rail, the Aisle journey, and the USDA
service map: a framed figure with its title inside it. Their fill is one
token, `--figure-card`, declared in `color.css` as `--color-warm`, and the
tinted grounds hand down `--color-white` in its place, where the grounds
themselves are declared (`.build-chapter.ground-warm` and
`.build-chapter.ground-tea` in `style.css`). The rule is Adam's, 2026-10-31,
from the Aisle journey sitting gray on a tea chapter: "if the currently gray
card is on some type of background like the green or the beige let's make
sure that the card is rendered white."

| The card sits on | Its fill | Off its ground |
|---|---|---|
| white (the page) | `--color-warm` | 1.09 |
| warm | `--color-white` | 1.09 |
| tea-light | `--color-white` | 1.19 |

Warm on warm is no card at all, only an edge, and warm on tea-light is two
tints side by side, neither of them the page's. White is the one fill that
reads as a card on every light ground, and every ink on it is at its best
number. A new tinted ground sets `--figure-card` the day it arrives, and a
new figure card takes `background: var(--figure-card)` rather than naming a
color, so the rule holds without anyone remembering it.

---

### The Shift's chapter colors

Since 2026-11-14 the writing is one series, The Shift, in four chapters,
and each chapter wears one hue on its landing band and on every lesson in
it. The hues began as the accents of the four chapter drawings, so by
section 6 they could not simply be sampled into the interface; they are
declared here instead, with the rows that let them carry text. They live
in `writing/shift.css` and nothing outside the series reads them.

Each hue has four roles, and a page reads them through `--shift-fill`,
`--shift-ground`, `--shift-soft`, and `--shift-ink`, set by `.shift-ch-1`
to `.shift-ch-4`:

| Chapter | fill (shapes only) | ground (24%) | soft (10%) | ink (text) |
| --- | --- | --- | --- | --- |
| 1, sage | `--shift-sage-fill` #657d60 | `--shift-sage-ground` #dae0d9 | `--shift-sage-soft` #f0f2ef | `--shift-sage-ink` #52634e |
| 2, slate | `--shift-slate-fill` #56718c | `--shift-slate-ground` #d6dde3 | `--shift-slate-soft` #eef1f4 | `--shift-slate-ink` #4a5f73 |
| 3, terracotta | `--shift-terracotta-fill` #c0714e | `--shift-terracotta-ground` #f0ddd5 | `--shift-terracotta-soft` #f9f1ed | `--shift-terracotta-ink` #85543e |
| 4, plum | `--shift-plum-fill` #7a5a78 | `--shift-plum-ground` #dfd7df | `--shift-plum-soft` #f2eef2 | `--shift-plum-ink` #6c526b |

Measured, as ink on ground:

| Chapter | ink on ground | ink on soft | ink on white | white on ink | charcoal on ground | fill on ground |
| --- | --- | --- | --- | --- | --- | --- |
| 1, sage | 4.81 | 5.73 | 6.45 | 6.45 | 11.42 | 3.36 |
| 2, slate | 4.82 | 5.83 | 6.61 | 6.61 | 11.18 | 3.70 |
| 3, terracotta | 4.80 | 5.65 | 6.30 | 6.30 | 11.68 | 2.80 |
| 4, plum | 4.88 | 5.98 | 6.87 | 6.87 | 10.89 | 4.19 |

So: text in a chapter's color is always its **ink**, on any of the three
light grounds or white; a white numeral sits on the ink, never on the fill;
and the **fill** draws shapes only: a progress segment, say, or a card's edge,
where terracotta's 2.80:1 on its ground clears the 1.2:1 an edge needs and
the 3:1 a meaningful graphic needs is never asked of it. The site's sage
link is 4.2 to 4.4:1 on a chapter ground, so a link there takes the ink.

A lesson's highlight is the chapter's ground at half strength in the essay
column, which is white, and `--color-white` at half strength in the hero's dek, which
already sits on that ground (full white until 2026-11-15, when it read as a
box cut out of the hero). One phrase is marked in each dek, in charcoal
either way.

## 3. Ink on ground

The rule is one line: **decide the ink from the ground, and check the number.**

| Ground | Primary ink | Secondary ink | Accent ink |
|---|---|---|---|
| white | `--color-charcoal` | `--color-muted-gray` | `--color-accent-text` |
| warm | `--color-charcoal` | `--color-muted-gray` | `--color-accent-text` |
| tea-light | `--color-charcoal` | `--color-muted-gray` | `--color-accent-text` |
| muted-light | `--color-charcoal` | `--color-muted-gray` | `--color-accent-text` |
| **charcoal** | `--ink-on-dark` | `--ink-on-dark-secondary` | `--color-accent-on-dark` |

The light grounds all take the same three inks, which is the whole reason they
are allowed to exist: four grounds, one ink system, nothing to remember. Only
charcoal flips, and it flips completely — the deep sage manages 2.63:1 there
and must never be used on it.

**Never put `--color-muted-gray` on charcoal.** 2.37:1. It is the most
plausible mistake in the system, because it is the right answer on all four
other grounds.

**One sage band, since 2026-11-23.** The recommendations (`.endorse-band`:
the homepage's three, and the one on each of three case studies) sit on
`--color-accent-text` as a ground, and every ink there is `--color-white`,
5.82:1, focus ring included. Nothing secondary drops to a grey or an
opacity, because nothing lighter than white clears 4.5 on sage. It is the
one place sage is a ground rather than an ink or a fill. The homepage's
three stand side by side from 1024 with space alone between them. The
vertical rule that divided them, `--rule-on-dark-strong`, came off on
2026-12-01.

### A build write-up's grounds rotate — the template

The three "How I built" pages — Door County Found, Lucy Learns, While We're
Here — put one `<section>` around each `h2`, and each of those chapters carries
its own ground. This is the pattern any new build write-up follows.

```html
<section class="case-section case-overview build-chapter ground-white">
  <div class="container case-narrow">
    <h2 id="…">…</h2>
    …
  </div>
</section>
```

The cycle down the page is **white → warm → tea-light**, repeating, with the
final chapter on **charcoal**. Two rules beat the cycle, and where they
conflict the cycle gives way:

1. **No two touching grounds are the same, and the hero and the footer count.**
   `.case-hero` is warm and `.case-footer` is warm, so chapter one is never
   warm and the last chapter is never warm. Where the cycle would collide it
   skips a step. This is why the ground is an explicit class rather than an
   `:nth-child` rule — `nth-child` cannot see the hero or the footer, and would
   set a warm chapter flush against the warm footer on any page with the wrong
   number of `h2`s. That seam does not read as a bug; it reads as the section
   having ended early, which is worse.
2. **Exactly one charcoal chapter, and it is the closing argument** — the
   section saying what the build *proves*, not what it does. It is the same
   move `.eng3-one` makes on the engagement pages, and a second one on the same
   page is worth nothing.

The three pages as they stand:

| | Chapters | Cycle |
|---|---|---|
| Door County Found | 5 | white, warm, tea, white, **charcoal** |
| Lucy Learns | 4 | white, warm, tea, **charcoal** |
| While We're Here | 7 | white, warm, tea, white, warm, tea, **charcoal** |

The rotation is only affordable because of the table above: four light grounds,
one ink system. Nothing inside a light chapter has to know which ground it
landed on. **The charcoal chapter is the whole cost**, and `style.css` pays it
in one block — `h2`/`h3`/`h4`/`p`/`li` to `--ink-on-dark`, captions to
`--ink-on-dark-secondary`, the `h2` rule and the list dash and the numbered
caption spans to `--color-accent-on-dark`. `--color-accent-deep` is *legal*
there at 3.40:1 and still unreadable as a 4px mark on a dark ground, which is
the distinction §5 draws between clearing a floor and being seen.

One thing the dark band costs that is not ink: `--device-chrome` is `#1b1d22`,
**darker than the charcoal it would sit on**, and `--shadow-device` is black,
so a phone or a laptop on that ground loses its edge in both directions at
once. The chrome color is not the fix — it is under the §6 carve-out and it is
the same object on every other page. The edge is, and it is drawn with
`--rule-on-dark-strong` (3.47:1, the control-boundary step).

The modifiers are `ground-*`, not the `is-*` this site uses elsewhere, and
that is measured rather than stylistic: `states.mjs` reads any `.is-*` class as
a script-applied state and forces it, so `is-charcoal` and the fifteen rules
hanging off it counted as **171 state rules that are not states** — nineteen on
each of the nine pages loading `style.css`. It passed, because forcing the
class applies the ground and the ink flip together. But CLAUDE.md keeps that
count as a tripwire for part of the site going quietly unmeasured, and a
tripwire inflated by a third has stopped being one. **A ground is a variant,
not a state.**

---

## 4. Alpha

Alpha is how ink and rules soften. It is not a free parameter: **each step
exists because it clears a stated threshold**, and there are five.

### Ink on dark

| Token | Alpha | Contrast on charcoal | For |
|---|---|---|---|
| `--ink-on-dark` | 1 (`--color-warm`) | 14.02 | Body and headings on a dark band |
| `--ink-on-dark-secondary` | 0.75 | 8.49 | Supporting copy, captions |
| `--ink-on-dark-muted` | 0.55 | 5.24 | The quietest text allowed. Still clears 4.5:1 at any size. |
| `--rule-on-dark` | 0.14 | 1.52 | Dividers and hairlines. Decorative only. |
| `--rule-on-dark-strong` | 0.40 | 3.47 | The boundary of a control. Clears 3:1. |

`--rule-on-dark-strong` is 0.40 rather than the 0.35 that clears 3:1 on
charcoal alone. The one control it exists for — the lightbox close button —
carries its own 6% fill, so the border is adjacent to two grounds and has to
clear 3:1 against **both**. 0.38 is the minimum that does; 0.40 leaves
headroom: 3.79 outside the button, 3.18 inside. A boundary is only a boundary
against what is on each side of it.

It is also the left rule of a fact cell on a charcoal chapter
(`.build-facts` under `.build-chapter.ground-charcoal`), which is a divider by
this table's own wording and not a control. The first step was drawn there
first and read as present but quiet; the report on the same strip on a light
ground was that its lines could not be seen at all (`--color-tag-border` is
1.06:1 on tea-light). A rule a reader is meant to find is spent at the strong
step, which also clears 3:1; a hairline nobody needs to find stays at the first.

Below 0.55 is not text.

### Wash on dark

Ink and rules were not the whole story. Collapsing the alphas turned up three
background values — 0.045, 0.06, 0.075 — that are neither: they are a
**surface tint**, a card or control filled slightly lighter than the band it
sits on. That had no token, so it has one now, in two steps because a hover
has to be visibly different from a rest.

| Token | Alpha | For |
|---|---|---|
| `--wash-on-dark` | 0.06 | Card and control fill on a dark band |
| `--wash-on-dark-hover` | 0.12 | Its hover |
| `--wash-on-light-hover` | `--color-charcoal` at 6% | The same idea on a light ground |

A wash is not a rule and must not borrow a rule's token. Step 2 made exactly
that mistake — it set a hover **background** to `--rule-on-dark` because the
number happened to be right — and step 4 corrected it. The number being right
is not the same as the token being right; the next person to change
`--rule-on-dark` would have moved a background with it.

### Tint on light

| Token | Value | For |
|---|---|---|
| `--rule-hairline` | `--color-charcoal` at 10% | Card edges, table rules |
| `--rule-strong` | `--color-charcoal` at 16% | A divider that has to read as a divider |

### Rings

| Token | Value | For |
|---|---|---|
| `--color-accent-ring` | `--color-accent-deep` at 18% | Focus and hover rings on a light ground |
| `--color-accent-ring-on-dark` | `--color-accent-on-dark` at 22% | The same, on charcoal |

Different percentages on purpose: different base color, different ground, and
the pair is tuned to look equal rather than to share a number.

### Elevation

Named by **what is lifting**, not by how far. Nine tokens, each built on
literal `rgba(0, 0, 0, …)` — black is not a token here (§2).

**Four of them are a ladder, and not one of them draws an edge.** That
separation is the whole of this section. A card on a light ground needs two
things and they are not the same thing:

- a **boundary**, because white on `--color-warm` is 1.13:1 and the fill will
  not do it. That is a line, and it is `--rule-card` — see Lines, above.
- a **height**, because a screen with four surfaces on it has to say which
  one is in front. That is a shadow, and it is one of these.

Every previous arrangement made one property do both and lost on the other,
twice in two days:

| | The boundary | What went wrong |
|---|---|---|
| An opaque keyline in the shadow's first layer | `--color-rule`, 1.42:1 on warm | It read. But it is a gray-tan at full strength drawn all the way round, the same weight down a card's side as across its top: it says "bounded" where the thing worth saying is "on top of" |
| No line, an **ambient** shadow layer at offset 0 | 1.26:1 at a card's side, measured | Also read — an edge made of blur is still an edge. But it *fades*, and at a 3px blur it took **3.5 CSS pixels** to do it, which is haze rather than a boundary. Tightening it to 1px got the fade to 1.0px at 34% alpha, by which point it is a line drawn the least direct way available |

So the two jobs take two properties, and every rung is a **tucked drop** — a
negative spread against its blur, so the shadow sits under the card and
reaches the page below it rather than haloing past the line the border just
drew. Nothing soft crosses the boundary. That is why it reads crisp.

What changes from rung to rung is the offset and the reach — **not the alpha
and not the edge.** A card further off the page is not a card with a heavier
line.

| Rung | Token | For |
|---|---|---|
| 1 | `--shadow-zone` | A tinted region lifted off the page: the cockpit's recommendation panel and status line, the homepage's prototype card |
| 2 | `--shadow-card` | A card at rest, on the page or on a zone |
| 3 | `--shadow-card-raised` | The one card on a screen that is asking to be acted on |
| 4 | `--shadow-popover` | Floating UI on a light page |

And five that are not on the ladder, because they lift a specific object
rather than a surface in a layout:

| Token | For |
|---|---|
| `--shadow-resting` | A bar or rail sitting on the page: nav, progress rail, step card |
| `--shadow-media` | A framed image or figure: keyline, contact shadow, tucked drop |
| `--shadow-device` | A screen mockup lifted off the page — contact shadow plus soft drop |
| `--shadow-lightbox` | A photo over the scrim |
| `--shadow-lift` / `--shadow-lift-sm` | A work-card thumbnail on hover, and the same on the compact grid |

They live in `shell.css`, with radius and easing. That is a taxonomy
compromise made on purpose: a shadow is a physical property that happens to
be drawn in color, so it does not belong in `color.css` — but `site-nav.css`
needs one and the case studies' inline styles need two, and neither can see
`style.css`. **The rule that decides where a token lives is reach, not
taxonomy.** Putting elevation in `style.css` and then using it from
`site-nav.css` is precisely the mistake the type work shipped, and it would
have broken on the same six pages. *(This paragraph said `color.css` for two
revisions after the tokens had moved. §7's ledger records the move and this
sentence did not follow it.)*

**A keyline is not an elevation.** `box-shadow: 0 0 0 1px …` and its `inset`
form draw a border, not a lift, and they take a rule token — never a
`--shadow-*`. **No rung of the ladder carries one**, which is what makes the
pairing safe: the consumer draws the border, the token draws the drop, and a
1px border beside a 1px ring never happens because there is no ring.
`--shadow-media` and `--shadow-device` still carry their own keylines,
because the objects they lift are pictures with no border of their own.

**A blur is not an edge — and the interesting part is that it *can* be.**
`--shadow-media` was one soft halo, `0 8px 24px` at 8%, and on the drawings
it had nothing to work with: their putty-cream ground is 1.05:1 against white
and closer still against warm, so the blur was the only thing saying where
the picture stopped, and the figure read as a smudge.

That sentence held for three revisions and it is *half* wrong, which is worth
recording rather than quietly deleting. What fails as an edge is a blur that
is **offset**, or **spread inward**, or both — and every shadow on this page
was one or the other, so nothing here had ever tested the other case. A blur
at offset 0 and spread 0 does not halo out on every side; it sits on every
side, which is what an edge is, and measured on the cockpit it cleared the
floor comfortably. **It was tried, it worked, and it was rejected anyway**,
because clearing a contrast floor is not the same as looking like a
boundary: the thing a reader calls a crisp edge is one where the transition
takes about a pixel, and a blur wide enough to be comfortable is three or
four. The keyline was never the only way to buy an edge, but it was the
right shape of one.

**And an opaque line is not automatically the crisper of the two.** The
`--color-rule` keyline measured 1.55:1 and took **4.5 pixels** to fade,
because the soft drop underneath it carried on past where the line stopped —
an opaque mark with a haze around it. Crispness is a property of the whole
shadow, not of the line at the top of it, and the current arrangement is
crisp because the drops are tucked, not because the border is opaque. It is
not: it is a 24% tint.

**Rung 1 is a zone, not a card, and the distinction is load-bearing.** A zone
is painted a ground rather than white — tea-light on warm is 1.09:1 — and it
takes the shallowest drop, because a region is a tray rather than something
you pick up. It takes the same `--rule-card` as everything else, and gets a
*stronger* edge out of it for free: the border composites over the zone's own
tint rather than over white, so a tea-light panel's edge paints
`rgb(185,189,183)` and reads 1.74:1 on warm, where a white card's paints
`rgb(203,203,203)` and reads 1.48. One token, two numbers, both correct —
which is the argument for a tint over an opaque swatch, made by arithmetic
instead of by taste.

`--shadow-card-raised` is the second resting height, and it is not a hover. A
screen that has one card it wants acted on and three it wants consulted can
say so with distance instead of with a heavier line; the dispatch cockpit is
the case, where one white surface carries the Assign button and the rest
carry evidence.

**What `cards.mjs` says about all this.** With the ladder and `--rule-card`
together, the cockpit passes it for the first time — 4 named surfaces to 0,
and site-wide 19 to 14, the five closed being `.ck-lead` and `.ck-status` in
both their grounds and the homepage's prototype panel. The sweep that
followed took the other 14 onto the same token, so the site is at zero and
the check is a step in `checks.yml`; the table under Lines has the per-surface
numbers.

*(The shadow-only pass would have taken the same count the other way, to 25,
because `cards.mjs` reads an edge off a border or a zero-**blur** ring and an
ambient layer is neither. That is a real blind spot in the instrument and
worth widening on its own one day. It is not why the ambient was dropped —
the 3.5 pixels of fade were.)*

### What this section used to say

That `--shadow-sm` and `--shadow-card` were the only two shadows, and that a
new elevation meant a new token. Neither half held up. There were **19
hand-written `box-shadow` values**, and the two tokens were barely the point:
`--shadow-sm` had **no consumers at all** and `--shadow-card` only three, all
of them on the reference page's own chrome. The site's shadows were, in
practice, entirely hand-written.

Five of them were the same lifted-screen idea written five ways —
`.build-hero-img`, `.build-phone`, `.mini-phone`, `.product-shot`, and the case
studies' hero image — drifting a little in offset and alpha each time. And
four different near-blacks were in use as shadow bases (`#000`, `#111111`,
`#1b1d1a`, `#252525`), which differ by less than a shadow at 8% opacity can
show.

---

## 5. Contrast, as a floor

Every combination on this page has been measured, and the numbers are in the
tables rather than in a claim. The floors:

- **4.5:1** for text below 24px, which is nearly all of it.
- **3:1** for text at 24px and above, and for the boundary of any control — a
  button edge, an input outline, a focus ring. That is WCAG 1.4.11, and it is
  the one people forget, because a border looks fine long before it is legible.
- **No floor** for decoration that carries no information: a wash behind a
  card, a hairline between two rows that are already separated by space.

**"Decorative" is a claim about the design, not an excuse.** If removing the
line would lose information, it is not decorative.

### Text over imagery is measured in pixels, not in tokens

A color token tells you nothing about text sitting on a photograph. Neither
does the computed style: a scrim is a `background-image`, so `backgroundColor`
reports `transparent`, an audit that walks up the tree finds the page ground
instead, and the reading it produces is fiction. The hero portrait's caption
audits as white-on-white, 1:1, which is not a failure — it is a measurement of
the wrong thing.

The only honest method is to render the page, hide the glyphs, screenshot the
box they occupied, and take the ratio against the **lightest pixel** in it,
because that is where white type is weakest.

Measured that way against the still illustration, at 390, 768, and 1440px, the
caption's worst single pixel was 4.47:1 and its mean about 16:1. It cleared the
floor by 0.03.

**Then the portrait became a ten-second loop, and 0.03 was not enough margin to
survive it.** A still has one lightest pixel; a loop has one per frame, and the
brightest frame of this clip puts a lit wall behind the desk at 246,235,221
under the name's top edge. Re-measured across ten frames of the loop, the worst
pixel was **4.01:1 at 1440 and 3.81:1 at 390** — a real AA failure that nothing
in the repository could see, because `resting.mjs` reports this caption as
unmeasurable and the number above said it had already been checked.

The scrim's 62% stop has moved from 34% of the box to 50%, which is past the
44-47% the name's glyphs reach, and the 24% stop from 66% to 74% so the fade
does not become a step. Re-measured the same way: **6.13:1 at 1440 and 6.14:1
at 390** for the name, 6.43 and 6.50 for the line under it.

So: **any ink over a photograph needs a scrim, and the scrim needs a
measurement.** A gradient that looks sufficient at one crop is a different
gradient over a different photograph — and a measurement of a still is not a
measurement of a video.

**`resting.mjs` now does this, so the number above is no longer the only copy.**
The method in this section — render, hide the glyphs, screenshot the box, take
the worst pixel — used to be something a person did by hand and then wrote down
here, which is exactly how it went stale: the document was the only record, and
documents do not re-run. The check tags anything computed style cannot reach,
screenshots the box with the glyphs made transparent, and reports the worst
single pixel at the three widths this section names. Where a video is behind the
text it seeks through eight points of the clip, because a still has one lightest
pixel and a loop has one per frame. It lists them separately behind a flag of
their own, since they are the numbers no other check can produce and the ones a
reader is most entitled to be skeptical of.

Two things it will not do, both deliberate. It will not report a ratio for text
over a video it could not decode: Playwright's bundled Chromium has no H.264, so
it renders the poster, and the poster measures 7.04:1 where the clip measures
5.78:1 — a pass, of the wrong thing. It says `no codec for it` instead, and the
run needs a browser that has one to answer at all. And it will not average: the
caption's mean is about 16:1 while its worst pixel fails, because most of the box
is dark hair.

Re-measure when the picture underneath changes, not only when the color on top
does — and now something re-measures for you.

---

## 6. Artwork is not interface

The flight-story scene, the engagement illustrations, the product screenshots,
and the book cover carry colors this palette does not name and should not:
terracotta `#c0714e`, slate `#56718c`, the device chrome `#1b1d22`, and the
scene's own accents. That is correct. An illustration is allowed its own
palette, and the README's style spec governs it.

Two rules keep the boundary from blurring:

1. **An artwork color never styles an interface element.** No terracotta
   buttons, no slate links. Slate crossed twice, on purpose and by the
   rule below: it is `--color-slate` in §2 with a measured row, spent on
   one line, and once more on one card's ground as `--color-slate-light`,
   retired 2026-10-27 for the neutral `--color-gray-light`, itself retired
   2026-10-31 for `--color-warm`.
2. **An interface color never gets sampled out of an artwork.** If a new UI
   color is needed, it goes in §2 with a measured contrast row, or it does
   not exist.

The one exception already in the code was `--color-caution` `#d98e6a`, the
engagement pages' caution icon. It is semantic, it is interface, and it needs
naming — but it is icon-only line art at 1.2px, so it is held to 3:1, not 4.5.
Since 2026-09-11 it has two siblings that do clear 4.5 on the light grounds,
`--color-caution-text` and `--color-caution-light`; §2, Status, has the rows.

### A token that was never defined

`site-nav.css` referenced `var(--color-accent, #556B51)` five times. **There
is no `--color-accent`** — the token is `--color-accent-deep` — so all five
had always resolved through the literal fallback. It rendered correctly,
because the fallback is the right color, which is exactly why nobody noticed:
the shared header's accent looked right and was not connected to the palette
at all. Change `--color-accent-deep` and the header would not have followed.

Fixed in step 7, along with the other literal fallbacks in that file. They
were written so the header "holds up without style.css present", which was
true and is now unnecessary: `color.css` is on all fifteen pages, so a color
token always resolves.

**The four non-color fallbacks are gone too**, in step 8. `--nav-height`,
`--ease`, and `--container-max` moved to `shell.css` and `--font-sans` to
`type.css`, so `site-nav.css` no longer has a single `var()` fallback: every
token it names is on every page that loads it. They happened to match, so
nothing looked wrong — but change `--nav-height` and the shared header would
have been one height on nine pages and another on six. That is the shape of
the bug the type work shipped, held off by a fallback rather than by an
architecture.

### Two more sets that are outside the palette on purpose

**The story section's four grounds.** `#eaeee2`, `#d7e1c6`, `#c4d5d2`,
`#ded7ca` — a pale green, a light sage, a muted blue-green, and a warm greige,
which the section drifts through as you scroll. They are an *environment*, not
chrome: a designed sequence with its own rationale, written in `style.css`
next to the rule that uses them. Snapping them onto the palette would flatten
the effect into one ground, which is the opposite of the point. They stay
literal, scoped to `.story[data-active]`, and they are the reason §2 says
*interface* color rather than *every* color.

**The device chrome.** `#1b1d22`, the shell behind every phone mockup on the
site. It is a rendering of a physical object, so it belongs with the artwork
by the same rule.

It used to be the bezel behind the engagement mockups only, while the other
three frames took `--color-charcoal` — the same idea written two ways, and
this section had already said which way was right. All four now take the
chrome, through a `--device-chrome` named in `style.css` beside `--bezel`
rather than here: naming it in `color.css` would make it palette, which is
precisely what this section says it is not.

The two are 1.10:1 apart, which is why it went unnoticed for so long. That
closeness is not an argument for collapsing them. A shade darker and a few
degrees cooler than the charcoal is what lets a phone shell read as a molded
object next to charcoal type on the same page, and `--color-charcoal` goes
back to meaning ink.

**The deploy console's own system** was a set here from 2026-09-28 until
2026-10-23: the screen inside `prototype/deploy-console.html`'s device frame
followed a refreshed platform dashboard rather than this palette, declared
once as `--rd-*` on `.dc` and styling nothing outside the console. It went
with the console, and the rule it illustrated stands: the site's inks stop
at the bezel, so a working product on the page is artwork to the page
around it, as a screenshot of one is.

**The Agent Review loop's rail.** Since 2026-10-06 the six steps of the
loop on `lab/agent-review.html` sit under one drawing in code, a line the
change travels along, in place of six drawings. It is artwork by this
section's rule, and its colours are the drawings' rather than the
interface's: the palette's sage, inks, and lines, plus butter yellow
`#f0df7c` and dusty rose `#d9a3b4`, the two accents the README's style spec
already allows the drawings. They are `--rl-butter` and `--rl-rose`,
declared on `.ar-rail` in `lab/agent-review.css` and nowhere else, with the
drawing's other fills mixed from them and from the sage there, and each
holds one meaning: rose where a person has to read what the checks could
not, yellow where what they read became part of the system, spent once.
Neither carries text, and neither styles anything outside the figure.

**Relay's own palette.** Since 2026-11-18 the Relay screens on
`lab/agent-review.html` wear the made-up product's colors, where they had
borrowed the site's sage and tea and so sat on the tea ground in the page's
own background. They are the prototype's frozen product tokens, to the
digit (agent-review `src/tokens/tokens.css`): `--relay-accent` `#2f5fd6`
for a checked box, with `--relay-accent-subtle` `#e9effc` under the
selection bar; `--relay-success` `#1f7a3f` on `--relay-success-subtle`
`#e6f4ea` for an Active badge; `--relay-danger` `#b42318` for the Archive
button's edge and words on `--relay-surface`; and the product's cool
neutrals for its text, borders, and dividers. They are declared on
`.arc-device` and `.ship-list` in `lab/relay-screen.css` and nowhere else,
and style nothing outside a Relay screen. The window's frame and the
"Press this" marker stay the site's.

**The prototype's hand-built gray, in "Every action is a button. Except
cancel."** From 2026-10-21 the top of the Agent Review case study, and from
the morning of 2026-10-26 the homepage's lab card, drew the billing run's
problem in code: two actions from its billing settings, "Change plan" as a
button and "Cancel subscription" as the link the old billing app built by
hand, small and gray. That gray was the product's, `#6a6a76`, declared as
`--quiet-cancel-ink` on `.quiet-cancel` in `quiet-cancel.css` and used
nowhere else: a picture of a product's colour, by this section's rule. **It
left on the evening of 2026-10-26** with the figure and its stylesheet,
when the card and the case study's opener moved to the archiving story the
prototype and its pictures follow; the card's picture is the prototype's
own capture now, so it carries no declared artwork colour. Before that
figure was "Same red. Different meaning.", the product's red, `#b42318`,
declared on `.same-red` in `style.css`; both went with the prototype's
change of decision.

**Faunaform's day, on its build write-up.** Since 2026-10-20
`case-study/faunaform.html` opens on the studio's own hero, "One day of
light", ported from the shop theme into `case-study/faunaform-day.css`: seven
skies, each hour's sun on one arc, the scenes on one horizon. Its colours
are the prints' inks, so they are artwork by this section's rule. Each hour
has a sky, a sun, and a light ink, declared on `.ffd` only as
`--ffd-<animal>-sky`, `-sun`, and `-light` (the owl's sky `#475687` through
the hare's `#455284`; the file's header lists all twenty), with the paper
`--ffd-paper` `#fbfaf7`. None of them carries text: the hours and the
animals' names are set under the skies on the page's white, in the site's
own inks, and the wordmark over the skies is an image. The one control on
the figure, its pause button, is an icon on a scrim disc that clears 13.6:1
on the darkest sky and 6.2:1 on white.

---

## 7. What the code does today

An audit of `style.css`, `site-nav.css`, `ds.css`, `case-motion.css`, and all
fifteen pages, run before this document was written.

> **Stale as written; kept for the shape of the problem.** The counts below
> were taken before steps 2-6 and before the case-study stylesheet was
> tokenized, and they also counted the hand-drawn SVG artwork that section 6
> exempts. Measured today, excluding what section 6 says to exclude,
> **2,039 color uses go through a token and 160 do not — 93%, not 21%.** The
> literals that remain are the palette's own definitions in `color.css`, the
> generated Tailwind file, 25 in the design-system specimens, and one
> deliberate `rgba()` in `case-study-base.css` that is explained where it sits.

### Eighty distinct color values against eleven tokens

**26 distinct hex colors and 54 distinct `rgb()`/`rgba()` values.** The
palette names eleven of them.

### The tokens exist and are bypassed

This is the opposite of what the type audit found. Typography had no tokens at
all; color has had them all along and does not use them.

- **867 occurrences** of a value that a token already names, written as a
  literal instead: `#252525` 395 times, `#556b51` 278, `#f5f5f0` 69,
  `#ffffff` 38, `#5c5f5c` 35, `#e5e5e0` 30.
- **224 `var(--color-*)` references** across the same files.

So **21% of color uses go through a token and 79% do not.** A palette change
today means a find-and-replace across fifteen files, which is exactly the
position the type scale was in before `type.css`.

The last of these to be caught was the one that also failed a floor: a chart
caption in the USDA study on Tailwind's own `text-gray-500`, 4.42:1 against
4.5. It now takes `text-muted-gray`, which is `--color-muted-gray` and 5.91:1
on the warm ground. Fifteen uses of `text-gray-700` remained in two case
studies until 2026-09-05; at 9.42:1 they cleared the floor comfortably, so
they were a tokenization debt rather than an accessibility one — a cool gray
in a warm-neutral palette, not an illegible one. They take `text-charcoal`
now, for a reason the ratio does not show: every one was a bulleted list
sitting between charcoal paragraphs, and a list a shade lighter than the
prose around it reads as less important, not as a different color. The same
day, the homepage's two paragraphs in `--color-muted-gray` — the hero's
promise line and the identity shelf's intro — went to charcoal for the same
reason. The rule that came out of it: a sentence a reader is meant to take
in is primary ink on every light ground; the secondary gray is for captions,
labels, stats, and the read-time line.

### A retired color that never left — finished in step 3

The reference said a single darker sage replaced a raw-plus-deep pair, and
that two colors left the palette. The raw sage was still here:
`rgba(109, 135, 104, …)` appeared **9 times**, and `--color-accent-soft` — a
token, in the palette — was defined as `rgba(109, 135, 104, 0.10)`. The
retirement had been documented but not finished.

Eight of the nine were one thing wearing two hats: the focus ring behind the
email popover's input, duplicated inline across seven pages, and the hovering
cursor ring in `site-nav.css`. Both now take `--color-accent-ring`.

The ninth was the token itself, and it turned out to have **no consumers at
all** — the last formal trace of the retired color was a dead token. Deleting
it was more honest than redefining it.

The swap darkens both rings slightly, since the deep sage is darker than the
raw one: an RGB distance of 7.8 out of 255 on the composite, about 3%, behind
a solid `#556b51` border in the one case and under a cursor in the other. It
also very marginally *improves* the ring, because darker is more visible on a
light ground.

### Two accessibility failures, both in the lightbox

1. **`.ah-lightbox-hint` fails AA.** 11px text at `rgba(245,245,240,0.42)`,
   which measures **3.58:1** on the lightbox ground where 4.5:1 is required.
   It is the text that tells a phone user the picture can be zoomed and
   panned, so it is the opposite of decorative. Alpha 0.47 would clear it;
   `--ink-on-dark-muted` at 0.55 clears it with room.
2. **`.ah-lightbox-close` fails 1.4.11.** A 42px control whose only boundary
   is a 1px border at `rgba(245,245,240,0.22)` — **1.93:1** against a required
   3:1. `--rule-on-dark-strong` at 0.40 clears it on both sides.

Both fixed in step 2. Fixing the second turned up a third thing: the button's
*hover* border was already 0.4, so raising the resting state to meet the
contrast floor would have silently flattened the hover into no change at all.
It steps up to 0.55 instead, and the state stays visible.

### Fourteen alphas on one color — collapsed in step 4

`--color-warm` was written with fourteen distinct alpha values: 0.045, 0.06,
0.075, 0.12, 0.14, 0.22, 0.4, 0.42, 0.5, 0.66, 0.68, 0.72, 0.75, 0.85. Six
landed under 2:1 doing the same decorative job as each other; five landed
above 4.5:1 doing the same text job.

They are now seven tokens — three ink steps, two rules, two washes — and the
sorting was almost entirely mechanical once each use was read as a role rather
than a number. Text went to `--ink-on-dark-secondary` (0.66, 0.68, 0.72, 0.75,
0.85 all become 0.75) or `--ink-on-dark-muted` (0.5 becomes 0.55); borders to
`--rule-on-dark` (0.12 becomes 0.14); backgrounds to the new wash steps (0.045
becomes 0.06, 0.075 becomes 0.12).

**39 elements changed color**, and every one of them still passes AA:

| Was | Now | On | Elements |
|---|---|---|---|
| 0.68 | 0.75 | 8.49:1 | 23 |
| 0.85 | 0.75 | 8.49:1 | 4 |
| 0.72 | 0.75 | 8.49:1 | 1 |
| 0.5 | 0.55 | 5.26:1 | 1 |
| 0.045 | 0.06 | wash, decorative | 5 |
| 0.12 | 0.14 | rule, decorative | 5 |

Only one moves *down*: the engagement-page dek, from 0.85 to 0.75. It is
supporting copy on a dark band, which is what `--ink-on-dark-secondary` is
for, and it sits at 8.49:1 either way.

The engagement card is worth a line because two things moved at once — its
text went up and its ground went lighter. Net, the text got **better**: 6.60:1
before, 7.40:1 after.

`--color-charcoal`'s six alphas went the same way: borders to `--rule-hairline`
and `--rule-strong`, the one background to `--wash-on-light-hover`. Its
remaining two (0.07, 0.08) are shadows, which is a different axis; see §4.

Pure black's eleven alphas are all shadows, and are step 5's problem.

### Six near-blacks — four of them gone

`#252525`, `#000000`, `#141412`, `#1b1d1a`, `#111111`, `#10110f` were all in
use as base colors. `#1b1d1a`, `#111111`, and the shadow uses of `#252525`
were shadow bases and went to `--color-black` in step 5, which is the one
place a pure black belongs. `#141412` and `#10110f` remain: both are scrims —
the lightbox backdrop and the hero caption veil — and they are step 6's.

### Near-duplicates of tokens — snapped in step 6

`#fafafa` was white — the recessed fill on the email popover's input, 1.04:1
from the popover behind it and delimited by its own border anyway. `#cccccc`
was `--color-rule`, doing the same divider job as `#d0d0c8` seventeen times.
`#22241f` was charcoal, and it was the engagement pages' dark hero band.

Two things the first pass got wrong, both from ranking candidates by
**luminance** instead of by actual color distance. `#eaeee2` is not
tea-light: it is one of the story section's four grounds (§6). And `#56718c`
came up as a near-match for the sage `#5d7559` — a slate blue and a green,
identical in lightness and nothing alike. Distance in RGB sorted both
correctly. Luminance answers "how light is it", which is the right question
for contrast and the wrong one for "is this the same color".

### The Tailwind color list is copied six times

Each case study's `tailwind.config` declares the same seven colors inline —
42 hardcoded copies — and two of them, `charcoal` and `dark`, are the same
value under two names. The pages then bypass even that: `text-[#252525]`
appears 101 times and `text-[#556B51]` 37.

### Two tokens that differ only in the second decimal

`--color-tag-border` `#e5e5e0` and `--color-muted-light` `#e5e5dd` are 1.01:1
apart. One is a border and one is a ground, so the names are doing real work —
but nothing would break if they were one value, and the reference's own
"retire, do not accumulate" rule points at pairs exactly like this.

---

## 8. Applying this

In order, and the order matters more than it did for type, because of what
step 6 of that work taught: **a token is only safe to use in a stylesheet if
every page that loads that stylesheet also loads the tokens.** Tokenizing a
shared sheet before the tokens are everywhere shipped a live regression last
time. So the extraction comes first here, not sixth.

1. ~~**Extract `color.css` and complete the palette.**~~ **Done.** The palette
   moved out of `style.css` into its own file alongside `type.css`, and all
   fifteen pages load it — the six case studies included, so the tokens are
   already everywhere before anything consumes them. The tokens §2 and §4 name
   are added. Verified additive: **0 of 34,867 computed color values changed**
   across the fifteen pages.
2. ~~**Fix the two accessibility failures.**~~ **Done.** `.ah-lightbox-hint`
   goes to `--ink-on-dark-muted` (3.62:1 → 5.13:1); `.ah-lightbox-close` to
   `--rule-on-dark-strong` (1.93:1 → 3.79 outside / 3.18 inside), with its
   hover state raised so it stays a state.
3. ~~**Finish retiring the raw sage.**~~ **Done.** The eight live uses take
   `--color-accent-ring`, derived with `color-mix()` so it cannot drift from
   the accent again; the ninth — `--color-accent-soft` — turned out to have no
   consumers and was deleted. **No raw sage remains in any file.**
4. ~~**Collapse the alpha scales.**~~ **Done.** Warm's fourteen alphas and
   charcoal's six are now seven tokens; 39 elements changed and all still pass
   AA. Applying it turned up two things: washes are a role that had no token,
   and this document's claim that two shadows cover the site was wrong (§4).
5. ~~**Build the elevation scale.**~~ **Done.** Eight tokens named by what is
   lifting. 15 distinct rendered shadow values became 9; 49 of the 119
   shadowed elements changed, none of them by more than a degree except the
   engagement phone, which swapped a soft ambient drop for a contact-plus-drop
   and is barely distinguishable at size. `--shadow-sm` was deleted — no
   consumers. Elevation went into `color.css`, for reach rather than taxonomy;
   see §4.
6. ~~**Snap the near-duplicates.**~~ **Done.** `#cccccc` to `--color-rule`,
   `#fafafa` to `--color-white`, `#22241f` to `--color-charcoal`, and the two
   scrim near-blacks to one `--color-scrim`. The three tokens step 1 added and
   never wired — `--color-rule`, `--color-accent-hover`, `--color-caution` —
   have consumers now. `--color-black` was deleted: it had none, and black is
   not a decision a token can usefully hold. **Every off-palette value left in
   live CSS is a documented exception** (§6).
7. ~~**Replace the literals with `var()` in Regime A.**~~ **Done**, and the
   step's own description was wrong: the bulk of the 867 is not in Regime A.
   It is **319 SVG attributes inside `aria-hidden` illustration scenes**,
   which §6 exempts, plus **486 in the Tailwind case studies**, which is step
   8. Regime A had about 30 live CSS literals, and steps 1–6 had already taken
   most of the rest as they went. Zero visual change.
8. ~~**Bring Regime B on.**~~ **Done.** Each `tailwind.config`'s `colors`
   reads `var(--color-*)`, the way `fontSize` already reads the type scale.
   **510 utility replacements, and zero rendered colors changed.** All 138
   `text-[#…]` arbitrary values are gone, along with the `dark`/`charcoal`
   alias — `text-dark` said nothing, and its 263 uses now say `text-charcoal`.
   `site-nav.css` has **no `var()` fallbacks left**, because there is no longer
   a token it cannot reach.

### A note on measuring this

Step 1 should change nothing, and proving that meant reading `color`,
`background-color`, `border-color`, `outline-color`, `fill`, and `stroke` off
every element on every page — 34,867 values — before and after.

Four came back different, all on one element. It turned out to be
`.story-progress-num`, which sits inside the story section's scroll-driven
color transition and reports a different value run to run **on identical
code**: three runs gave `rgb(88,101,86)` and one gave `rgb(89,100,88)`. An
element that is mid-animation by design has no stable computed color, and a
before/after diff will always show it. Check stability on unchanged code
before believing a one-element diff.

Step 3 added a second lesson about the same harness. Diffing by element index
only works if the DOM is identical on both sides, and comparing step 3 against
a baseline captured before step 2's *documentation* edits reported **1454
changes** — every one on the reference page, which had gained three table rows
and shifted every index after them. The signature is unmistakable once seen:
colors swapping between two values in near-equal counts, 74 one way and 73
the other. Re-captured against the right baseline, step 3 changed four values,
and they were the animating element again.

Both of the real changes are interaction states — a focus ring and a hover
ring — which a resting-state snapshot cannot see at all. Those were verified
directly instead, by opening the popover, focusing the input, and waiting for
the transition to settle. Reading it too early returns the transition's start
value and looks exactly like a broken rule.

### Where the tokens live

Three files, all loaded by all fifteen pages, and the split is **scope, not
taxonomy**:

| File | Holds |
|---|---|
| `type.css` | The type scale, the four ramps, leading, tracking, weights, and the two families |
| `color.css` | The palette, the alpha steps, the rings, the scrim |
| `shell.css` | The frame: nav height, container width, radii, easing, elevation |

`style.css` holds no shared token at all. It is loaded by fifty-one pages,
and the token files are loaded by all fifty-one: since 2026-10-30 they are
the same pages. The fifty-second, the Design Workbench application, carries its
own tokens (`--wb-*`, and `--al-*` for the product inside it) and loads neither. Until that day six
case studies ran on a built Tailwind stylesheet instead, so anything defined in
`style.css` was invisible to them. That single fact caused three
separate bugs across this work and the type work before it: a regression that
shipped for two commits, an undefined `--color-accent` that had never
resolved, and four fallbacks quietly holding the shared header together. It is
the rule that mattered most, and it no longer has a regime to split: a token
still belongs in the token files, but nothing is out of `style.css`'s reach.

Elevation sat in `color.css` for two steps because it needed the reach and
there was nowhere better. `shell.css` is that somewhere, so the compromise is
undone rather than left standing.

---

## 9. Rules of thumb

1. Decide the ink from the **ground**, and check the number.
2. Every color is a token. If the color you want is not in §2, you want a
   color that is.
3. Never hand-write `rgba()`. Use an alpha step from §4.
4. `--color-muted-gray` is never used on charcoal. 2.37:1.
5. `--color-accent-text` is never used on charcoal. 2.63:1. And
   `--color-accent-deep` carries small text nowhere: it clears 4.5:1 only on
   white, by a hundredth. Large text is fine — 3:1 is the floor there.
6. A control's boundary needs 3:1, not "looks fine".
7. Decoration is a claim about the design. If removing it loses information,
   it is not decoration.
8. Artwork keeps its own palette and never lends a color to the interface.
9. Two tokens that differ only where a rule forced them apart are one token
   and a bug in the rule.
10. A figure card is warm on white and white on any tinted ground. Its fill
    is `--figure-card`, never a color named on the card.
11. Update this file in the same commit as the code. A palette that ships
    later is fiction.
