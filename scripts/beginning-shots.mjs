#!/usr/bin/env node
/* The product screens on writing/beginning-again.html. They are the real
 * applications, so a restyle in either is one run here.
 *
 *   node scripts/beginning-shots.mjs [passdown|workbench|agent-review]
 *
 *   passdown-<a|b|c>-<full|brief|away>   the sample handover product in its
 *       three designs on three nights: what the next operator sees before
 *       scrolling. All nine are one size, at a window's width and a phone's
 *   workbench-decision, workbench-brief  the Workbench's own two screens for
 *       recording a choice and handing it to a coding agent
 *   agent-review                         Agent Review's front door, from the
 *       deployed application
 *
 * The heights are where the fewest screens lose half a line of text.
 *
 * Bump ?v= on the pictures' addresses in the page after a retake. */
import fs from 'node:fs';
import { findChrome, loadChromium, serve } from './lib/harness.mjs';

const only = process.argv[2];
const { server, origin } = await serve(process.cwd());
const browser = await loadChromium('beginning-shots.mjs').launch({ executablePath: findChrome() });
const APP = `${origin}/lab/design-workbench/index.html#`;
const HANDOVER = encodeURIComponent('/handovers/H-1209-N');
fs.mkdirSync('img/writing/beginning', { recursive: true });
const encoder = await (await browser.newContext()).newPage();
async function webp(png, name) {
  const d = await encoder.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return { data: c.toDataURL('image/webp', 0.9).split(',')[1], w: c.width, h: c.height };
  }, png.toString('base64'));
  fs.writeFileSync(`img/writing/beginning/${name}.webp`, Buffer.from(d.data, 'base64'));
  console.log(`  ${name}  ${d.w} x ${d.h}`);
}
async function open(page, hash) {
  await page.goto('about:blank'); await page.goto(APP + hash); await page.waitForTimeout(900);
  const welcome = page.getByRole('button', { name: 'Look around' });
  if (await welcome.isVisible()) await welcome.click();
}

if (!only || only === 'passdown') {
  const nights = [['full', 'default'], ['brief', 'brief'], ['away', 'away']];
  for (const [suffix, width, height, scale] of [['', 800, 610, 2], ['-phone', 390, 548, 3]]) {
    await Promise.all([['a', 'checklist'], ['b', 'note'], ['c', 'changes']].map(async ([letter, alt]) => {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
      const page = await context.newPage();
      for (const [night, scenario] of nights) {
        await open(page, `view=scenarios&alt=${alt}&scenario=${scenario}&route=${HANDOVER}`);
        await page.addStyleTag({ content: `.wb-frame-box { width: ${width + 2}px !important; height: ${height + 2}px !important; }` });
        await page.waitForTimeout(500);
        const b = await page.locator('.wb-frame-box').first().boundingBox();
        await webp(await page.screenshot({ clip: { x: b.x + 1, y: b.y + 1, width, height } }), `passdown-${letter}-${night}${suffix}`);
      }
      await context.close();
    }));
  }
}

if (!only || only === 'workbench') {
  for (const [suffix, width, height, scale] of [['', 960, 640, 2], ['-phone', 390, 548, 3]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await open(page, 'view=journeys&alt=checklist');
    await page.locator('#wb-tour-btn').click();
    const next = async () => { await page.waitForTimeout(600); await page.locator('.wb-tour').getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(700); };
    const bare = () => page.evaluate(() => { document.querySelector('.wb-tour').style.visibility = 'hidden'; document.querySelectorAll('[data-lit]').forEach((e) => e.removeAttribute('data-lit')); });
    const back = () => page.evaluate(() => { document.querySelector('.wb-tour').style.visibility = ''; });
    await next(); await next(); await next(); await bare();
    /* A box opens on two lines; each is dragged open to all it holds. Then
     * down to the decision and its reason, clear of the bar above them. */
    const tall = () => page.locator('textarea').evaluateAll((els) => els.forEach((el) => { el.style.height = el.scrollHeight + 2 + 'px'; }));
    await tall();
    await page.locator('.wb-page .wb-field', { hasText: 'The decision' }).first().evaluate((el) => {
      const box = el.closest('.wb-page'); box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 20;
    });
    await page.waitForTimeout(300);
    await webp(await page.screenshot(), `workbench-decision${suffix}`);
    await back(); await next(); await bare(); await tall();
    await page.locator('.wb-inspector .wb-field', { hasText: 'Short title' }).first().evaluate((el) => {
      let box = el.parentElement; while (box.scrollHeight <= box.clientHeight + 4 || !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
      box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 20;
    });
    await page.waitForTimeout(300);
    await webp(await page.screenshot(), `workbench-brief${suffix}`);
    await context.close();
  }
}

if (!only || only === 'agent-review') {
  for (const [suffix, width, height, scale] of [['', 900, 588, 2], ['-phone', 390, 548, 3]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce', colorScheme: 'light' });
    const page = await context.newPage();
    await page.goto('https://adamdhickey-collab.github.io/agent-review/'); await page.waitForTimeout(2500);
    await webp(await page.screenshot(), `agent-review${suffix}`);
    await context.close();
  }
}
await browser.close(); server.close();
