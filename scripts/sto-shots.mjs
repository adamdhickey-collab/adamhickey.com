/* sto-shots.mjs -- the STO approval case study's screens, rebuilt from
 * the deliverable with an invented sender list and plants, and captured
 * here so a restyle is one run rather than a hand capture.
 *
 *   node scripts/sto-shots.mjs              # every picture
 *   node scripts/sto-shots.mjs review       # one, by name
 *
 * What it makes, all under img/sto/, at 2x:
 *
 *   queue.webp         the pending queue, 1440 x 620 of app
 *   review.webp        the review dialog, with 40px of the dimmed screen
 *   approve.webp       the approve confirmation, the same
 *   reject.webp        the reject dialog with its reason menu open, the same
 *   history.webp       approval history, 1440 x 560 of app
 *   legend.webp        how the flags work
 *   requirements.webp  the user requirements the review step answers
 *   blocked.webp       one line that failed validation, Approve off
 *   allowed.webp       one low-confidence line, Approve still on
 *   flag-<stop|merged|low|confirm>.webp, and -phone at 3x
 *                      writing/beginning-again.html's four: one frame of
 *                      750 x 500 (360 x 540 on a phone) that the dialog
 *                      fills, so the screen holds still while its state
 *                      changes. Four of the seven columns, and everything
 *                      but what the step's note talks about is out of
 *                      focus. The three on the page (stop, low, confirm)
 *                      have a -clear twin with nothing out of focus, which
 *                      the page shows first, and the run prints where
 *                      their marks go, in % of the picture.
 *
 * The last two are the comparison figure, since 2026-11-22. The client's
 * design states the rule in its legend ("Blocks approve") and never drew
 * the blocked line, so these are built from that rule and the same
 * components: four of the review table's columns, one line, and the action
 * bar, with 60px of dimmed screen above for the page's label.
 *
 * The markup lives in this file rather than in an .html of its own on
 * purpose: every .html in the tree is a page to the browser checks
 * (scripts/lib/harness.mjs, pages()), and this is a picture's source, not
 * a page. Until 2026-11-13 it lived in a session's scratchpad.
 *
 * One cell inset for the whole app, --cell, on every th and td, so a
 * column's heading starts where its data does. Quantities are numbers:
 * right-aligned, heading and all, in tabular figures. The merge caret
 * hangs in the product column's gutter, so every product code starts on
 * one line and a merged line's parts indent from it, not from the caret.
 *
 * Every capture keeps its frame, so the width and height attributes on
 * the page move only when a dialog's content changes height; the run
 * prints each picture's size to check against them. Bump the page's
 * ?v= on any picture whose bytes change.
 *
 * Needs playwright-core and a Chrome (CHROME=/path/to/chrome if the
 * harness cannot find one). Fonts come from Google Fonts, so it needs
 * the network.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadChromium, findChrome } from './lib/harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'img', 'sto');

/* Phosphor 2.1.1, bold and fill weights, as the app's icon set. */
const ph = (d, attrs = '') => `<svg viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"${attrs}><path d="${d}"/></svg>`;
const I = {
  arrows: ph('M216.49,184.49l-32,32a12,12,0,0,1-17-17L179,188H48a12,12,0,0,1,0-24H179l-11.52-11.51a12,12,0,0,1,17-17l32,32A12,12,0,0,1,216.49,184.49Zm-145-64a12,12,0,0,0,17-17L77,92H208a12,12,0,0,0,0-24H77L88.49,56.49a12,12,0,0,0-17-17l-32,32a12,12,0,0,0,0,17Z'),
  search: ph('M232.49,215.51,185,168a92.12,92.12,0,1,0-17,17l47.53,47.54a12,12,0,0,0,17-17ZM44,112a68,68,0,1,1,68,68A68.07,68.07,0,0,1,44,112Z'),
  download: ph('M228,144v64a12,12,0,0,1-12,12H40a12,12,0,0,1-12-12V144a12,12,0,0,1,24,0v52H204V144a12,12,0,0,1,24,0Zm-108.49,8.49a12,12,0,0,0,17,0l40-40a12,12,0,0,0-17-17L140,115V32a12,12,0,0,0-24,0v83L96.49,95.51a12,12,0,0,0-17,17Z'),
  caret: ph('M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z'),
  check: ph('M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z'),
  warn: ph('M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM120,104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm8,88a12,12,0,1,1,12-12A12,12,0,0,1,128,192Z'),
  x: ph('M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm37.66,130.34a8,8,0,0,1-11.32,11.32L128,139.31l-26.34,26.35a8,8,0,0,1-11.32-11.32L116.69,128,90.34,101.66a8,8,0,0,1,11.32-11.32L128,116.69l26.34-26.35a8,8,0,0,1,11.32,11.32L139.31,128Z'),
};
const HI = `<span class="flag f-hi">${I.check}High confidence</span>`;
const LO = `<span class="flag f-lo">${I.warn}Low confidence</span>`;
const BAD = `<span class="flag f-bad">${I.x}Validation failed</span>`;
const MER = `<span class="flag f-mer">Merged</span>`;

