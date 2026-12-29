#!/usr/bin/env node
/* The product screens on writing/beginning-again.html. They are the real
 * applications, so a restyle in either is one run here.
 *
 *   node scripts/beginning-shots.mjs [passdown|workbench|agent-review|inks]
 *
 *   passdown-<a|b|c>   the sample handover product in its three designs, on
 *       one night: the first thing each shows under the header they share,
 *       with the words that matter left to read and the rest drawn as lines.
 *       At a phone's width, since the page sets the three side by side
 *   workbench-decision, workbench-brief  the Workbench's own two screens for
 *       recording a choice and handing it to a coding agent
 *   agent-review                         Agent Review's front door, from the
 *       deployed application
 *   inks                                 the hare's four ink layers, only
 *       when asked for by name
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
  /* From under the header to below B's Accept button; the page fades the
   * foot. KEEP is what stays readable: everything else is the product's own
   * text, in its own place, drawn as lines. */
  const FROM = 250, TO = 670;
  const KEEP = ['Safety', 'Bypasses and inhibits', 'P-103 low-flow trip (FSL-103) is bypassed', 'From Owen Burke',
    'P-103 has a noise I have not heard from it before', 'Accept the handover', 'Changed since your last shift'];
  await Promise.all([['a', 'checklist'], ['b', 'note'], ['c', 'changes']].map(async ([letter, alt]) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 3, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await open(page, `view=scenarios&alt=${alt}&scenario=default&route=${HANDOVER}`);
    await page.addStyleTag({ content: '.wb-frame-box { width: 392px !important; height: 762px !important; }' });
    await page.waitForTimeout(500);
    const app = page.frames().find((f) => f !== page.mainFrame());
    await app.evaluate((keep) => {
      const nodes = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) if (walk.currentNode.data.trim() && !walk.currentNode.parentElement.closest('script, style')) nodes.push(walk.currentNode);
      const line = (text) => Object.assign(document.createElement('span'), { className: 'as-line', textContent: text });
      for (const n of nodes) {
        const t = n.data.trim(); if (/^\d+$/.test(t)) continue;
        const k = keep.find((s) => t === s || (s.length > 24 && t.startsWith(s)));
        if (k && t === k) continue;
        n.replaceWith(...(k ? [k + ' ', line(t.slice(k.length).trim())] : [line(t)]));
      }
      for (const s of document.querySelectorAll('svg')) if (!keep.some((k) => s.parentElement.textContent.includes(k))) s.style.color = '#d0d0c8';
      document.head.append(Object.assign(document.createElement('style'), { textContent: '.as-line { color: transparent !important; background: linear-gradient(transparent 34%, #d0d0c8 34% 66%, transparent 66%); }' }));
    }, KEEP);
    const b = await page.locator('.wb-frame-box').first().boundingBox();
    await webp(await page.screenshot({ clip: { x: b.x + 1, y: b.y + 1 + FROM, width: 390, height: TO - FROM } }), `passdown-${letter}`);
    await context.close();
  }));
}

