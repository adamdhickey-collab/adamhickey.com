#!/usr/bin/env node
/* The Design Workbench write-up's captures. The product in the pictures is
 * the one a reader can open, so a restyle there is one run here.
 *
 *   node scripts/workbench-shots.mjs
 *
 *   compare, journey, decision   the whole Workbench, at a laptop's width
 *                                and at a phone's
 *   empty                        the sample product alone, with nothing
 *                                waiting for a decision
 *   reflow-after                 the sample product at 320 pixels with text
 *                                at 200 percent
 *
 * img/lab/design-workbench-reflow-before.webp is NOT retaken here. It is a
 * picture of the sample product before its navigation was allowed to wrap,
 * taken on 2026-12-11 from the code as it then was, and that code is gone.
 *
 * Chromium's WebP encoder is not byte-stable, so run it when the application
 * changed, and bump ?v= on the addresses in case-study/design-workbench.html. */
import fs from 'node:fs';
import { findChrome, loadChromium, serve } from './lib/harness.mjs';

const root = process.cwd();
const { server, origin } = await serve(root);
const chromium = loadChromium('workbench-shots.mjs');
const browser = await chromium.launch({ executablePath: findChrome() });
const APP = `${origin}/lab/design-workbench/index.html#`;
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
  /* A phone has room for one design, so its picture shows Triage alone:
   * the caption is about where the bank change sits. */
  await open(`view=compare&vs=classic,signal&route=${PAYMENT}${suffix ? '&show=signal' : ''}`);
  await webp(await page.screenshot(), `design-workbench-compare${suffix}`);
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
  /* Down to what was observed, which is what the picture is for. */
  await page.locator('.wb-page').evaluate((el) => { el.scrollTop = el.querySelector('.wb-note').offsetTop - 24; });
  await webp(await page.screenshot(), `design-workbench-decision${suffix}`);
  await context.close();
}

/* The product alone: one frame, without the Workbench around it. */
{
  const { context, page, open } = await session(1280, 800, 2);
  await open('view=scenarios&alt=classic&scenario=empty&p.data=empty');
  await webp(await page.locator('.wb-frame-box').first().screenshot(), 'design-workbench-empty');
  await context.close();
}
{
  const { context, page, open } = await session(1440, 900, 3);
  await open('view=screens&alt=classic&vp=small&scale=2');
  await webp(await page.locator('.wb-frame-box').first().screenshot(), 'design-workbench-reflow-after');
  await context.close();
}
await browser.close();
server.close();
