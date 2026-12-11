#!/usr/bin/env node
/* The Design Workbench write-up's two captures, each at a laptop's width and
 * at a phone's: the journey at the flagged payment, and Record beside Triage
 * on the same payment. The product in the pictures is the one a reader can
 * open, so a restyle there is one run here.
 *
 *   node scripts/workbench-shots.mjs
 *
 * Chromium's WebP encoder is not byte-stable, so run it when the application
 * changed, and bump ?v= on the four addresses in
 * case-study/design-workbench.html. */
import fs from 'node:fs';
import { findChrome, loadChromium, serve } from './lib/harness.mjs';

const root = process.cwd();
const { server, origin } = await serve(root);
const chromium = loadChromium('workbench-shots.mjs');
const browser = await chromium.launch({ executablePath: findChrome() });
const APP = `${origin}/lab/design-workbench/index.html#`;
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

for (const [suffix, width, height, scale] of [['', 1280, 800, 2], ['-phone', 390, 680, 3]]) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const open = async (hash) => {
    await page.goto('about:blank'); await page.goto(APP + hash); await page.waitForTimeout(900);
    const welcome = page.getByRole('button', { name: 'Look around' });
    if (await welcome.isVisible()) await welcome.click();
  };
  await open('view=journeys&alt=classic');
  await page.locator('.wb-journey').getByRole('button', { name: /Read it/ }).click();
  await page.waitForTimeout(700);
  await webp(await page.screenshot(), `design-workbench-journey${suffix}`);
  await open('view=compare&vs=classic,signal&route=' + encodeURIComponent('/payments/PAY-2041'));
  await webp(await page.screenshot(), `design-workbench-compare${suffix}`);
  await context.close();
}
await browser.close();
server.close();
