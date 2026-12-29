#!/usr/bin/env node
/* The product screens on writing/beginning-again.html. They are the real
 * applications, so a restyle in either is one run here.
 *
 *   node scripts/beginning-shots.mjs [passdown|workbench|agent-review|inks]
 *
 *   passdown-<a|b|c>   the sample handover product in its three designs, on
 *       one night: each design's order, top to bottom, with the two facts the
 *       next person has to connect picked out in the same color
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
  /* The whole of each design in one column, in its own order and its own
   * words, read off the running product: the field names, the two facts, and
   * the button. What a field holds is left out, and the fields nobody needs
   * here share a row. The noise and the bypass sit on the product's own note
   * color, so the distance between them is the picture. */
  const WIDE = 372, TALL = 604;
  await Promise.all([['a', 'checklist'], ['b', 'note'], ['c', 'changes']].map(async ([letter, alt]) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 3, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await open(page, `view=scenarios&alt=${alt}&scenario=default&route=${HANDOVER}`);
    await page.addStyleTag({ content: `.wb-frame-box { width: ${WIDE + 2}px !important; height: 900px !important; }` });
    await page.waitForTimeout(500);
    const app = page.frames().find((f) => f !== page.mainFrame());
    const tall = await app.evaluate(([alt, TALL]) => {
      const main = document.querySelector('main'), $ = (q) => main.querySelector(q);
      const own = (q, from) => { const e = [...main.querySelectorAll(q)].find((x) => x.textContent.trim().startsWith(from)); if (!e) throw new Error(`${alt}: no "${from}"`); return e; };
      const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const upTo = (t, end) => { const i = t.indexOf(end); if (i < 0) throw new Error(`${alt}: no "${end}"`); return t.slice(0, i + end.length) + '.'; };
      const noise = upTo($('[data-heard]').textContent, 'not heard from it before');
      const bypass = upTo($('[data-entry="byp-fsl103"] p:not(.pd-change-field)').textContent, 'is bypassed');
      const head = (q, from) => { const c = own(q, from).cloneNode(true), n = c.querySelector('.pd-quiet'); const k = n ? n.textContent : ''; if (n) n.remove(); return `<h2>${esc(c.textContent.trim())}${k ? ` <i>${esc(k)}</i>` : ''}</h2>`; };
      const row = (n, name, fact) => `<li${fact ? ' class="fact"' : ''}>${n ? `<b>${n}</b>` : ''}<span>${esc(name)}${fact ? `<em>${esc(fact)}</em>` : ''}</span></li>`;
      const field = (n, fact) => { const l = [...main.querySelectorAll('.pd-field-label')].find((x) => x.firstElementChild.textContent === String(n)); if (!l) throw new Error(`${alt}: no field ${n}`); return row(n, l.lastElementChild.textContent, fact); };
      const rest = (a, z) => `<li><span>Fields ${a} to ${z}</span></li>`;
      const list = (...r) => `<ol>${r.join('')}</ol>`, note = `<ol><li class="fact"><span><em>${esc(noise)}</em></span></li></ol>`;
      const act = own('.pd-btn--primary', 'Accept the handover').outerHTML;
      const parts = {
        checklist: () => [head('h2', 'Safety'), list(field(1), field(2, bypass), field(3), field(4), field(5), field(6), rest(7, 13), field(14, noise)), act],
        note: () => [head('h2', 'From Owen Burke'), note, act, head('h2', 'The shift log'), list(field(1), field(2, bypass), field(3), field(4), field(5), rest(6, 13))],
        changes: () => [head('h2', 'Changed since'), list(...[...main.querySelectorAll('.pd-change')].map((c) => row('', c.querySelector('.pd-change-field').textContent, c.dataset.entry === 'byp-fsl103' && bypass))), head('h2', 'Note from'), note, act]
      };
      const html = parts[alt]();
      document.body.innerHTML = `<main class="as-one">${html.join('')}</main>`;
      document.head.append(Object.assign(document.createElement('style'), { textContent: `
        body { background: #fff !important; margin: 0; }
        .as-one { display: flex; flex-direction: column; box-sizing: border-box; min-height: ${TALL}px; padding: 24px; gap: 12px; }
        .as-one h2 { margin: 0; font-size: 18px; font-weight: 650; line-height: 24px; }
        .as-one h2:not(:first-child) { margin-top: 12px; }
        .as-one i { margin-left: 4px; font-style: normal; font-weight: 400; color: #5c6b68; }
        .as-one ol { display: flex; flex-direction: column; list-style: none; margin: 0; padding: 0; }
        .as-one ol:has(li + li) { flex: 1; }
        .as-one li:not(.fact) { flex: 1; align-items: center; }
        .as-one li { display: flex; gap: 12px; padding: 11px 14px; font-size: 16px; line-height: 22px; color: #45524f; }
        .as-one li + li:not(.fact) { border-top: 1px solid #e3e8e6; }
        .as-one .fact + li:not(.fact) { border-top-color: transparent; }
        .as-one li b { flex: none; width: 18px; font-weight: 400; color: #5c6b68; font-variant-numeric: tabular-nums; }
        .as-one .fact { padding-block: 14px; border-radius: 10px; background: #f6e9d0; color: #1a2321; font-weight: 600; }
        .as-one em { display: block; font-style: normal; font-weight: 600; line-height: 22px; text-wrap: balance; }
        .as-one .fact span:has(em) { font-weight: 400; }
        .as-one .pd-btn { margin: 0; width: 100%; box-sizing: border-box; min-height: 48px; font-size: 16px; border-radius: 8px; }` }));
      return document.querySelector('.as-one').offsetHeight;
    }, [alt, TALL]);
    if (tall > TALL) throw new Error(`${alt} is ${tall} tall, over ${TALL}`);
    const b = await page.locator('.wb-frame-box').first().boundingBox();
    await webp(await page.screenshot({ clip: { x: b.x + 1, y: b.y + 1, width: WIDE, height: TALL } }), `passdown-${letter}`);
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
