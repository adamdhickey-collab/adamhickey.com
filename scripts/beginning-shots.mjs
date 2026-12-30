#!/usr/bin/env node
/* The product screens on writing/beginning-again.html. They are the real
 * applications, so a restyle in either is one run here.
 *
 *   node scripts/beginning-shots.mjs [passdown|workbench|agent-review|inks]
 *
 *   passdown-<a|b|keep>  the sample handover product, pared down: designs A
 *       and B and the order the page would keep, in the product's own parts,
 *       with only the two facts the next person needs written in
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
  /* The running product with its fields emptied. The header, the title, the
   * field names, and the button are its own; the two headings say checklist
   * and note, as the page names the designs, and the two facts are in
   * the page's plain words, on the product's note color, so the distance
   * between them is the picture. The fields nobody needs here share a row. */
  const WIDE = 390, RATTLE = 'The pump has a rattle I have not heard before.', SHUTOFF = 'The pump’s automatic shutoff is off.';
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 3, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await open(page, `view=scenarios&theme=dark&alt=checklist&scenario=default&route=${HANDOVER}`);
  await page.addStyleTag({ content: `.wb-frame-box { width: ${WIDE + 2}px !important; height: 900px !important; }` });
  await page.waitForTimeout(500);
  const app = page.frames().find((f) => f !== page.mainFrame());
  /* In the Workbench's own colors rather than Passdown's, so the three screens
   * and the prototype they come from read as one thing. The two facts sit on
   * its gray, not its violet. */
  const theme = await page.evaluate((map) => {
    const from = getComputedStyle(document.documentElement);
    return Object.entries(map).map(([to, wb]) => {
      const v = from.getPropertyValue(`--wb-${wb}`).trim(); if (!v) throw new Error(`no --wb-${wb}`);
      return `--pd-${to}: ${v};`;
    }).join(' ');
  }, { canvas: 'ground', surface: 'surface', ink: 'ink', muted: 'muted', line: 'line', 'line-strong': 'line-control', accent: 'accent', 'accent-hover': 'accent-hover', 'on-accent': 'on-accent', 'accent-soft': 'accent-soft', 'note-bg': 'line', focus: 'accent' });
  await app.addStyleTag({ content: `html[data-theme="dark"] { ${theme} }` });
  const [tall, shots] = await app.evaluate(([RATTLE, SHUTOFF]) => {
    const main = document.querySelector('main');
    const button = [...main.querySelectorAll('.pd-btn--primary')].find((x) => x.textContent.trim() === 'Accept the handover').outerHTML;
    const top = document.querySelector('.pd-top'); top.querySelector('.pd-nav').remove();
    const title = `<div class="pd-head">${main.querySelector('h1').outerHTML}</div>`;
    const label = (n) => { const l = [...main.querySelectorAll('.pd-field-label')].find((x) => x.firstElementChild.textContent === String(n)); if (!l) throw new Error(`no field ${n}`); return l.outerHTML; };
    const field = (n, fact) => `<div class="pd-field${fact ? ' is-fact' : ''}">${label(n)}${fact ? `<p>${fact}</p>` : ''}</div>`;
    const rest = (a, z) => `<div class="pd-field is-rest">Fields ${a} to ${z}</div>`;
    const form = (name, ...rows) => `<section class="pd-section"><h2>${name}</h2><div class="pd-fields">${rows.join('')}</div></section>`;
    const note = `<section class="pd-section"><h2>Note from Owen Burke</h2><blockquote class="pd-note"><p>${RATTLE}</p></blockquote></section>`;
    const log = (z) => form('The shift checklist', field(1), field(2, SHUTOFF), field(3), rest(4, z));
    const shots = {
      a: title + form('The shift checklist', field(1), field(2, SHUTOFF), field(3), rest(4, 13), field(14, RATTLE)) + button,
      b: title + note + button + log(13),
      keep: title + note + log(14) + button
    };
    document.head.append(Object.assign(document.createElement('style'), { textContent: `
      .pd-app { min-height: 0; } .pd-main { gap: 18px; padding: 20px 16px; }
      .pd-top .pd-user { margin-left: auto; }
      .pd-field { gap: 4px; padding-block: 11px; } .pd-field-label { font-size: 15px; font-weight: 400; color: var(--pd-muted); }
      .is-rest { padding-left: 44px; font-size: 15px; color: var(--pd-muted); }
      .is-fact { background: var(--pd-note-bg); } .is-fact .pd-field-label { color: var(--pd-ink); }
      .is-fact p { padding-left: 28px; } .is-fact p, .pd-note p { font-size: 17px; line-height: 1.4; font-weight: 600; }
      .pd-main > .pd-btn { width: 100%; min-height: 46px; font-size: 16px; }` }));
    window.__show = (k) => { main.innerHTML = shots[k]; };
    const heights = Object.keys(shots).map((k) => { window.__show(k); return document.querySelector('.pd-app').offsetHeight; });
    main.style.minHeight = Math.max(...heights) - top.offsetHeight + 'px';
    return [Math.max(...heights), Object.keys(shots)];
  }, [RATTLE, SHUTOFF]);
  if (tall > 860) throw new Error(`passdown is ${tall} tall`);
  for (const k of shots) {
    await app.evaluate((k) => window.__show(k), k);
    await page.waitForTimeout(150);
    const b = await page.locator('.wb-frame-box').first().boundingBox();
    await webp(await page.screenshot({ clip: { x: b.x + 1, y: b.y + 1, width: WIDE, height: tall } }), `passdown-${k}`);
  }
  await context.close();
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