const side = (on) => `<aside class="side"><div class="brand"><div class="mark">${I.arrows}</div><h1>STO Approval</h1><p>Supply chain &middot; Italy</p></div>
<nav class="nav">${['STO approval', 'Approval history', 'Approved senders'].map((n) => `<a${n === on ? ' class="on"' : ''}>${n}</a>`).join('')}</nav></aside>`;

const view = `<td class="act"><span class="btn line">View</span></td>`;
const line = (code, qty, flags, cls = '') =>
  `<tr${cls ? ` class="${cls}"` : ''}><td class="code">${cls === 'parent' ? `<span class="caret">${I.caret}</span>` : ''}${code}</td><td class="num">${qty}</td><td></td><td>B-4471</td><td>2PLA</td><td>1PLB</td><td>11 Jun</td><td class="flags">${flags}</td></tr>`;

const CSS = `
:root{--bg:#1e2521;--side:#18201b;--panel:#121a15;--panel2:#1b231e;--line:#2c3630;--text:#e9ede9;--soft:#a4ada6;--muted:#7f8a82;--lime:#c3e48a;--amber:#f2c94c;--red:#d9363e;--redsoft:#f07a7f;--green:#2f9e57;--orange:#f08a4b;
  --cell:16px;--gutter:22px;--indent:20px;--flag-h:24px}
*{box-sizing:border-box}body{margin:0;padding-bottom:20px;font-family:Inter,sans-serif;color:var(--text);background:#0e1110;-webkit-font-smoothing:antialiased}
.screen{width:1440px;height:900px;position:relative;overflow:hidden;background:var(--bg)}
.screen.dim{background:#0e1110}
.app{display:grid;grid-template-columns:288px 1fr;height:100%}
.side{background:var(--side);border-right:1px solid var(--line)}
.brand{padding:34px 24px 24px;border-bottom:1px solid var(--line)}
.mark{width:34px;height:34px;border-radius:9px;background:var(--lime);color:#14200f;display:grid;place-items:center;margin-bottom:18px}
.mark svg{width:20px;height:20px}
.brand h1{font-size:22px;margin:0 0 6px;font-weight:700}
.brand p{margin:0;font-size:12px;color:var(--muted)}
.nav{padding:24px 12px}.nav a{display:block;padding:10px 12px;border-radius:8px;font-size:14px;color:var(--soft);margin-bottom:4px}
.nav a.on{background:#222b25;color:var(--lime);font-weight:600}
.main{padding:30px 32px}
.h{font-family:'Libre Caslon Text',serif;font-weight:400;font-size:36px;color:var(--lime);margin:0 0 14px;letter-spacing:-.5px}
.sub{color:var(--soft);font-size:15px;margin:0 0 26px}
.tools{display:flex;gap:8px;margin-bottom:24px}
.field{height:40px;border:1px solid var(--line);border-radius:6px;background:var(--panel2);display:flex;align-items:center;padding:0 12px;font-size:14px;color:var(--soft);gap:10px}
.field svg,.select svg{width:15px;height:15px;flex:none}
.field.sort{justify-content:space-between}
table{width:100%;border-collapse:collapse;font-size:14px}
.tablewrap{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--panel)}
th,td{padding:0 var(--cell);text-align:left}
th{font-size:13px;font-weight:600;color:var(--muted);height:46px;border-bottom:1px solid var(--line);background:var(--panel2)}
td{height:58px;border-bottom:1px solid var(--line)}
tr:last-child td{border-bottom:0}
th.num,td.num{text-align:right;font-variant-numeric:tabular-nums}
td.act{text-align:right}
.pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;border-radius:999px;padding:3px 10px;border:1px solid #4a554e;color:var(--text);white-space:nowrap}
.pill.review{background:var(--amber);color:#1b1b10;border-color:var(--amber)}
.pill.ok{background:var(--green);border-color:var(--green);color:#fff}
.pill.rej{background:#c4232b;border-color:#c4232b;color:#fff}
.pill.fail{background:var(--orange);border-color:var(--orange);color:#1b120c}
.flag{display:inline-flex;align-items:center;gap:6px;height:var(--flag-h);font-size:12px;line-height:1;font-weight:600;border-radius:999px;padding:0 12px;border:1px solid;white-space:nowrap;vertical-align:top}
.flag svg{width:15px;height:15px;flex:none}
.f-hi{color:var(--lime);border-color:#6f8a4c;background:#18241a}
.f-lo{color:var(--amber);border-color:#a7862f;background:#211d10}
.f-bad{color:var(--redsoft);border-color:#9b3a3f;background:#241415}
.f-mer{color:#9fae9f;border-color:#3f4b43;background:#1b221d}
.btn{display:inline-flex;align-items:center;justify-content:center;height:38px;padding:0 16px;border-radius:7px;font-weight:700;font-size:15px;border:1px solid transparent}
.btn.line{border-color:var(--lime);color:var(--lime);height:34px;padding:0 12px;font-size:14px}
.btn.pri{background:var(--lime);color:#14200f}
.btn.ghost{border-color:var(--lime);color:var(--lime)}
.btn.danger{background:#c4142a;color:#fff}
.btn.dline{border-color:var(--red);color:#f0545a}
.btn.off{background:#27302a;color:#6d776f}
.cmp{display:inline-block;padding:60px 20px 20px;background:#0e1110}
.cmp .modal{position:static;width:520px;padding:20px}
.cmp .tablewrap{margin-bottom:20px}.cmp th{white-space:nowrap}
.cmp .bad td:nth-child(3){color:var(--redsoft)}
.modal{position:absolute;background:#121b15;border:1px solid #2d3a31;border-radius:16px;padding:28px 24px 24px;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.modal h2{margin:0 0 6px;font-size:21px}
.modal .desc{color:var(--soft);font-size:14px;margin:0 0 18px;line-height:1.45}
/* Panels above the table carry the table's 1px edge, transparent, so
   their text starts on the same line as the table's first column. */
.meta{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:12px}
.meta div{background:var(--panel2);border:1px solid transparent;border-radius:6px;padding:12px var(--cell)}
.meta b{display:block;font-size:12px;color:var(--soft);margin-bottom:6px}
.meta span{font-size:14px}
.dl{background:var(--panel2);border:1px solid transparent;border-radius:6px;padding:12px var(--cell);color:var(--lime);font-weight:600;font-size:14px;display:flex;gap:10px;align-items:center;margin-bottom:24px}
.dl svg{width:18px;height:18px;flex:none}
.lineshead{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;font-size:14px}
.lineshead span{color:var(--muted)}
/* The line items: every cell's first line is a flag's height, so a code,
   a quantity and the first flag in a row share one centre line. */
.rt td{height:auto;padding-top:16px;padding-bottom:16px;line-height:var(--flag-h);vertical-align:top}
.rt td.flags{line-height:0}
.rt td.flags>.flag{display:flex;width:max-content}.rt td.flags>.flag+.flag{margin-top:6px}
.rt .code{padding-left:calc(var(--cell) + var(--gutter));position:relative}
.rt .caret{position:absolute;left:var(--cell);top:16px;height:var(--flag-h);display:flex;align-items:center;color:var(--soft)}
.rt .caret svg{width:14px;height:14px}
.rt .parent .num{font-weight:700}
.rt .child td{color:#7c877f;padding-top:10px;padding-bottom:10px}
.rt .child .code{padding-left:calc(var(--cell) + var(--gutter) + var(--indent))}
.note{font-size:12px;color:var(--muted);margin:16px 0 20px}
.actions{display:flex;justify-content:flex-end;gap:12px}
.summary{border:1px solid var(--line);background:var(--panel2);border-radius:6px;padding:12px var(--cell);font-size:14px;margin-bottom:20px}
.summary em{display:block;font-style:normal;color:var(--amber);font-weight:700;font-size:13px;margin-top:8px}
label{display:block;font-size:13px;font-weight:700;margin-bottom:8px}
.select{height:40px;border:1px solid var(--lime);border-radius:6px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;color:var(--soft);font-size:14px;margin-bottom:8px}
.select svg{color:var(--text)}
.menu{border:1px solid var(--line);border-radius:6px;background:var(--panel2);padding:6px 0;margin-bottom:20px}
.menu div{padding:10px 12px;font-size:14px}
.menu div:first-child{color:var(--lime);font-weight:700}
.tabs{display:flex;gap:36px;border-bottom:1px solid var(--line);margin-bottom:24px;font-size:14px;font-weight:600;color:var(--muted)}
.tabs span{padding:0 0 12px;margin-bottom:-1px;border-bottom:2px solid transparent}
.tabs .on{color:var(--lime);border-bottom-color:var(--lime)}
.legend{width:1100px;background:#101913;border:1px solid var(--line);border-radius:14px;padding:22px 22px 10px}
.legend h3{margin:0 0 6px;color:var(--lime);font-size:13px;letter-spacing:.06em}
.legend .lead{color:var(--soft);font-size:13px;margin:0 0 16px}
.legend h4{font-size:11px;letter-spacing:.08em;font-weight:600;margin:0 0 10px;padding-bottom:10px;border-bottom:1px solid var(--line)}
.legend h4 span{color:var(--muted);font-weight:500}
.legend .row{display:grid;grid-template-columns:184px 1fr;align-items:center;font-size:13px;color:#d7ddd8;margin-bottom:10px}
.legend .grp{margin-bottom:16px}
.legend ul{margin:12px 0 0;padding-left:18px;color:#d7ddd8;font-size:14px;line-height:1.6}
.legend li span{color:var(--muted)}

/* One screen, four states. No dimmed app around it: the dialog is the frame. */
.flow{position:relative;width:750px;height:500px;padding:22px 24px;background:#121b15;display:flex;flex-direction:column;overflow:hidden}
.flow .top{display:flex;justify-content:space-between;align-items:baseline;gap:4px 16px;flex-wrap:wrap;margin-bottom:14px;font-size:14px;color:var(--soft)}
.flow .top b{font-size:20px;color:var(--text)}
.flow .dl{margin-bottom:14px}
.flow .rt td{padding-top:12px;padding-bottom:12px}
.flow .rt .caret{top:12px}
.flow .rt td.flags>.flag{display:inline-flex}.flow .rt td.flags>.flag+.flag{margin:0 0 0 6px}
.flow:not(.ph) .rt td:nth-child(3){padding-left:36px}
.flow .actions{margin-top:auto}
.flow .bad td:nth-child(3){color:var(--redsoft)}
/* The value in doubt takes its flag's color, as the bad plant does above. */
.flow[id^=flag-low] tr:not(.low) td.num{color:var(--amber)}
.flow th.low>span{display:inline-block}
.flow .low>*{opacity:.5;filter:blur(3px)}
.flow.ph .low>*{filter:blur(2.5px)}
.clear .flow .low>*{opacity:1;filter:none}
.flow .veil{position:absolute;inset:0;background:rgba(8,11,9,.72)}
.flow .modal{left:50%;top:50%;transform:translate(-50%,-50%);width:440px}
.flow.ph{width:360px;height:540px;padding:20px 14px;--cell:6px;--gutter:14px;--indent:8px}
.ph .top b{font-size:18px}.ph .top{margin-bottom:14px;font-size:13px}.ph .dl{margin-bottom:14px;padding:10px 12px;font-size:13px}
.ph table{font-size:13px}.ph th{font-size:12px;height:38px}
.ph .flag{padding:0 8px;gap:4px}.ph .flag svg{width:13px;height:13px}.ph .rt .caret{left:2px}.ph .rt .caret svg{width:12px}
.flow.ph .rt td{padding-top:10px;padding-bottom:10px}.flow.ph .rt .caret{top:10px}
.flow.ph .rt td.flags>.flag{display:flex}.flow.ph .rt td.flags>.flag+.flag{margin:6px 0 0}
.flow.ph .modal{width:328px;padding:22px 18px 18px}.ph .modal .btn{padding:0 12px;font-size:14px}
`;

