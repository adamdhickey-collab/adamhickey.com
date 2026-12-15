#!/usr/bin/env node
/* The Design Workbench write-up's captures. The product in the pictures is
 * the one a reader can open, so a restyle there is one run here.
 *
 *   node scripts/workbench-shots.mjs
 *
 *   journey, decision            the whole Workbench, at a laptop's width
 *                                and at a phone's (the write-up's hero runs
 *                                the comparison, so it has no picture there)
 *   compare                      designs A and C on one payment, for the card
 *                                under "Decide where a person stays in
 *                                charge" on how-i-work.html
 *   version-a, -b, -c            one payment in each of the three designs, at
 *                                a window's width and at a narrower one for
 *                                the row a small screen swipes
 *   empty-before, empty-after    the sample product alone, with nothing
 *                                waiting for a decision: design A as it was
 *                                first built, and as it is
 *   reflow-after                 the sample product at 320 pixels with text
 *                                at 200 percent
 *
 * img/lab/design-workbench-reflow-before.webp is NOT retaken here. It is a
 * picture of the sample product before its navigation was allowed to wrap,
 * taken on 2026-12-11 from the code as it then was, and that code is gone.
 *
 * empty-before IS retaken, because the change it shows was two lines of
 * design A's dashboard: the panel was added, and the tiles were hidden while
 * the queue is empty. EMPTY_FIX holds those two lines as they are and as they
 * were, and the capture serves the view with them put back, so the pair
 * differs in that change and nothing else. It was made before the first
 * commit, so git has no copy of the original. If the view's lines move, the
 * capture stops and says so.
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
/* The write-up's pictures are of the payment approvals sample, which the
   Workbench opens by name since the handover became the one it opens on. */
const APP = `${origin}/lab/design-workbench/index.html?project=alder#`;
const PAYMENT = encodeURIComponent('/payments/PAY-2041');
const encoder = await (await browser.newContext()).newPage();

async function webp(png, name) {
  const data = await encoder.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.9).split(',')[1];
  }, png.toString('base64'));
  fs.writeFileSync(`img/lab/${name}.webp`, Buffer.from(data, 'base64'));
  console.log(`  img/lab/${name}.webp`);
}

async function session(width, height, scale) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const open = async (hash) => {
    await page.goto('about:blank'); await page.goto(APP + hash); await page.waitForTimeout(1000);
    const welcome = page.getByRole('button', { name: 'Look around' });
    if (await welcome.isVisible()) await welcome.click();
  };
  return { context, page, open };
}

for (const [suffix, width, height, scale] of [['', 1280, 800, 2], ['-phone', 390, 680, 3]]) {
  const { context, page, open } = await session(width, height, scale);
  await open('view=journeys&alt=classic');
  await page.locator('.wb-journey').getByRole('button', { name: /Read it/ }).click();
  await page.waitForTimeout(700);
  await webp(await page.screenshot(), `design-workbench-journey${suffix}`);
  /* The decision the tour records, with what was observed carried into it. */
  await page.locator('#wb-tour-btn').click();
  for (let i = 0; i < 3; i++) { await page.waitForTimeout(500); await page.locator('.wb-tour').getByRole('button', { name: 'Next' }).click(); }
  await page.waitForTimeout(700);
  await page.locator('.wb-tour').evaluate((el) => { el.style.visibility = 'hidden'; });
  await page.locator('[data-lit]').evaluate((el) => el.removeAttribute('data-lit'));
  /* Down to what was observed, which is what the picture is for, with the
   * line naming the review it came from clear of the sticky tabs above it. */
  await page.locator('.wb-page').evaluate((el) => { el.scrollTop = el.querySelector('.wb-note').offsetTop - 56; });
  await webp(await page.screenshot(), `design-workbench-decision${suffix}`);
  await context.close();
}

/* The product alone, without the Workbench around it. Each is the frame's
 * box less its one-pixel hairline: a picture that brings its own square
 * border into a rounded figure shows both at the corners. */
const inside = async (page, bottom) => {
  const b = await page.locator('.wb-frame-box').first().boundingBox();
  return { x: b.x + 1, y: b.y + 1, width: b.width - 2, height: Math.min(b.height - 2, bottom ?? Infinity) };
};
/* One payment in the three designs, for the row under "The answer". Its
 * vendor's bank details changed, and where that warning lands against the
 * Approve button is the difference between the designs, so every crop runs
 * to the end of it in design A, which shows it last. The three share one
 * crop: a shorter design ends in its own empty space. */
