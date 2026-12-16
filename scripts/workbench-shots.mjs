#!/usr/bin/env node
/* The Design Workbench write-up's captures. The product in the pictures is
 * the one a reader can open, so a restyle there is one run here. Since
 * 2026-12-15 that product is Passdown, the shift handover the Workbench
 * opens on, and every picture is of it.
 *
 *   node scripts/workbench-shots.mjs
 *
 *   journey, decision            the whole Workbench, at a laptop's width
 *                                and at a phone's
 *   start-phone                  the Workbench at a phone's width on design
 *                                B, for the write-up's hero, which runs the
 *                                application from a tablet up and shows this
 *                                picture under that
 *   compare                      designs A and B on one handover, for the card
 *                                under "Decide where a person stays in
 *                                charge" on how-i-work.html
 *   version-a, -b, -c            one handover in each of the three designs,
 *                                at a window's width and at a narrower one
 *                                for the row a small screen swipes
 *   note-full, note-brief        design B alone, on a night with a full note
 *                                and on a night when the note is one line
 *   reflow-before, reflow-after  the sample product at 320 pixels with text
 *                                at 200 percent, as first built and as it is
 *
 * reflow-before IS retaken. The change it shows was to nine lines of the
 * sample's stylesheet: padding that grew with the text size stopped at a
 * share of the screen. REFLOW_FIX holds those lines as they are and as they
 * were first built, and the capture serves the stylesheet with them put
 * back, so the pair differs in that change and nothing else. If the lines
 * move, the capture stops and says so.
 *
 * The script prints where each label on the journey, decision, and version
 * pictures goes, as the percentages case-study/design-workbench.html sets on
 * .dw-mark, so a layout change in the Workbench is a copy from here.
 *
 * Chromium's WebP encoder is not byte-stable, so run it when the application
 * changed, and bump ?v= on the addresses in case-study/design-workbench.html
 * and how-i-work.html. */
import fs from 'node:fs';
import { findChrome, loadChromium, serve } from './lib/harness.mjs';

const root = process.cwd();
const { server, origin } = await serve(root);
const chromium = loadChromium('workbench-shots.mjs');
const browser = await chromium.launch({ executablePath: findChrome() });
const APP = `${origin}/lab/design-workbench/index.html#`;
const HANDOVER = encodeURIComponent('/handovers/H-1209-N');
const stop = (message) => { console.error('✗ ' + message); process.exit(1); };
const encoder = await (await browser.newContext()).newPage();

async function webp(png, name) {
  const data = await encoder.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return { data: c.toDataURL('image/webp', 0.9).split(',')[1], width: c.width, height: c.height };
  }, png.toString('base64'));
  fs.writeFileSync(`img/lab/${name}.webp`, Buffer.from(data.data, 'base64'));
  console.log(`  img/lab/${name}.webp  ${data.width} x ${data.height}`);
}

async function session(width, height, scale, routes) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
  if (routes) await routes(context);
  const page = await context.newPage();
  const open = async (hash) => {
    await page.goto('about:blank'); await page.goto(APP + hash); await page.waitForTimeout(1000);
    const welcome = page.getByRole('button', { name: 'Look around' });
    if (await welcome.isVisible()) await welcome.click();
  };
  return { context, page, open };
}

/* A label's box on a picture of the whole window, as .dw-mark wants it. */
const pct = (n) => Math.round(n * 10000) / 100;
async function mark(page, name, selectors, pad = 6) {
  const view = page.viewportSize();
  const boxes = [];
  for (const sel of selectors) { const b = await page.locator(sel).first().boundingBox(); if (!b) stop(`${name}: nothing matches ${sel}`); boxes.push(b); }
  const x0 = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad), y0 = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
  const x1 = Math.min(view.width, Math.max(...boxes.map((b) => b.x + b.width)) + pad), y1 = Math.min(view.height, Math.max(...boxes.map((b) => b.y + b.height)) + pad);
  console.log(`    ${name}: left: ${pct(x0 / view.width)}%; top: ${pct(y0 / view.height)}%; width: ${pct((x1 - x0) / view.width)}%; height: ${pct((y1 - y0) / view.height)}%`);
}