if (!only || only === 'workbench') {
  /* Whole fields and nothing cut: the decision and the brief, each opened to
   * all it holds, in one size of frame. */
  for (const [suffix, width, wide, height, scale, first, then] of [
    ['', 960, 640, 440, 3, ['The decision', 'Why', 'Constraints'], ['The problem', 'The outcome you want', 'Acceptance criteria']],
    ['-phone', 390, 390, 372, 3, ['The decision', 'Why'], ['The outcome you want', 'Acceptance criteria']]]) {
    const context = await browser.newContext({ viewport: { width, height: 1200 }, deviceScaleFactor: scale, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await open(page, 'view=journeys&alt=checklist');
    await page.addStyleTag({ content: `.wb-inspector { width: ${wide}px !important; max-width: none !important; border: 0 !important; } .wb-inspector .wb-field { margin-inline: ${wide === 640 ? 16 : 0}px; }` });
    await page.locator('#wb-tour-btn').click();
    const next = async () => { await page.waitForTimeout(600); await page.locator('.wb-tour').getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(700); };
    const seen = (how) => page.evaluate((v) => { document.querySelector('.wb-tour').style.visibility = v; document.querySelectorAll('[data-lit]').forEach((e) => e.removeAttribute('data-lit')); }, how);
    async function fields(where, names, name) {
      await seen('hidden');
      const clip = await page.evaluate(([where, names, wide, height]) => {
        const all = [...document.querySelectorAll(`${where} .wb-field`)];
        const mine = names.map((n) => all.find((f) => f.textContent.trim().startsWith(n)));
        all.forEach((f) => { if (!mine.includes(f)) f.style.visibility = 'hidden'; });
        mine.forEach((f) => { const t = f.querySelector('textarea'); t.style.minHeight = 0; t.style.height = 0; t.style.height = t.scrollHeight + 2 + 'px'; });
        mine[0].scrollIntoView({ block: 'center' });
        const a = mine[0].getBoundingClientRect(), z = mine[mine.length - 1].getBoundingClientRect(), tall = z.bottom - a.top;
        return { tall, x: a.left + a.width / 2 - wide / 2, y: a.top - (height - tall) / 2, width: wide, height };
      }, [where, names, wide, height]);
      console.log(`  fields ${Math.round(clip.tall)} tall in ${height}`);
      await page.waitForTimeout(300);
      await webp(await page.screenshot({ clip }), `${name}${suffix}`);
      await seen('');
    }
    await next(); await next(); await next();
    await fields('.wb-page', first, 'workbench-decision');
    await next();
    await fields('.wb-inspector', then, 'workbench-brief');
    await context.close();
  }
}

if (only === 'inks') {
  /* The hare's four ink layers, from the vector screen files in the sibling
   * faunaform checkout (or the path given): the six-inch picture out of its
   * eight-inch page, black turned into that ink, and the rest left clear. */
  const FROM = `${process.argv[3] || '../faunaform'}/output/six/separations`, SIZE = 1760;
  const INKS = { light: '#b98aad', sun: '#f2c27a', sky: '#455284', deep: '#12172e' }; // in print order
  for (const [i, [ink, color]] of Object.entries(INKS).entries()) {
    const svg = fs.readFileSync(`${FROM}/rabbit-${i + 1}-${ink}.svg`).toString('base64');
    const url = await encoder.evaluate(async ([svg, color, S]) => {
      const im = new Image(); im.src = 'data:image/svg+xml;base64,' + svg; await im.decode();
      const c = Object.assign(document.createElement('canvas'), { width: S, height: S }), x = c.getContext('2d');
      x.drawImage(im, -S / 6, -S / 6, S * 8 / 6, S * 8 / 6);
      const d = x.getImageData(0, 0, S, S), rgb = [1, 3, 5].map((k) => parseInt(color.slice(k, k + 2), 16));
      for (let p = 0; p < d.data.length; p += 4) { const a = 255 - d.data[p]; d.data[p] = rgb[0]; d.data[p + 1] = rgb[1]; d.data[p + 2] = rgb[2]; d.data[p + 3] = a; }
      /* The tracing left a speck or two: any island under 80 pixels goes. */
      const seen = new Uint8Array(S * S);
      for (let q = 0; q < S * S; q++) {
        if (seen[q] || !d.data[q * 4 + 3]) continue;
        const isle = [q]; seen[q] = 1;
        for (let k = 0; k < isle.length; k++) {
          const m = isle[k], c = m % S;
          for (const o of [c && m - 1, c < S - 1 && m + 1, m - S, m + S]) if (o && o > 0 && o < S * S && !seen[o] && d.data[o * 4 + 3]) { seen[o] = 1; isle.push(o); }
        }
        if (isle.length < 80) isle.forEach((m) => { d.data[m * 4 + 3] = 0; });
      }
      x.putImageData(d, 0, 0);
      return c.toDataURL('image/webp', 1);
    }, [svg, color, SIZE]);
    fs.writeFileSync(`img/faunaform/hare-ink-${ink}.webp`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(ink, Math.round(fs.statSync(`img/faunaform/hare-ink-${ink}.webp`).size / 1024) + ' KB');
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