/* The four states above. on: the rows in focus, source: the email
 * too, act: the Approve button too, dialog: the confirm dialog, whole.
 * Everything else blurs. marks: what the page frames and names, each with
 * the space the frame leaves around it, in px. */
const flowRow = ([code, qty, plant, flags, cls = ''], lit) =>
  `<tr class="${cls}${lit ? '' : ' low'}"><td class="code">${cls === 'parent' ? `<span class="caret">${I.caret}</span>` : ''}${code}</td><td class="num">${qty}</td><td>${plant}</td><td class="flags">${flags}</td></tr>`;
const MARTA = [['1000475', '1,200', '1PLB', HI], ['1000482', '3,200', '1PLB', MER + LO, 'parent'], ['1000482', '1,200', '1PLB', HI, 'child'], ['1000482', '2,000', '1PLB', LO, 'child'], ['1000540', '5,000', '1PLB', LO]];
const LUCA = [['1000475', '600', '1PLB', HI], ['1000482', '1,400', '1PLB', HI], ['1000517', '800', '1PLZ', BAD, 'bad'], ['1000533', '2,400', '1PLB', HI], ['1000540', '1,000', '1PLB', HI]];
const FLOW = {
  stop: { who: 'Luca Ferrante', sum: '8 line items', rows: LUCA, on: [2], act: true, approve: 'off', marks: [['tr:nth-child(4)', 0], ['.actions .off', 5]] },
  merged: { who: 'Marta Ricci', sum: '42 line items &middot; 3 need review', rows: MARTA, on: [1, 2, 3], approve: 'pri' },
  low: { who: 'Marta Ricci', sum: '42 line items &middot; 3 need review', rows: MARTA, on: [4], source: true, approve: 'pri', marks: [['tr:nth-child(6)', 0], ['.dl', 5]] },
  confirm: { who: 'Marta Ricci', sum: '42 line items &middot; 3 need review', rows: MARTA, on: [], approve: 'pri', dialog: true, marks: [['.summary', 5]] },
};
const flow = (name, ph) => {
  const f = FLOW[name], w = ph ? [78, 54, 48] : [170, 90, 140];
  return `<section id="flag-${name}${ph ? '-phone' : ''}" class="flow${ph ? ' ph' : ''}"><div class="top low"><b>STO request &middot; ${f.who}</b><span>${f.sum}</span></div>
<div class="dl${f.source ? '' : ' low'}">${I.download}<span>Download original email</span></div>
<div class="tablewrap"><table class="rt"><tr><th class="code low" style="width:${w[0]}px"><span>${ph ? 'Product' : 'Product code'}</span></th><th class="num low" style="width:${w[1]}px"><span>Qty</span></th><th class="low" style="width:${w[2]}px${ph ? '' : ';padding-left:36px'}"><span>${ph ? 'To' : 'Destination'}</span></th><th class="low"><span>Flag</span></th></tr>
${f.rows.map((r, i) => flowRow(r, f.on.includes(i))).join('\n')}</table></div>
<div class="actions"><span class="low"><span class="btn dline">Reject</span></span><span${f.act ? '' : ' class="low"'}><span class="btn ${f.approve}">Approve</span></span></div>${f.dialog ? `
<div class="veil"></div><div class="modal"><h2>Approve STO</h2><p class="desc">This creates the STO in SAP and emails the original sender. Review the flags before you confirm.</p>
<div class="summary">Marta Ricci &middot; 42 line items &middot; 2PLA to 1PLB<em>3 lines need review</em></div>
<div class="actions"><span class="btn ghost">Cancel</span><span class="btn pri">Confirm approval</span></div></div>` : ''}</section>`;
};