for (const [suffix, width, height, scale] of [['', 1280, 800, 2], ['-phone', 390, 680, 3]]) {
  const { context, page, open } = await session(width, height, scale);
  await open('view=journeys&alt=checklist');
  await page.locator('.wb-journey').getByRole('button', { name: /Read it/ }).click();
  await page.waitForTimeout(700);
  await webp(await page.screenshot(), `design-workbench-journey${suffix}`);
  await mark(page, 'The journey', ['.wb-journey']);
  await mark(page, 'The working product', ['.wb-frame']);
  if (!suffix) await mark(page, 'Its conditions', ['.wb-inspector .wb-lede', '.wb-inspector .wb-field >> nth=-1']);
  /* The decision the tour records, with what was observed carried into it. */
  await page.locator('#wb-tour-btn').click();
  for (let i = 0; i < 3; i++) { await page.waitForTimeout(500); await page.locator('.wb-tour').getByRole('button', { name: 'Next' }).click(); }
  await page.waitForTimeout(700);
  await page.locator('.wb-tour').evaluate((el) => { el.style.visibility = 'hidden'; });
  await page.locator('[data-lit]').evaluate((el) => el.removeAttribute('data-lit'));
  /* What was observed is three lines, and its box opens on two and a half.
   * It is dragged open to all of them, as a reader can with its corner. */
  const seen = page.locator('.wb-page .wb-field', { hasText: 'What was observed' });
  await seen.locator('textarea').evaluate((el) => { el.style.height = el.scrollHeight + 2 + 'px'; });
  /* Down to what was observed, which is what the picture is for, with the
   * line naming the review it came from clear of the sticky tabs above it. */
  await page.locator('.wb-page').evaluate((el) => { el.scrollTop = el.querySelector('.wb-note').offsetTop - 56; });
  await page.waitForTimeout(300);
  await webp(await page.screenshot(), `design-workbench-decision${suffix}`);
  await mark(page, 'Carried in from the review', ['.wb-page .wb-note'], 10);
  await mark(page, 'What was seen, and where', ['.wb-page .wb-field:has-text("What was observed") label', '.wb-page .wb-field:has-text("What was observed") textarea'], 10);
  await context.close();
}

/* The hero's picture on a phone: design B on the task's first step, where
 * its start screen quotes the night shift's note. The journey picture above
 * is design A on the second step, so the two are not one picture twice. */
{
  const { context, page, open } = await session(390, 680, 3);
  await open('view=journeys&alt=note');
  await page.waitForTimeout(700);
  await webp(await page.screenshot(), 'design-workbench-start-phone');
  await mark(page, 'The task, in steps', ['.wb-journey']);
  await mark(page, 'Design B, working', ['.wb-frame']);
  await context.close();
}

/* The product alone, without the Workbench around it. Each is the frame's
 * box less its one-pixel hairline: a picture that brings its own square
 * border into a rounded figure shows both at the corners. */
const inside = async (page, bottom) => {
  const b = await page.locator('.wb-frame-box').first().boundingBox();
  return { x: b.x + 1, y: b.y + 1, width: b.width - 2, height: Math.min(b.height - 2, bottom ?? Infinity) };
};
const product = (page) => page.frameLocator('.wb-iframe').first();
/* Where something in the product sits down its page, top and bottom. */
const span = (page, sel) => product(page).locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(), y = el.ownerDocument.documentElement.scrollTop; return [r.top + y, r.bottom + y]; });
/* A crop may end between two lines of text and never through one. These
 * are the lines: every run of text in the product, top and bottom. */
const lines = (page) => product(page).locator('html').evaluate((el) => {
  const doc = el.ownerDocument, out = [], y = el.scrollTop;
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    /* A folded section's words have a place on the page and are not drawn. */
    if (!n.nodeValue.trim() || (n.parentElement.closest('details:not([open])') && !n.parentElement.closest('summary'))) continue;
    const range = doc.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 1) out.push([r.top + y, r.bottom + y, !!n.parentElement.closest('h1, h2, h3')]);
  }
  return out;
});
const through = (rows, y) => rows.find(([top, bottom]) => top - 1 < y && bottom + 1 > y);
/* The first place at or after `from` where a crop cuts no line in any of
 * the pages it is shared by, and where the last line above it is not a
 * heading: a heading with nothing under it is not a place to stop. */
