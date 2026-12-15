#!/usr/bin/env node
/* narrate.mjs -- record a page in Adam's cloned voice, with word timings.

     node scripts/narrate.mjs <page>            say whether its recording is current
     node scripts/narrate.mjs <page> --record   record it (costs ElevenLabs credits)

   What it writes, for writing/foo.html:

     audio/writing/foo.m4a    the reading
     audio/writing/foo.json   every piece of text in it, and when each word starts

   The page opts in with data-recording="../audio/writing/foo.json" on its
   read-aloud.js tag, and read-aloud.js plays the file instead of the browser's
   voice. Nothing on the live site talks to ElevenLabs.

   THE PLAYER DECIDES WHAT IS READ, not this file. The page is loaded in Chrome
   with read-aloud.js served from here plus one line handing out its build(),
   so a skip rule or a pause changed there is changed here too. The line exists
   only in that response; the shipped file does not carry it.

   A STALE RECORDING IS NEVER PLAYED. The JSON carries the text it was made
   from, and read-aloud.js falls back to the browser's voice when the page says
   something the recording does not. So an edited page is a worse voice until it
   is recorded again, and never the wrong words.

   THE PAUSES ARE THE PLAYER'S. The model breathes between sentences and rushes
   between a heading and its paragraph, so silence is added between blocks, up
   to the length read-aloud.js would have held.

   The key is read from the macOS Keychain (service ELEVENLABS_API_KEY) and is
   never printed. Encoding is afconvert's, so recording runs on a Mac only. */
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveRoot, pages, pageFilters, loadChromium, serve, findChrome, AT_REST }
  from './lib/harness.mjs';

const VOICE = { id: 'k6KllMGlmbEitZZGNdfn', label: 'Adam’s voice (AI)' };
const MODEL = 'eleven_v4';
const LIMIT = 9500;          /* characters a request; v4 takes 10,000 */
const RATE = 44100;
const BITRATE = 64000;       /* mono AAC, which is plenty for one voice */

const RECORD = process.argv.includes('--record');
const root = resolveRoot('narrate.mjs');
const only = pageFilters();
const tagged = pages(root).filter((f) =>
  /read-aloud\.js/.test(fs.readFileSync(path.join(root, f), 'utf8')));
const targets = tagged.filter((f) => only.length ? only.some((o) => f.includes(o))
  : /data-recording=/.test(fs.readFileSync(path.join(root, f), 'utf8')));
if (!targets.length) { console.log('\n  No page to narrate.\n'); process.exit(2); }
if (RECORD && !only.length) { console.log('\n  Name the page to record; it costs credits.\n'); process.exit(2); }

const squash = (s) => s.replace(/\s+/g, ' ').trim();
const outFor = (f) => path.join('audio', f.replace(/\.html$/, ''));

/* ---------- what the player would read ---------- */
const readingOf = async (context, origin, f) => {
  const page = await context.newPage();
  await page.route('**/read-aloud.js*', (route) => {
    const src = fs.readFileSync(path.join(root, 'read-aloud.js'), 'utf8');
    const end = src.lastIndexOf('})();');
    route.fulfill({ contentType: 'text/javascript',
      body: src.slice(0, end) + 'window.__reading = build;\n' + src.slice(end) });
  });
  await page.goto(`${origin}/${f}`, { waitUntil: 'load' });
  const segs = await page.evaluate(() => {
    const s = window.__reading();
    return s.map((x, i) => ({ text: x.text, gap: x.gap,
      turn: !s[i + 1] || s[i + 1].el !== x.el || !!x.part }));
  });
  await page.close();
  return segs.map((s) => ({ ...s, text: squash(s.text) }));
};

