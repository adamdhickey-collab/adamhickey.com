#!/usr/bin/env node
/* The share cards: one 1200x630 JPEG per page, rendered from the site's own
 * type and color rather than drawn by hand.
 *
 * WHY. Every page carried the homepage's card, so a case study shared on
 * LinkedIn or pasted into a chat showed the practice's headline instead of
 * its own. A card that names the page and shows its work is the difference
 * between a link and a link somebody opens. Every page gets a card from the
 * registry below, at img/og/<slug>.jpg, and its og:image and Article image
 * point there. The homepage's is index.jpg; until 2026-09-17 it kept a card
 * drawn by hand, img/og-card.jpg, and a card nothing renders is a card
 * nothing keeps in step: it still named the independent practice.
 *
 * HOW. Each card is a small HTML document -- the site's fonts, its warm
 * ground, charcoal serif title, sage eyebrow, the wordmark row at the foot --
 * screenshotted by the same Chrome the checks use. A case study's card frames
 * the page's first screen on the right; an engagement's card sits on the
 * engagement's own hero illustration, which is drawn with an empty wall on
 * the left for exactly this reason. A card with `full` is that drawing alone,
 * edge to edge, with no type: for a picture that already asks its question.
 * Re-run it when a title or a hero changes,
 * and bump the og:image path's ?v= if the bytes change, because a scraper
 * caches the old card by URL.
 *
 *   node scripts/og.mjs               render every card
 *   node scripts/og.mjs product       render the cards whose slug matches
 */
import fs from 'node:fs';
import path from 'node:path';
import { findChrome, loadChromium, serve } from './lib/harness.mjs';

const root = process.cwd();
const only = process.argv.slice(2);

/* slug -> what the card says and shows. The title is the page's name as its
   h1 says it, not its <title>: since #32 the <title> is written in the words
   a buyer searches ("Enterprise Design System Consultant"), and the card is
   what a person sees in a feed, where the page's own name is the thing to
   recognize. Keep it in step with the h1 by hand. */