const under = (rows, y) => (rows.filter(([, bottom]) => bottom <= y).sort((p, q) => q[1] - p[1])[0] || [])[2];
function between(pages, from, name, headings = true) {
  for (let y = from; y < from + 120; y++) if (!pages.some((rows) => through(rows, y) || (headings && under(rows, y)))) return y;
  stop(`${name}: no clear place to end the picture within 120 pixels of ${from}`);
}

/* One handover in the three designs, for the row under "The answer". The
 * night shift heard a noise in a pump, and where that note lands against
 * the sign-off is the difference between the designs. The three share one
 * crop, which is all of design C: B leads with the note, and in A the note
 * is field 14, below the picture's edge, which is A's cost. */
for (const [suffix, width] of [['', 620], ['-phone', 540]]) {
  const { context, page, open } = await session(1440, 1700, 2);
  const designs = [['a', 'checklist'], ['b', 'note'], ['c', 'changes']];
  const show = async (alt) => {
    await open(`view=screens&alt=${alt}&route=${HANDOVER}`);
    await page.addStyleTag({ content: `.wb-frame-box { width: ${width + 2}px !important; height: 1560px !important; }` });
    await page.waitForTimeout(500);
  };
  const rows = {}, noise = {};
  let end;
  for (const [letter, alt] of designs) {
    await show(alt);
    rows[letter] = await lines(page); noise[letter] = await span(page, '[data-heard]');
    if (letter === 'c') end = Math.ceil((await span(page, '.pd-more'))[1]);
  }
  const bottom = between(Object.values(rows), end + 8, `version${suffix}`);
  if (noise.a[0] < bottom || noise.b[1] > bottom || noise.c[1] > bottom) stop(`version${suffix}: the picture ends at ${bottom}, and the noise is at ${JSON.stringify(noise)}`);
  /* What each design leads with, as the row's .dw-mark wants it: the box in
   * the product, six pixels out, as a share of the picture. */
  const leads = { a: ['The same fields, every shift', '.pd-fields'], b: ['The operator\u2019s note, first', '[data-note]'], c: ['Only what changed', '.pd-change >> xpath=..'] };
  for (const [letter, alt] of designs) {
    await show(alt);
    await webp(await page.screenshot({ clip: await inside(page, bottom) }), `design-workbench-version-${letter}${suffix}`);
    const [name, sel] = leads[letter], pad = 6;
    const b = await product(page).locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + el.ownerDocument.documentElement.scrollTop, w: r.width, h: r.height }; });
    console.log(`    ${name}: left: ${pct((b.x - pad) / width)}%; top: ${pct((b.y - pad) / bottom)}%; width: ${pct((b.w + 2 * pad) / width)}%; height: ${pct((b.h + 2 * pad) / bottom)}%`);
  }
  await context.close();
}

/* Two designs on that same handover, cropped to the pair: A has the bypass
 * on screen and the noise out of sight, and B leads with the noise and has
 * the bypass out of sight. 1080 is the narrowest window where the two panes
 * start on one line, and the narrowest is the one whose words print largest
 * on a card. */
{
  const { context, page, open } = await session(1080, 1100, 2);
  await open(`view=compare&vs=checklist%2Cnote&route=${HANDOVER}`);
  const tops = await page.locator('.wb-frame-box').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  if (tops.length !== 2 || tops[0] !== tops[1]) stop(`compare: the two panes start at ${tops.join(' and ')}`);
  const pane = await page.locator('.wb-frame').first().boundingBox();
  const clip = { x: 0, y: Math.round(pane.y) - 15, width: 1080, height: 675 };
  const end = clip.y + clip.height;
  const at = async (pane, sel) => (await page.locator('.wb-frame-box').nth(pane).boundingBox()).y
    + await page.frameLocator('.wb-iframe').nth(pane).locator(sel).first().evaluate((el) => el.getBoundingClientRect().top);
  if (await at(0, '[data-heard]') < end || await at(1, '[data-heard]') > end) stop('compare: the noise should be out of sight in A and in view in B');
  if (await at(0, '[data-entry="byp-fsl103"]') > end || await at(1, '[data-entry="byp-fsl103"]') < end) stop('compare: the bypass should be in view in A and out of sight in B');
  await webp(await page.screenshot({ clip }), 'design-workbench-compare');
  await context.close();
}

