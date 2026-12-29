#!/usr/bin/env node
/**
 * keys.mjs -- every article's headings, and the read time the index shows.
 *
 *   node scripts/keys.mjs            check
 *   node scripts/keys.mjs --write    fix what it can
 *   node scripts/keys.mjs --root <path>
 *
 * Until 2026-10-30 most articles were Blinks: the argument carried three
 * times, as the h2s, as a numbered list of key ideas under the dek, and as
 * a "Key idea 2 of 6" eyebrow over each section, with a recap at the end.
 * This script wrote the list and the eyebrows from the h2s so the three
 * could not drift. #897 took the frame off three personal essays; on
 * 2026-10-30 it came off the rest, when the four articles in The system
 * and The judgment became two. The frame added a list, an eyebrow per
 * section and a recap to every page for articles a reader finishes in five
 * minutes, and every one of them is an essay now.
 *
 * What it does now, and only this:
 *   - gives each h2 in an article's main an `id`, if it has none, so a
 *     section can still be linked to
 *   - takes out any key-ideas list, eyebrow or recap that comes back, and
 *     faults one on a check
 *   - writes the <p class="writing-meta"> of each entry on the index, "5 min
 *     read", from the article's own kicker
 *
 * The index is held to listing every article, so an article cannot be
 * added at an address without a door on the index, and a forwarding note
 * is not an article (lib/harness.mjs).
 *
 * TWO SERIES since 2026-12-02. writing/index.html is the hub, and each
 * series has a landing of its own: The Shift's lessons sit in writing/ and
 * open from writing/the-shift.html; UX Training's sit in
 * writing/ux-training/ and open from its index.html. Each lesson is held to
 * a card on its own series' landing, each series to its twelve, and the
 * hub to a door for each landing. The pages that are landings or guides
 * (the two indexes, the-shift.html, ux-training/sources.html) are not
 * articles, and neither is the one feature, built-because-i-was-curious.html,
 * since 2026-12-29: it belongs to no series, and its door on the hub is
 * written by hand.
 */

import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import { execSync } from 'node:child_process';

const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const rootIdx = args.indexOf('--root');
const ROOT = resolve(rootIdx >= 0 ? args[rootIdx + 1] : process.cwd());
const DIR = resolve(ROOT, 'writing');