const HTML = `<!doctype html>
<html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Libre+Caslon+Text&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>

<section class="screen" id="queue" style="height:620px"><div class="app">${side('STO approval')}
<div class="main"><h2 class="h">STO approval</h2><p class="sub">Pending requests awaiting your review</p>
<div class="tools"><div class="field sort" style="width:180px">Sort: Newest first ${I.caret}</div><div class="field" style="width:280px">${I.search}Search sender</div></div>
<div class="tablewrap"><table><tr><th style="width:150px">Received</th><th style="width:280px">Sender</th><th style="width:140px">Intake</th><th class="num" style="width:80px">Lines</th><th style="width:40px"></th><th style="width:150px">Status</th><th></th></tr>
${[['10 Jun 09:14', 'Marta Ricci', 'Excel', 42, ''], ['10 Jun 08:52', 'Luca Ferrante', 'Email', 8, ''], ['09 Jun 16:30', 'Giulia Conti', 'Excel', 61, 'review'], ['09 Jun 14:05', 'Paolo Marchetti', 'Email', 15, ''], ['09 Jun 11:20', 'Elena Villa', 'Excel', 30, '']]
  .map(([t, s, i, n, st]) => `<tr><td>${t}</td><td>${s}</td><td>${i}</td><td class="num">${n}</td><td></td><td><span class="pill${st ? ' ' + st : ''}">${st ? 'Under review' : 'Pending'}</span></td>${view}</tr>`).join('\n')}
</table></div></div></div></section>

<section class="screen dim" id="review"><div class="modal" style="left:150px;top:60px;width:1140px">
<h2>STO request &middot; Marta Ricci</h2><p class="desc" style="margin-bottom:16px">Review the extracted order, then approve or reject.</p>
<div class="meta"><div><b>Sender</b><span>marta.ricci@company.com</span></div><div><b>Forwarded</b><span>10 Jun 09:14</span></div><div><b>Intake path</b><span>Excel attachment</span></div><div><b>Subject</b><span>Plant North</span></div></div>
<div class="dl">${I.download}Download original email (and attachment)</div>
<div class="lineshead"><b>Extracted line items</b><span>42 line items &middot; 1 merged &middot; 3 need review</span></div>
<div class="tablewrap"><table class="rt"><tr><th class="code">Product code</th><th class="num" style="width:90px">Qty</th><th style="width:40px"></th><th style="width:130px">Batch</th><th style="width:130px">Source</th><th style="width:130px">Destination</th><th style="width:130px">Delivery</th><th style="width:190px">Flag</th></tr>
${[
  line('1000475', '1,200', HI),
  line('1000482', '3,200', MER + LO, 'parent'),
  line('1000482', '1,200', HI, 'child'),
  line('1000482', '2,000', LO, 'child'),
  line('1000517', '800', LO),
  line('1000540', '5,000', LO),
].join('\n')}
</table></div>
<p class="note">Excel intake shows batch numbers. For email-body intakes this column is hidden (batch comes from MES).</p>
<div class="actions"><span class="btn dline">Reject</span><span class="btn pri">Approve</span></div></div></section>

<section class="screen dim" id="approve"><div class="modal" style="left:500px;top:300px;width:440px">
<h2>Approve STO</h2><p class="desc">This creates the STO in SAP and emails the original sender. Review the flags before you confirm.</p>
<div class="summary">Marta Ricci &middot; 42 line items &middot; 2PLA to 1PLB<em>3 lines need review</em></div>
<div class="actions"><span class="btn ghost">Cancel</span><span class="btn pri">Confirm approval</span></div></div></section>

<section class="screen dim" id="reject"><div class="modal" style="left:500px;top:240px;width:440px">
<h2>Reject STO</h2><p class="desc">Choose a reason. This ends the automation and no STO is created in SAP.</p>
<label>Reason</label><div class="select">Select a reason ${I.caret}</div>
<div class="menu"><div>Field-rep error</div><div>Agent error</div><div>Duplicate</div></div>
<div class="actions"><span class="btn ghost">Cancel</span><span class="btn danger">Confirm rejection</span></div></div></section>

<section class="screen" id="history" style="height:560px"><div class="app">${side('Approval history')}
<div class="main"><h2 class="h">Approval history</h2><p class="sub">Approved, rejected, and SAP-failed requests</p>
<div class="tabs"><span class="on">All</span><span>Approved</span><span>Rejected</span><span>SAP failed</span></div>
<div class="tablewrap"><table><tr><th style="width:150px">Actioned</th><th style="width:190px">Sender</th><th style="width:100px">Intake</th><th style="width:140px">Status</th><th style="width:290px">Outcome</th><th>By</th><th></th></tr>
${[['10 Jun 09:20', 'Marta Ricci', 'Excel', 'ok', 'Approved', 'STO 4500031882', 'M. Ricci'], ['10 Jun 08:58', 'Luca Ferrante', 'Email', 'rej', 'Rejected', 'Duplicate', 'L. Ferrante'], ['09 Jun 16:40', 'Giulia Conti', 'Excel', 'fail', 'SAP failed', 'ME21N: material 1000482 blocked', 'G. Conti'], ['09 Jun 14:12', 'Paolo Marchetti', 'Email', 'ok', 'Approved', 'STO 4500031871', 'P. Marchetti'], ['09 Jun 11:35', 'Elena Villa', 'Excel', 'rej', 'Rejected', 'Field-rep error', 'E. Villa']]
  .map(([t, s, i, c, st, o, by]) => `<tr><td>${t}</td><td>${s}</td><td>${i}</td><td><span class="pill ${c}">${st}</span></td><td>${o}</td><td>${by}</td>${view}</tr>`).join('\n')}
</table></div></div></div></section>

<section id="legend" style="display:inline-block;padding:24px;background:#0e1110"><div class="legend">
<h3>HOW FLAGS WORK</h3><p class="lead">A line can carry more than one flag. Each answers a separate question.</p>
<div class="grp"><h4>CONFIDENCE <span>&middot; EVERY LINE, PARENT OR CHILD</span></h4>
<div class="row"><span>${HI}</span>Agent is confident in the extracted value.</div>
<div class="row"><span>${LO}</span>Agent is unsure. Verify against the source.</div></div>
<div class="grp"><h4>VALIDATION <span>&middot; CHECKED AGAINST SAP MASTER DATA</span></h4>
<div class="row"><span>${BAD}</span>Failed a master-data check (product, plant, or quantity threshold). Blocks approve.</div></div>
<div class="grp"><h4>MODIFIER <span>&middot; SYSTEM-ALTERED LINES ONLY</span></h4>
<div class="row"><span>${MER}</span>System summed duplicate material + batch lines. No &ldquo;original&rdquo; tag needed.</div></div>
</div></section>

${[['blocked', '1000517', '800', '1PLZ', BAD, 'off', 'bad'], ['allowed', '1000540', '5,000', '1PLB', LO, 'pri', '']].map(([id, code, qty, dest, flag, btn, cls]) => `<section id="${id}" class="cmp"><div class="modal">
<div class="tablewrap"><table class="rt"><tr><th>Product code</th><th class="num" style="width:70px">Qty</th><th style="width:116px">Destination</th><th style="width:176px">Flag</th></tr>
<tr${cls ? ` class="${cls}"` : ''}><td>${code}</td><td class="num">${qty}</td><td>${dest}</td><td class="flags">${flag}</td></tr></table></div>
<div class="actions"><span class="btn dline">Reject</span><span class="btn ${btn}">Approve</span></div></div></section>`).join('\n')}

<section id="reqs" style="display:inline-block;padding:24px;background:#0e1110"><div class="legend" style="padding-bottom:16px">
<h3 style="letter-spacing:0">User requirements</h3>
<ul>
<li>Approve is a deliberate, confirmed action: a summary of sender, line count, and route is shown before anything is committed.&nbsp; <span>[FR018]</span></li>
<li>Flagged lines are surfaced in the confirm step. Approve is not hard-gated, so a reviewer with context can still proceed.&nbsp; <span>[FR025, FR027]</span></li>
<li>Validation runs at intake, so flags are already present when the request is opened.&nbsp; <span>[FR025]</span></li>
<li>Confirming creates the STO in SAP and emails the original sender with the STO number.&nbsp; <span>[FR029, FR032]</span></li>
</ul></div></section>
${Object.keys(FLOW).flatMap((n) => [flow(n), flow(n, true)]).join('\n')}
</body></html>`;