/* Design B on two nights. The two sit side by side, so they are one size:
 * the picture ends under the log's first field on the night with one line,
 * which on the night with a full note is just past the sign-off, where the
 * log's heading starts. */
{
  const { context, page, open } = await session(1280, 1000, 3);
  const nights = [['full', 'default'], ['brief', 'brief']];
  const show = async (scenario) => {
    await open(`view=scenarios&alt=note&scenario=${scenario}&route=${HANDOVER}`);
    await page.addStyleTag({ content: '.wb-frame-box { width: 542px !important; height: 800px !important; }' });
    await page.waitForTimeout(500);
  };
  const rows = [];
  let end;
  for (const [name, scenario] of nights) {
    await show(scenario);
    rows.push(await lines(page));
    if (name === 'brief') end = Math.ceil((await span(page, '.pd-field'))[1]);
    else if ((await span(page, '.pd-decide'))[1] > 640) stop('note-full: the sign-off ends past the picture');
  }
  const bottom = between(rows, end + 4, 'note', false);
  for (const [name, scenario] of nights) {
    await show(scenario);
    await webp(await page.screenshot({ clip: await inside(page, bottom) }), `design-workbench-note-${name}`);
  }
  await context.close();
}

/* 320 pixels, text at 200 percent, on the home screen: as first built, and
 * as it is. */
const sheet = fs.readFileSync('lab/design-workbench/demo/passdown/passdown.css', 'utf8');
const REFLOW_FIX = {
  now: `  .pd-main { padding: var(--pd-space-4) min(var(--pd-space-4), 4vw); gap: var(--pd-space-4); }
  .pd-since { margin-top: calc(var(--pd-space-2) - var(--pd-space-4)); }
  .pd-field { grid-template-columns: minmax(0, 1fr); }
  .pd-field, .pd-change, .pd-outcome, .pd-alert, .pd-lock, .pd-intro { padding-inline: min(var(--pd-space-4), 4vw); }
  .pd-note { padding: var(--pd-space-3) min(var(--pd-space-4), 4vw); }
  .pd-note--plain { padding: 0; }
  .pd-card, .pd-state { padding: var(--pd-space-4) min(var(--pd-space-4), 4vw); }
  .pd-form { padding: min(var(--pd-space-4), 4vw); }
  .pd-btn { padding-inline: min(var(--pd-space-4), 4vw); }
`,
  was: `  .pd-main { padding: var(--pd-space-4); gap: var(--pd-space-4); }
  .pd-since { margin-top: calc(var(--pd-space-2) - var(--pd-space-4)); }
  .pd-field { grid-template-columns: minmax(0, 1fr); }
  .pd-note { padding: var(--pd-space-3) var(--pd-space-4); }
  .pd-note--plain { padding: 0; }
  .pd-card { padding: var(--pd-space-4); }
  .pd-form { padding: min(var(--pd-space-4), 4vw); }
`,
};
if (!sheet.includes(REFLOW_FIX.now)) stop('reflow-before: the lines REFLOW_FIX puts back are not in passdown.css');
for (const when of ['before', 'after']) {
  const { context, page, open } = await session(1440, 900, 3, when === 'before' && ((context) => context.route(/\/passdown\.css/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(REFLOW_FIX.now, REFLOW_FIX.was) });
  })));
  await open('view=screens&alt=checklist&vp=small&scale=2&route=%2F');
  /* Down to the card's sentence, with the button that opens the handover
   * under it and no line cut at the top:
   * as first built it ran past the right edge of its card. */
  await product(page).locator('html').evaluate((el) => { const w = [...el.querySelectorAll('.pd-card *')].find((x) => x.children.length === 0 && x.textContent.trim().startsWith('Fourteen fields')); el.scrollTop = w.getBoundingClientRect().top + el.scrollTop - 20; });
  await page.waitForTimeout(300);
  const out = await product(page).locator('.pd-card').first().evaluate((el) => Math.round(el.querySelector('.pd-btn').getBoundingClientRect().right - el.getBoundingClientRect().right));
  if (when === 'before' ? out < 4 : out > 0) stop(`reflow-${when}: the button ends ${out}px past its card`);
  await webp(await page.screenshot({ clip: await inside(page) }), `design-workbench-reflow-${when}`);
  await context.close();
}
await browser.close();
server.close();