for (const [suffix, width, bottom] of [['', 620, 1072], ['-phone', 540, 1094]]) {
  const { context, page, open } = await session(1440, 1400, 2);
  for (const [letter, alt] of [['a', 'classic'], ['b', 'focus'], ['c', 'signal']]) {
    await open(`view=screens&alt=${alt}&route=${PAYMENT}`);
    await page.addStyleTag({ content: `.wb-frame-box { width: ${width + 2}px !important; height: 1160px !important; }` });
    await page.waitForTimeout(500);
    const warning = await page.frameLocator('.wb-iframe').first().locator('.al-exception').first().evaluate((el) => el.getBoundingClientRect().bottom);
    if (warning > bottom - 12) { console.error(`✗ version-${letter}${suffix}: the warning ends at ${warning}, past the picture`); process.exit(1); }
    await webp(await page.screenshot({ clip: await inside(page, bottom) }), `design-workbench-version-${letter}${suffix}`);
  }
  await context.close();
}

/* Two designs on that same payment, cropped to the pair: A has Approve on
 * screen and the bank change out of sight, and C has the change above
 * Approve. 1080 is the narrowest window where the two panes start on one
 * line, and the narrowest is the one whose words print largest on a card. */
{
  const { context, page, open } = await session(1080, 1100, 2);
  await open(`view=compare&vs=classic%2Csignal&route=${PAYMENT}`);
  const tops = await page.locator('.wb-frame-box').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  if (tops.length !== 2 || tops[0] !== tops[1]) { console.error(`✗ compare: the two panes start at ${tops.join(' and ')}`); process.exit(1); }
  const pane = await page.locator('.wb-frame').first().boundingBox();
  const clip = { x: 0, y: Math.round(pane.y) - 15, width: 1080, height: 675 };
  const end = clip.y + clip.height;
  const at = async (pane, sel) => (await page.locator('.wb-frame-box').nth(pane).boundingBox()).y
    + await page.frameLocator('.wb-iframe').nth(pane).locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); return r.top; });
  if (await at(0, '.al-exception') < end || await at(1, '.al-exception') > end) { console.error('✗ compare: the bank change should be out of sight in A and in view in C'); process.exit(1); }
  await webp(await page.screenshot({ clip }), 'design-workbench-compare');
  await context.close();
}

/* The empty queue, before and after. The two sit side by side, so they are
 * one size: at 540 pixels wide the tiles and the panel end on the same line,
 * and the picture stops just above "Recently decided", which follows both. */
const EMPTY_FIX = {
  now: "    ${open.length ? '' : emptyQueue()}\n    <ul class=\"al-tiles\"${open.length ? '' : ' hidden'}>\n",
  was: '    <ul class="al-tiles">\n',
};
for (const when of ['before', 'after']) {
  const { context, page, open } = await session(1280, 800, 3);
  if (when === 'before') await context.route(/\/views\/classic\.js/, async (route) => {
    const response = await route.fetch();
    const code = await response.text();
    if (!code.includes(EMPTY_FIX.now)) { console.error('✗ empty-before: the lines EMPTY_FIX puts back are not in classic.js'); process.exit(1); }
    await route.fulfill({ response, body: code.replace(EMPTY_FIX.now, EMPTY_FIX.was) });
  });
  await open('view=scenarios&alt=classic&scenario=empty&p.data=empty');
  await page.addStyleTag({ content: '.wb-frame-box { width: 542px !important; }' });
  await page.waitForTimeout(500);
  const next = await page.frameLocator('.wb-iframe').first().locator('#recent').evaluate((el) => el.getBoundingClientRect().top);
  if (Math.floor(next) < 376) { console.error(`✗ empty-${when}: "Recently decided" starts at ${next}, inside the picture`); process.exit(1); }
  await webp(await page.screenshot({ clip: await inside(page, 376) }), `design-workbench-empty-${when}`);
  await context.close();
}
{
  const { context, page, open } = await session(1440, 900, 3);
  await open('view=screens&alt=classic&vp=small&scale=2');
  await webp(await page.screenshot({ clip: await inside(page) }), 'design-workbench-reflow-after');
  await context.close();
}
await browser.close();
server.close();