/* name: [selector, padding of dimmed screen around it, file] */
const SHOTS = {
  queue: ['#queue', 0, 'queue'],
  review: ['#review .modal', 40, 'review'],
  approve: ['#approve .modal', 40, 'approve'],
  reject: ['#reject .modal', 40, 'reject'],
  history: ['#history', 0, 'history'],
  legend: ['#legend', 0, 'legend'],
  reqs: ['#reqs', 0, 'requirements'],
  blocked: ['#blocked', 0, 'blocked'],
  allowed: ['#allowed', 0, 'allowed'],
  ...Object.fromEntries(Object.keys(FLOW).flatMap((n) => [`flag-${n}`, `flag-${n}-phone`]).map((n) => [n, [`#${n}`, 0, n]])),
};

const only = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const dump = process.argv.includes('--html');
if (dump) { process.stdout.write(HTML); process.exit(0); }

const chromium = loadChromium('sto-shots.mjs');
const chromePath = findChrome();
const browser = await chromium.launch(chromePath ? { executablePath: chromePath } : {});
const sheet = async (deviceScaleFactor) => {
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor });
  await page.setContent(HTML, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  return page;
};
const [desk, phone] = await Promise.all([sheet(2), sheet(3)]);

const wanted = (...names) => !only.length || names.some((n) => only.includes(n));
const shoot = async (page, sel, pad, file) => {
  const bb = await page.locator(sel).boundingBox();
  const png = await page.screenshot({ fullPage: true, clip: { x: bb.x - pad, y: bb.y - pad, width: bb.width + 2 * pad, height: bb.height + 2 * pad } });
  /* Chromium's own encoder, as every capture on the site; it is not
     byte-stable across runs, so a retake moves bytes it did not change. */
  const [b64, w, h] = await page.evaluate(async (src) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
    return [c.toDataURL('image/webp', 0.9).split(',')[1], img.width, img.height];
  }, png.toString('base64'));
  fs.writeFileSync(path.join(OUT, `${file}.webp`), Buffer.from(b64, 'base64'));
  console.log(`img/sto/${file}.webp ${w}x${h}`);
};
for (const [name, [sel, pad, file]] of Object.entries(SHOTS)) {
  const page = name.endsWith('-phone') ? phone : desk;
  const { marks } = FLOW[name.replace(/^flag-|-phone$/g, '')] || {};
  if (wanted(name, file)) await shoot(page, sel, pad, file);
  if (!marks || !wanted(`${name}-clear`)) continue;
  await page.evaluate(() => document.body.classList.add('clear'));
  await shoot(page, sel, pad, `${file}-clear`);
  await page.evaluate(() => document.body.classList.remove('clear'));
  for (const [what, out] of marks) console.log(`  ${what}  ` + await page.evaluate(([s, w, o]) => {
    const f = document.querySelector(s).getBoundingClientRect(), b = document.querySelector(`${s} ${w}`).getBoundingClientRect();
    const pc = (n, of) => `${+(n / of * 100).toFixed(2)}%`;
    return `left: ${pc(b.left - o - f.left, f.width)}; top: ${pc(b.top - o - f.top, f.height)}; width: ${pc(b.width + 2 * o, f.width)}; height: ${pc(b.height + 2 * o, f.height)}`;
  }, [sel, what, out]));
}
await browser.close();