const say = (s) => process.stdout.write(`${s}\n`);
const commit = () => {
  try {
    const sha = execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const dirty = execSync('git status --porcelain', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() ? ' (uncommitted changes)' : '';
    return `${sha}${dirty}`;
  } catch { return 'not a git checkout'; }
};

/* The series: where their lessons live, the landing that lists them, and
   the pages in that folder that are not lessons. */
const SERIES = [
  { name: 'The Shift', dir: DIR, rel: '', landing: 'the-shift.html', not: ['index.html', 'the-shift.html', 'built-because-i-was-curious.html'], lessons: 12 },
  { name: 'UX Training', dir: resolve(DIR, 'ux-training'), rel: 'ux-training/', landing: 'index.html', not: ['index.html', 'sources.html'], lessons: 12 },
];
const FORWARDS = (p) => /<meta http-equiv="refresh"/i.test(readFileSync(p, 'utf8'));
const listOf = (S) => readdirSync(S.dir).filter((f) => f.endsWith('.html') && !S.not.includes(f)
  && !FORWARDS(resolve(S.dir, f))).sort();
const total = SERIES.reduce((n, S) => n + listOf(S).length, 0);
say(`keys.mjs: ${ROOT}, ${total} articles in ${SERIES.length} series, ${commit()}`);

/* The heading's text as a list entry: tags out, entities kept, whitespace
   folded, because the entry is HTML and the heading already is. */
const inner = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
/* The id: the text with its entities decoded to nothing, lowercased, hyphened. */
const slug = (html) => inner(html).replace(/&[a-z]+;|&#\d+;/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const faults = [];
const fault = (f, msg) => faults.push(`${f}: ${msg}`);

for (const S of SERIES) {
const articles = listOf(S);
const minutesOf = new Map(); // slug -> minutes
/* Twelve lessons a series, as its landing and every lesson's kicker say. */
const counted = articles.filter((f) => /<p class="case-kicker">Lesson \d+ of \d+ /.test(readFileSync(resolve(S.dir, f), 'utf8'))).length;
if (counted !== S.lessons) fault(`${S.rel}${S.landing}`, `${S.name} has ${counted} lessons with a "Lesson N of ${S.lessons}" kicker, not ${S.lessons}`);

for (const f of articles) {
  const path = resolve(S.dir, f);
  const name = `${S.rel}${f}`;
  const src = readFileSync(path, 'utf8');
  /* A lesson carries its chapter on <main> as a class, so the tag is
     matched by its id, not by the whole tag. */
  const mainStart = src.indexOf('<main id="main"');
  const mainEnd = src.indexOf('</main>');
  if (mainStart < 0 || mainEnd < 0) { fault(name, 'no <main id="main">'); continue; }
  let main = src.slice(mainStart, mainEnd);

  /* 1. Every h2 gets an id. */
  const heads = [];
  main = main.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/g, (m, attrs = '', body) => {
    const idm = attrs.match(/\sid="([^"]+)"/);
    const id = idm ? idm[1] : slug(body);
    const rest = attrs.replace(/\sid="[^"]+"/, '');
    heads.push({ id, text: inner(body) });
    return `<h2 id="${id}"${rest}>${body}</h2>`;
  });
  if (!heads.length) { fault(name, 'no h2 in main'); continue; }

  /* 2. No eyebrow over a section, no list under the dek, no recap. */
  main = main.replace(/[ \t]*<p class="writing-eyebrow">[^<]*<\/p>\n(?=[ \t]*<h2 id=")/g, '');
  main = main.replace(/[ \t]*<!-- keys:start -->[\s\S]*?<!-- keys:end -->\n/, '');
  if (/class="writing-recap"/.test(main)) fault(name, 'an article carries no recap; take the "In one breath" aside out');

  /* A lesson's kicker names its place in the series instead of the
     family: "Lesson N of 12 · M min read" (2026-11-15), one line where the
     series label and "Writing · M min read" said it twice. */
  const minutes = (src.match(/<p class="case-kicker">(?:Writing|Lesson \d+ of \d+) &middot; (\d+) min read<\/p>/) || [])[1];
  if (!minutes) fault(name, 'no "Writing · N min read" or "Lesson N of 12 · N min read" kicker to take the minutes from');
  minutesOf.set(basename(f, '.html'), minutes);

  const next = src.slice(0, mainStart) + main + src.slice(mainEnd);
  if (next !== src) {
    if (WRITE) { writeFileSync(path, next); say(`  wrote ${name}: ids, no key ideas or eyebrows`); }
    else fault(name, 'an h2 without an id, or a key-ideas list or eyebrow; `node scripts/keys.mjs --write`');
  } else {
    say(`  ok    ${name}: ${heads.length} sections`);
  }
}

/* 4. The series' landing: a door per lesson, and "M min read" per entry
   where an entry states one. */
{
  const landing = `${S.rel}${S.landing}`;
  const path = resolve(S.dir, S.landing);
  const src = readFileSync(path, 'utf8');
  let next = src;
  for (const [s, minutes] of minutesOf) {
    const re = new RegExp(`(<a class="writing-link" href="${s}\\.html">[\\s\\S]*?<p class="writing-meta">)[^<]*(<\\/p>)`);
    /* A lesson's card states no read time since 2026-11-17; the lesson's
       own kicker does. The card only has to be there. */
    const card = new RegExp(`<a class="shift-card" href="${s}\\.html">`);
    if (re.test(next)) next = next.replace(re, `$1${minutes} min read$2`);
    else if (card.test(next)) {
      /* nothing to keep in step */
    } else { fault(landing, `no entry for ${s}.html`); continue; }
  }
  if (next !== src) {
    if (WRITE) { writeFileSync(path, next); say(`  wrote ${landing}: read times`); }
    else fault(landing, 'read times are out of step with the articles; `node scripts/keys.mjs --write`');
  } else {
    say(`  ok    ${landing}: a door for each of ${minutesOf.size} lessons`);
  }
}
}

/* 5. The hub opens each series' landing. */
{
  const hub = readFileSync(resolve(DIR, 'index.html'), 'utf8');
  for (const S of SERIES) {
    const href = `${S.rel}${S.landing}`;
    if (!hub.includes(`href="${href}"`)) fault('index.html', `the hub has no link to ${S.name}'s landing, ${href}`);
  }
  say(`  ok    index.html: the hub opens ${SERIES.length} series`);
}

if (faults.length) {
  say('');
  for (const m of faults) say(`  FAULT ${m}`);
  say(`\n${faults.length} fault${faults.length === 1 ? '' : 's'}`);
  process.exit(1);
}
say(`\nevery article is an essay, and every read time on the index is its article's`);