const CARDS = {
  /* The homepage. Its card is the hero as the page says it: the eyebrow as
     the kicker, the h1 as the title, the page's own first screen on the
     right. The design system page, which has no card of its own, points at
     this one too. It replaced img/og-card.jpg on 2026-09-17, a card drawn by
     hand for the independent practice that had outlived the practice by a
     week and the level by a day. */
  'index':                             { kicker: 'Senior / Lead Product Designer',          title: 'I make complex software feel like one product.', image: 'img/site/this-site.webp' },
  'dispatch-complexity':               { kicker: 'Case study · Midwest Couriers',        title: 'Why I moved the map out of a fleet dispatch dashboard',  image: 'img/site/dispatch-floor.webp' },
  'sap-product-maturity':              { kicker: 'Case study · Enterprise UX',           title: 'Making 40+ enterprise apps feel like one product',              image: 'img/site/sap-hero-02.webp' },
  'agentic-sto-approval':              { kicker: 'Case study · Enterprise UX',           title: 'Designing human oversight for AI‑generated orders',          image: 'img/sto/review.webp' },
  'usda-operational-overhead':         { kicker: 'Case study · Nutrition Incentive Hub', title: 'Cutting grant analysis from 45+ hours to just over 10',              image: 'img/site/hero-img.webp' },
  'innovators-studio-visual-identity': { kicker: 'Case study · Innovators Studio',       title: 'A brand and platform for a global innovation network',          image: 'img/site/group-100008-1.webp' },
  'enterprise-consulting':             { kicker: 'Career · 2013 to 2026',                title: '13 years designing enterprise software',                   image: 'img/site/rba-hero.webp' },
  'hybrid-designer':                   { kicker: 'Career · 2005 to 2013',                title: '8 years as a hybrid designer / developer',                      image: 'img/site/pixel-farm-building.webp' },
  'door-county-found':                 { kicker: 'Built end to end',                          title: 'How I built Door County Found',                                 image: 'img/products/door-county-found.webp' },
  'lucy-learns':                       { kicker: 'Built end to end',                          title: 'How I built Lucy Learns',                                       image: 'img/products/lucy-learns.webp' },
  /* Faunaform, 2026-10-20: the bear, square like the frame; since
     2026-10-21 the final drawing, on four legs. The homepage card's wide
     day picture lost its wordmark to the crop. */
  'faunaform':                         { kicker: 'Built end to end',                          title: 'How I’m building Faunaform',                                    image: 'img/faunaform/bear-approved.webp' },
  'while-were-here':                   { kicker: 'Built end to end',                          title: 'How I built While We’re Here',                             image: 'img/products/while-were-here.webp' },
  'this-site':                         { kicker: 'Built end to end',                          title: 'How I built this site',                                        image: 'img/site/this-site.webp' },
  'dispatch-cockpit':                  { kicker: 'Prototype · synthetic data',              title: 'An AI recommendation the dispatcher can check and overrule',                        image: 'img/site/dispatch-cockpit.webp' },
  /* The lab's picture is the case study's since later on 2026-10-09: the
     app itself, a square of the run's main column (lab-cards.mjs
     agent-review-og), so the lab and the case study unfurl alike. It was
     the phone-layout square, agent-review-share, before. */
  /* The Shortlist, 2026-10-28: one of the prototype's own screens
     (aisle-shots.mjs), squared from the top: the plan with its stale count.
     Its prototype had a card of its own, the store with the list it
     carried in, until the two pages were one on 2026-10-29. */
  'inspiration-to-aisle':              { kicker: 'Lab · service design',                     title: 'The Shortlist',                                   sub: 'One shopping trip, carried across phone, store, and person', image: 'img/lab/aisle-plan.webp' },
  /* After Send, 2026-11-06: the prototype's own record screen
     (wren-shots.mjs), the payment processed and ready to match, which is
     the two facts the page is about, one beside the other. */
  'after-send':                        { kicker: 'Lab · enterprise UX',                       title: 'After Send',                                      sub: 'The invoice says paid. Why is the supplier still calling?', image: 'img/lab/after-send-record.webp' },
  /* Design Workbench, 2026-12-11: the homepage card's drawing, three versions
     of one screen and a person using one. The write-up and the application
     share the card, because they are one project at two addresses. */
  'design-workbench':                  { kicker: 'Lab · experiment',                         title: 'Three designs worked. Which should ship?', sub: 'Design Workbench: walk, stress, and compare working designs', image: 'img/lab/design-workbench-card.webp' },
  'designing-motion':                  { kicker: 'Lab · exploration',                        title: 'Designing motion with Claude Code',                           image: 'img/lab/designing-motion-card.webp', position: '72% center' },
  'lab':                               { kicker: 'Lab',                                      title: 'Working prototypes, and the decisions people still make',     sub: 'A design workspace, a connected service, a design system, and a live operation', image: 'img/lab/agent-review-og.webp' },
  /* The case study's card is a drawing since 2026-10-24, the first `full`
     card: a robot hand stopping at the one underlined gray link among bold
     buttons, drawn in ChatGPT in the engagement set's hand. The titled card
     repeated what a link preview already prints under it; this one asks the
     question the page answers. It was a square of the run's main column
     (lab-cards.mjs agent-review-og) from 2026-10-09, which the lab's card
     still carries. The kicker and title stay for the record. */
  /* Since 2026-10-25 the drawing gave way to the cycle's own card
     (scripts/cycle-card.mjs): three working archive screens, one marked
     chosen, under "Three working screens. One designer's call." The page
     stopped being about the quiet cancel alone, and the card now shows the
     work it is about. */
  'agent-review':                      { kicker: 'Lab · case study',                         title: 'Agent Review: when should a coding agent stop and ask a designer?', full: 'img/lab/agent-review-cycle-share.webp' },
  /* How I work, one page for four since 2026-10-29, on the first part's
     drawing; the four engagement cards went with their pages. */
  'how-i-work':                        { kicker: 'How I work', title: 'What I do inside a product organization', sub: 'Five parts of the job, and the proof', hero: 'img/engagement/clarity-hero.webp' },
  /* The writing family, since 2026-11-14 one series: The Shift, twelve
     lessons in four chapters. Each lesson's card carries its chapter's
     Product Systems picture (scripts/product-systems.mjs), the chapter's
     arc as a column of cards, framed like the case studies' screens, so a
     card in a feed already looks like the series it leads to; the kicker
     says where in the series it sits. The index takes the first chapter's
     (2026-11-16; until then each card showed a chapter's engraving). */
  /* Writing since 2026-12-02: the hub's card names both courses; The Shift's
     landing took the card the index had, under its own slug. */
  'writing': { kicker: 'Adam Hickey', title: 'Writing on designing with AI', sub: 'One feature and two short courses', image: 'img/writing/ux-training/social/chapter-1.webp' },
  /* The feature above the courses, 2026-12-29: the studio its story starts in. */
  'built-because-i-was-curious': { kicker: 'Adam Hickey', title: 'Built because I was curious', sub: 'A designer’s return to building with AI', image: 'img/site/pixel-farm-building.webp', position: '22% center' },
  'the-shift': { kicker: 'Adam Hickey', title: 'The Shift: Product Design After the Interface', sub: 'Twelve short lessons on designing products with AI agents', image: 'img/writing/shift/product-systems/social/chapter-1.webp' },
  /* UX Training (2026-12-02), in writing/ux-training/: the slug is the
     page's own, prefixed, because img/og/ is one folder for the site. */
  'ux-training': { kicker: 'Adam Hickey', title: 'UX Training: Designing for the AI Era', sub: 'Twelve practical lessons, each with a ten-minute exercise', image: 'img/writing/ux-training/ux-training-cover.webp' },
  'ux-training-sources': { kicker: 'UX Training', title: 'Sources and course approach', sub: 'An annotated reading guide to the twelve lessons', image: 'img/writing/ux-training/social/chapter-3.webp' },
  'ux-training-decide-whether-ai-belongs': { kicker: 'UX Training · lesson 1 of 12', title: 'Decide whether AI belongs in the product', image: 'img/writing/ux-training/social/chapter-1.webp' },
  'ux-training-use-ai-in-research': { kicker: 'UX Training · lesson 2 of 12', title: 'Use AI in research without inventing users', image: 'img/writing/ux-training/social/chapter-1.webp' },
  'ux-training-map-work-before-automating': { kicker: 'UX Training · lesson 3 of 12', title: 'Map the work before you automate it', image: 'img/writing/ux-training/social/chapter-1.webp' },
  'ux-training-make-knowledge-usable-for-people-and-ai': { kicker: 'UX Training · lesson 4 of 12', title: 'Make knowledge usable for people and AI', image: 'img/writing/ux-training/social/chapter-2.webp' },
  'ux-training-put-control-where-consequences-happen': { kicker: 'UX Training · lesson 5 of 12', title: 'Put control where consequences happen', image: 'img/writing/ux-training/social/chapter-2.webp' },
  'ux-training-explain-uncertainty-and-failure-clearly': { kicker: 'UX Training · lesson 6 of 12', title: 'Explain uncertainty and failure clearly', image: 'img/writing/ux-training/social/chapter-2.webp' },
  'ux-training-test-ai-and-experience': { kicker: 'UX Training · lesson 7 of 12', title: 'Test the AI and the experience', image: 'img/writing/ux-training/social/chapter-3.webp' },
  'ux-training-measure-the-whole-job': { kicker: 'UX Training · lesson 8 of 12', title: 'Measure whether AI helps the whole job', image: 'img/writing/ux-training/social/chapter-3.webp' },
  'ux-training-make-a-tradeoff-you-can-defend': { kicker: 'UX Training · lesson 9 of 12', title: 'Make a tradeoff you can defend', image: 'img/writing/ux-training/social/chapter-3.webp' },
  'ux-training-give-ai-the-design-context-it-needs': { kicker: 'UX Training · lesson 10 of 12', title: 'Give AI the design context it needs', image: 'img/writing/ux-training/social/chapter-4.webp' },
  'ux-training-prototype-the-next-question': { kicker: 'UX Training · lesson 11 of 12', title: 'Use prototypes to answer the next question', image: 'img/writing/ux-training/social/chapter-4.webp' },
  'ux-training-design-for-after-launch': { kicker: 'UX Training · lesson 12 of 12', title: 'Design for what happens after launch', image: 'img/writing/ux-training/social/chapter-4.webp' },
  'what-changes-when-you-design-the-task-instead-of-the-app': { kicker: 'The Shift · lesson 1 of 12', title: 'Design the task, not the app', image: 'img/writing/shift/product-systems/social/chapter-1.webp' },
  'what-is-ux-for-when-agents-build-the-software': { kicker: 'The Shift · lesson 2 of 12', title: 'Agents build the software. UX decides what’s worth building.', image: 'img/writing/shift/product-systems/social/chapter-1.webp' },
  'how-do-you-write-design-quality-down-so-an-agent-can-use-it': { kicker: 'The Shift · lesson 3 of 12', title: 'Write design quality down so an agent can use it', image: 'img/writing/shift/product-systems/social/chapter-1.webp' },
  'what-is-an-ai-agent-actually-made-of': { kicker: 'The Shift · lesson 4 of 12', title: 'An AI agent is five parts, and the model is one', image: 'img/writing/shift/product-systems/social/chapter-2.webp' },
  'what-should-you-never-do-when-building-an-agent': { kicker: 'The Shift · lesson 5 of 12', title: 'Never trust an agent’s own report of success', image: 'img/writing/shift/product-systems/social/chapter-2.webp' },
  'why-does-designing-with-ai-feel-slower-than-it-should': { kicker: 'The Shift · lesson 6 of 12', title: 'Three gaps that make designing with AI slow', image: 'img/writing/shift/product-systems/social/chapter-2.webp' },
  'what-does-a-requirements-doc-need-once-the-product-is-ai': { kicker: 'The Shift · lesson 7 of 12', title: 'An AI requirements doc needs an evaluation plan', image: 'img/writing/shift/product-systems/social/chapter-3.webp' },
  'how-do-you-run-a-design-sprint-for-an-ai-product': { kicker: 'The Shift · lesson 8 of 12', title: 'A design sprint for an AI product has four new questions', image: 'img/writing/shift/product-systems/social/chapter-3.webp' },
  'why-didnt-more-ai-answers-bring-more-clarity': { kicker: 'The Shift · lesson 9 of 12', title: 'More AI answers don’t bring more clarity', image: 'img/writing/shift/product-systems/social/chapter-3.webp' },
  'who-sets-the-rules-when-research-uses-digital-twins': { kicker: 'The Shift · lesson 10 of 12', title: 'Set the rules for digital twins before the deadline', image: 'img/writing/shift/product-systems/social/chapter-4.webp' },
  'what-makes-onboarding-in-an-ai-app-feel-personal': { kicker: 'The Shift · lesson 11 of 12', title: 'Personal onboarding asks only what the AI will use', image: 'img/writing/shift/product-systems/social/chapter-4.webp' },
  'what-should-come-first-when-you-redesign-an-ai-product': { kicker: 'The Shift · lesson 12 of 12', title: 'Redesign an AI product by cutting first', image: 'img/writing/shift/product-systems/social/chapter-4.webp' },
};