/* ---------- the reading ---------- */
const speak = async (key, text) => {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE.id}/with-timestamps?output_format=mp3_44100_192`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: MODEL }),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  if (j.alignment.characters.join('') !== text) throw new Error('the timings are for different text');
  return { mp3: Buffer.from(j.audio_base64, 'base64'), starts: j.alignment.character_start_times_seconds,
           ends: j.alignment.character_end_times_seconds, cost: Number(r.headers.get('character-cost')) || 0 };
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'narrate-'));
const pcmOf = (mp3) => {
  const a = path.join(tmp, 'a.mp3'), b = path.join(tmp, 'a.wav');
  fs.writeFileSync(a, mp3);
  execFileSync('afconvert', ['-f', 'WAVE', '-d', `LEI16@${RATE}`, '-c', '1', a, b]);
  const w = fs.readFileSync(b);
  let at = 12;
  while (w.toString('latin1', at, at + 4) !== 'data') at += 8 + w.readUInt32LE(at + 4);
  const n = Math.min(w.readUInt32LE(at + 4), w.length - at - 8) >> 1;
  const out = new Int16Array(n);
  for (let i = 0; i < n; i++) out[i] = w.readInt16LE(at + 8 + i * 2);
  return out;
};
const encode = (pcm, file) => {
  const b = path.join(tmp, 'b.wav'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length * 2, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length * 2, 40);
  fs.writeFileSync(b, Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)]));
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', String(BITRATE), b, file]);
};

/* The quietest 10ms between two moments, and how long it is quiet around it. */
const FRAME = RATE / 100;
const QUIET = 250;           /* RMS of 32767: room tone, not speech */
const silenceBetween = (pcm, from, to) => {
  const rms = (f) => {
    let s = 0;
    for (let i = f * FRAME; i < (f + 1) * FRAME; i++) s += (pcm[i] || 0) ** 2;
    return Math.sqrt(s / FRAME);
  };
  const a = Math.max(0, Math.floor(from * 100)), b = Math.max(a + 1, Math.ceil(to * 100));
  let best = a, low = Infinity;
  for (let f = a; f < b; f++) { const v = rms(f); if (v < low) { low = v; best = f; } }
  let l = best, r = best;
  const last = Math.floor(pcm.length / FRAME);
  while (l > 0 && rms(l - 1) < QUIET) l--;
  while (r < last && rms(r + 1) < QUIET) r++;
  return { at: Math.round((l + r + 1) / 2) * FRAME, ms: low < QUIET ? (r - l + 1) * 10 : 0 };
};

const record = async (f, segs, key) => {
  /* One request where it fits: the reading keeps one tone from end to end. */
  const chunks = [[]];
  let size = 0;
  for (const s of segs) {
    const before = chunks.at(-1).at(-1);
    if (size + s.text.length + 3 > LIMIT && (!before || before.turn)) { chunks.push([]); size = 0; }
    chunks.at(-1).push(s);
    size += s.text.length + 3;
  }
  const pcmOut = [], timed = [];
  let written = 0, cost = 0;
  for (const chunk of chunks) {
    let text = '';
    const at = chunk.map((s, i) => {
      const from = text.length;
      text += s.text;
      /* A heading has no full stop, and the voice runs it into the prose. */
      if (s.turn && !/[.!?:;…]["”’')]?$/.test(s.text)) text += '.';
      if (i < chunk.length - 1) text += s.turn ? '\n\n' : ' ';
      return from;
    });
    const got = await speak(key, text);
    cost += got.cost;
    const pcm = pcmOf(got.mp3);
    let from = 0;
    chunk.forEach((s, i) => {
      const shift = (written - from) / RATE;
      const w = [...s.text.matchAll(/\S+/g)].map((m) => +(got.starts[at[i] + m.index] + shift).toFixed(2));
      const endAt = got.ends[at[i] + s.text.length - 1];
      timed.push({ text: s.text, end: +(endAt + shift).toFixed(2), w });
      const next = i + 1 < chunk.length ? got.starts[at[i + 1]] : pcm.length / RATE;
      const want = chunk.length === i + 1 ? 0 : s.turn ? s.gap : 0;
      const gap = silenceBetween(pcm, Math.max(0, Math.min(endAt, next) - 0.15), next + 0.05);
      const last = i === chunk.length - 1;
      const cut = last ? pcm.length : gap.at;
      if (last || want > gap.ms) {
        pcmOut.push(pcm.subarray(from, cut)); written += cut - from; from = cut;
        const add = Math.round(((last ? s.gap : want - gap.ms) / 1000) * RATE);
        pcmOut.push(new Int16Array(add)); written += add;
      }
    });
  }
  const all = new Int16Array(written);
  let p = 0;
  for (const x of pcmOut) { all.set(x, p); p += x.length; }
  const out = path.join(root, outFor(f));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  encode(all, out + '.m4a');
  const bytes = fs.readFileSync(out + '.m4a');
  const v = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 8);
  fs.writeFileSync(out + '.json', JSON.stringify({
    voice: VOICE.label, model: MODEL, audio: `${path.basename(out)}.m4a?v=${v}`, segs: timed,
  }) + '\n');
  return { seconds: written / RATE, kb: Math.round(bytes.length / 1024), cost, requests: chunks.length };
};

/* ---------- run ---------- */
const chromium = loadChromium('narrate.mjs');
const { server, origin } = await serve(root);
const browser = await chromium.launch({ executablePath: findChrome() });
const context = await browser.newContext(AT_REST);
const key = RECORD ? execFileSync('security',
  ['find-generic-password', '-s', 'ELEVENLABS_API_KEY', '-w']).toString().trim() : null;
let bad = 0;
console.log('');
try {
  for (const f of targets) {
    const segs = await readingOf(context, origin, f);
    const file = path.join(root, outFor(f) + '.json');
    const had = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).segs.map((s) => s.text) : null;
    const current = had && had.join('\n') === segs.map((s) => s.text).join('\n');
    if (!RECORD) {
      if (!current) bad++;
      const chars = segs.reduce((n, s) => n + s.text.length, 0);
      console.log(`  ${current ? '✓' : '✗'} ${f}  (${segs.length} pieces, ${chars} characters${current ? '' : had ? '; the page has changed since' : '; not recorded'})`);
      continue;
    }
    const r = await record(f, segs, key);
    console.log(`  → ${f}  ${Math.floor(r.seconds / 60)}m${String(Math.round(r.seconds % 60)).padStart(2, '0')}s, ${r.kb} KB, ${r.cost} credits, ${r.requests} request${r.requests === 1 ? '' : 's'}`);
  }
} finally {
  await browser.close(); server.close(); fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('');
process.exit(bad ? 1 : 0);