const css = (c) => c.match(/--color-[a-z-]+:\s*[^;]+/g).reduce((o, l) => { const [k, v] = l.split(/:\s*/); o[k] = v.trim(); return o; }, {});
const C = css(fs.readFileSync(path.join(root, 'color.css'), 'utf8'));
/* The tree is served over HTTP for the render, not opened as file://: a page
   set by setContent has no origin, and Chrome refuses it a file:// image. */
const { server, origin } = await serve(root);
const file = (p) => `${origin}/${p}`;

function html(card) {
  if (card.full) return `<!doctype html><html><head><meta charset="utf-8"><style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: ${C['--color-warm']}; }
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style></head><body><img src="${file(card.full)}"></body></html>`;
  const onHero = Boolean(card.hero);
  return `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@0,400;1,400&family=Montserrat:wght@500;600&display=swap" rel="stylesheet">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body { background: ${C['--color-warm']}; color: ${C['--color-charcoal']}; font-family: "Crimson Text", Georgia, serif; position: relative; }
  .hero { position: absolute; inset: 0; background: url("${onHero ? file(card.hero) : ''}") center / cover no-repeat; }
  .card { position: absolute; inset: 0; display: grid; grid-template-columns: ${onHero || !card.image ? '1fr' : '1fr 420px'}; gap: 56px; padding: 72px 84px 64px; box-sizing: border-box; }
  .text { display: flex; flex-direction: column; min-width: 0; ${onHero ? 'max-width: 560px;' : ''} }
  .kicker { font-family: Montserrat, system-ui, sans-serif; font-weight: 600; font-size: 20px; letter-spacing: 0.14em; text-transform: uppercase; color: ${C['--color-accent-text']}; margin: 0 0 28px; }
  h1 { font-weight: 400; font-size: ${card.title.length > 56 ? 48 : card.title.length > 40 ? 58 : 66}px; line-height: 1.08; margin: 0; letter-spacing: -0.01em; }
  .sub { font-size: 28px; line-height: 1.3; color: ${C['--color-accent-text']}; margin: 22px 0 0; }
  .foot { margin-top: auto; padding-top: 24px; border-top: 1px solid ${C['--color-rule']}; display: flex; justify-content: space-between; align-items: baseline; }
  .name { font-size: 28px; }
  .where { font-family: Montserrat, system-ui, sans-serif; font-weight: 500; font-size: 16px; letter-spacing: 0.12em; text-transform: uppercase; color: ${C['--color-muted-gray']}; }
  /* A \`bare\` card's picture is a cut-out on a transparent ground: it
     stands on the card's own warm ground, whole, with no white plate,
     corner, or shadow behind it (owner, 2026-11-15). */
  .frame { align-self: center; width: 420px; height: 420px; ${card.bare ? '' : `border-radius: 18px; overflow: hidden; background: ${C['--color-white']}; box-shadow: 0 1px 0 ${C['--color-rule']}, 0 24px 48px -24px rgba(37,37,37,.35);`} }
  /* A card may name where its square sits on the picture (\`position\`),
     for a drawing whose point is off-centre; the agent article's ochre
     card was cut in half by the centred square. */
  .frame img { width: 100%; height: 100%; object-fit: ${card.bare ? 'contain' : 'cover'}; object-position: ${card.bare ? 'center' : card.position || 'top center'}; display: block; }
</style></head><body>
  ${onHero ? '<div class="hero"></div>' : ''}
  <div class="card">
    <div class="text">
      <p class="kicker">${card.kicker}</p>
      <h1>${card.title}</h1>
      ${card.sub ? `<p class="sub">${card.sub}</p>` : ''}
      <div class="foot"><span class="name">Adam Hickey</span><span class="where">Minneapolis / Remote</span></div>
    </div>
    ${!onHero && card.image ? `<div class="frame"><img src="${file(card.image)}"></div>` : ''}
  </div>
</body></html>`;
}

const chromium = await loadChromium();
const browser = await chromium.launch({ executablePath: findChrome() });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
let n = 0;
for (const [slug, card] of Object.entries(CARDS)) {
  if (only.length && !only.some((o) => slug.includes(o))) continue;
  const src = card.full || card.hero || card.image;
  if (src && !fs.existsSync(path.join(root, src))) { console.error(`  ✗ ${slug}: ${src} is not in the tree`); process.exitCode = 1; continue; }
  await page.setContent(html(card), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(root, 'img', 'og', `${slug}.jpg`);
  await page.screenshot({ path: out, type: 'jpeg', quality: 86 });
  console.log(`  ${slug}.jpg  ${Math.round(fs.statSync(out).size / 1024)} KB`);
  n++;
}
await browser.close();
server.close();
console.log(`\n  ${n} card${n === 1 ? '' : 's'} rendered into img/og/\n`);
