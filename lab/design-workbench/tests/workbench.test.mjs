/* workbench.test.mjs -- Design Workbench, used in a real browser.

     node tests/workbench.test.mjs              every case
     node tests/workbench.test.mjs compare      cases whose name matches
     AXE=/path/to/axe.min.js node tests/...     also runs axe-core

   Every case presses its way through the interface from a fresh load and
   asserts what a person would see: text, focus, the file that downloads.
   None of them reaches into the modules.

   Needs playwright-core and a Chrome or Chromium:
     npm install --no-save playwright-core axe-core
   CHROME=/path/to/chrome if it is somewhere unusual. Without axe-core the
   axe cases are skipped and the run says so. */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { dataset as passdownData } from '../demo/passdown/data.js';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const { chromium } = require('playwright-core');
const CHROME = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
let AXE = process.env.AXE || null;
if (!AXE) { try { AXE = require.resolve('axe-core/axe.min.js'); } catch { AXE = null; } }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  /* The second application's page. It is written here and not kept as a
     file so that a folder of HTML pages does not gain one. */
  if (req.url.startsWith('/tests/second-app/app.html')) { res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><html lang="en"><title>Lamp</title><body><script type="module" src="app.js"></script></body></html>'); return; }
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
/* The plain address opens the handover. These cases were written against the
   payment approvals product, which is opened by name; the cases for the
   handover are at the foot of the file, and the last of the older ones
   swaps the first project for a third. */
const ALDER = `${ORIGIN}/index.html?project=alder`;
const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});

const cases = [];
const test = (name, body, opts = {}) => cases.push({ name, body, opts });
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
/* In Fit a record says the width the pane measured, which depends on the window. */
const PANE = 'Pane width, \\d+ px';
const like = (text, re, what = 'text') => { if (!re.test(text)) throw new Error(`${what} does not match ${re}: ${text.replace(/\s+/g, ' ').slice(0, 300)}`); };
const has = (text, part, what = 'text') => { if (!text.includes(part)) throw new Error(`${what} does not include "${part}": ${text.replace(/\s+/g, ' ').slice(0, 300)}`); };
const not = (text, part, what = 'text') => { if (text.includes(part)) throw new Error(`${what} includes "${part}"`); };

/* What the cases share. `app(i)` is the i-th live frame. */
function tools(page) {
  const t = {
    page,
    app: (i = 0) => page.frameLocator('.wb-iframe').nth(i),
    appText: async (i = 0) => (await t.app(i).locator('body').innerText()).replace(/\s+/g, ' '),
    nav: async (name) => { await page.locator('.wb-nav').getByRole('button', { name, exact: true }).click(); await page.waitForTimeout(250); },
    tab: async (name) => { await page.getByRole('tab', { name, exact: true }).click(); await page.waitForTimeout(150); },
    scenario: async (label) => { await page.getByRole('combobox', { name: 'Scenario', exact: true }).selectOption({ label }); await page.waitForTimeout(650); },
    settle: (ms = 650) => page.waitForTimeout(ms),
    step: async () => (await page.locator('.wb-step[aria-current="step"] .wb-step-name').innerText()),
  };
  return t;
}

/* ---------- The journey ---------- */
test('graphite: workspace navigation, recording focus, and independent preview themes', async ({ page, app, settle }) => {
  const shell = () => page.locator('#workbench').evaluate((el) => ({ background: getComputedStyle(document.body).backgroundColor, scheme: getComputedStyle(el).colorScheme }));
  const before = await shell();
  eq(before.scheme, 'dark', 'the shell uses native dark controls');
  await page.getByRole('navigation', { name: 'Workspace views' }).getByRole('button', { name: 'Design alternatives', exact: true }).click();
  await settle();
  eq(await page.locator('.wb-frame').count(), 3, 'workspace navigation opens every alternative');
  eq(await page.locator('#wb-nav').isVisible(), false, 'comparison keeps the project tree collapsed');
  await page.getByRole('button', { name: 'Record what you saw', exact: true }).click();
  await settle(200);
  eq(await page.locator('#wb-side').isVisible(), true, 'recording opens the inspector');
  eq(await page.locator('.wb-panel textarea').first().evaluate((el) => document.activeElement === el), true, 'recording focuses the observation field');
  await page.getByRole('button', { name: 'Show the preview in dark mode' }).click();
  await settle(300);
  eq(await app().locator('html').getAttribute('data-theme'), 'dark', 'preview can use dark mode');
  eq(await shell(), before, 'preview dark mode does not restyle the shell');
  await page.getByRole('button', { name: 'Show the preview in light mode' }).click();
  await settle(300);
  eq(await app().locator('html').getAttribute('data-theme'), 'light', 'preview returns to light mode');
  eq(await shell(), before, 'preview light mode does not restyle the shell');
});

test('opens on a working example, with a welcome that can be dismissed', async ({ page, appText }) => {
  has(await appText(), 'Awaiting your approval');
  has(await page.locator('.wb-tour').innerText(), 'Three designs worked. Which should ship?');
  await page.getByRole('button', { name: 'Look around' }).click();
  eq(await page.locator('.wb-tour').isHidden(), true, 'welcome hidden');
  await page.reload(); await page.waitForTimeout(700);
  eq(await page.locator('.wb-tour').isHidden(), true, 'welcome stays dismissed');
}, { welcome: true });

test('embedded in another page: no welcome card, and no link back to the page it is in', async ({ page }) => {
  await page.evaluate(() => localStorage.clear());
  await page.goto('about:blank'); await page.goto(`${ALDER}&embed#view=compare&vs=classic,signal`); await page.waitForTimeout(700);
  eq(await page.getByRole('button', { name: 'Look around' }).count(), 0, 'welcome card');
  eq(await page.getByRole('link', { name: 'Case study' }).count(), 0, 'case study link');
  eq(await page.locator('.wb-frame').count(), 2, 'both designs running');
  /* A frame is laid out narrow first and widens: the comparison keeps its room. */
  await page.setViewportSize({ width: 700, height: 800 }); await page.waitForTimeout(200);
  await page.setViewportSize({ width: 1216, height: 760 }); await page.waitForTimeout(300);
  eq(await page.locator('#wb-nav').isVisible(), false, 'navigation put away');
  eq(await page.locator('#wb-side').isVisible(), false, 'inspector put away');
});

test('journey: map drives the app, the app drives the map, and a branch completes it', async ({ page, app, step, settle, appText }) => {
  eq(await step(), 'Land', 'first step');
  await page.locator('.wb-step', { hasText: 'Find it' }).click(); await settle(200);
  has(await appText(), 'Bank changed');
  await app().getByRole('link', { name: 'PAY-2041' }).click(); await settle(200);
  eq(await step(), 'Read it', 'map follows the app');
  eq(await page.locator('.wb-step[data-state="locked"]').count(), 1, 'confirmation is locked');
  await app().getByRole('link', { name: 'Request changes' }).click(); await settle(200);
  eq(await step(), 'Request changes', 'map follows into the branch');
  await app().getByRole('textbox').fill('Please confirm the new bank account in writing.');
  await app().getByRole('button', { name: 'Send request' }).click(); await settle();
  eq(await step(), 'Confirmation', 'branch completes');
  has(await page.locator('.wb-journey-say').innerText(), 'Sent back to the submitter');
  has(await appText(), 'Changes requested on PAY-2041');
  await app().getByRole('button', { name: 'Undo' }).click(); await settle(200);
  eq(await page.locator('.wb-step[data-state="locked"]').count(), 1, 'undo reopens the fork');
  await page.getByRole('button', { name: 'Restart' }).click(); await settle();
  eq(await step(), 'Land', 'restart');
});

test('journey: each alternative can finish approval of the flagged payment', async ({ page, app, step, settle }) => {
  for (const alt of ['A, Payment details first', 'B, Review queue', 'C, Issues to review first']) {
    await page.getByRole('button', { name: alt }).click(); await settle(900);
    await page.getByRole('button', { name: 'Restart' }).click(); await settle();
    await page.locator('.wb-fork .wb-step', { hasText: 'Approve' }).click(); await settle(300);
    await app().getByRole('button', { name: /^Approve \$18,450/ }).click(); await settle(200);
    has(await app().locator('body').innerText(), 'Confirm that you verified the new bank account', alt);
    await app().getByRole('checkbox').check();
    await app().getByRole('button', { name: /^Approve \$18,450/ }).click(); await settle();
    eq(await step(), 'Confirmation', alt + ' completes');
  }
});

test('journey: a failed save keeps what was typed', async ({ page, app, step, settle, nav, appText }) => {
  await nav('Recover from a failed save'); await settle(900);
  eq(await step(), 'Write the note', 'first step');
  await app().getByRole('textbox').fill('The invoice is over the purchase order by $575.');
  await app().getByRole('button', { name: 'Send request' }).click(); await settle();
  eq(await step(), 'The save fails', 'failure moves the map');
  has(await appText(), 'Nothing was saved');
  eq(await app().getByRole('textbox').inputValue(), 'The invoice is over the purchase order by $575.', 'note kept');
  await page.locator('.wb-step', { hasText: 'Network returns' }).click(); await settle(400);
  eq(await app().getByRole('textbox').inputValue(), 'The invoice is over the purchase order by $575.', 'note kept after recovery');
  await app().getByRole('button', { name: 'Send request' }).click(); await settle();
  eq(await step(), 'Send again', 'retry completes');
});

test('journey: over the limit goes to the controller', async ({ page, app, settle, nav, appText, step }) => {
  await nav('Approve above the limit'); await settle(900);
  eq(await step(), 'Read it', 'first step');
  await page.locator('.wb-fork .wb-step', { hasText: 'Approve and send on' }).click(); await settle(300);
  await app().getByRole('button', { name: 'Approve and send on' }).click(); await settle();
  has(await appText(), 'With the controller');
  eq(await step(), 'Confirmation', 'completes');
});

/* ---------- Scenarios ---------- */
test('scenarios: every preset changes the running app, in every alternative', async ({ page, scenario, appText, nav, settle }) => {
  await nav('Scenarios');
  const expect = {
    'First-time user': ['New to approvals?'], 'Returning user': ['Corrected invoice attached'], 'Empty state': ['Nothing is waiting for you'],
    'Loading state': ['Loading payments'], 'Network failure': ['Payments could not load'], 'Restricted permissions': ['View only.'],
    'Unusually long content': ['formerly Kessler-Vandenhoek'], 'Validation errors': ['Choose a reason for rejecting'], 'Failed save': ['What needs to change?'],
  };
  for (const alt of ['A, Payment details first', 'B, Review queue', 'C, Issues to review first']) {
    await page.getByRole('button', { name: alt }).click(); await settle(600);
    for (const [name, parts] of Object.entries(expect)) { await scenario(name); for (const p of parts) has(await appText(), p, `${alt} / ${name}`); }
    await scenario('Large dataset'); has(await appText(), '480', `${alt} / Large dataset`);
  }
});

test('scenarios: small viewport and large text change the frame and put it back', async ({ page, scenario, nav }) => {
  await nav('Scenarios');
  const frame = async () => page.locator('.wb-iframe').first().evaluate((f) => [f.contentWindow.innerWidth, getComputedStyle(f.contentDocument.documentElement).fontSize]);
  await scenario('Small viewport'); eq(await frame(), [320, '16px'], 'small');
  await scenario('Increased text size'); eq((await frame())[1], '32px', 'large text');
  await scenario('Typical week'); eq((await frame())[1], '16px', 'restored text'); eq((await frame())[0] > 600, true, 'restored width');
});

test('scenarios: 320 pixels with text at 200 percent scrolls nowhere, in every alternative', async ({ page, settle }) => {
  /* The decision forms are in the list because one of them is a dialog, and a
     dialog can scroll sideways inside its own box while the page does not. */
  const routes = ['/', '/payments', '/payments/PAY-2041', '/payments/PAY-2041/approve', '/payments/PAY-2046/request-changes', '/payments/PAY-2042/reject'];
  for (const alt of ['classic', 'focus', 'signal']) for (const route of routes) {
    await page.goto('about:blank'); await page.goto(`${ALDER}#view=screens&alt=${alt}&vp=small&scale=2&route=${encodeURIComponent(route)}`); await settle(800);
    const html = page.frameLocator('.wb-iframe').first().locator('html');
    eq(await html.evaluate((el) => el.scrollWidth - el.clientWidth), 0, `${alt} ${route} overflow`);
    eq(await html.evaluate((el) => [...el.querySelectorAll('body *')].filter((x) => x.clientWidth > 1 && x.scrollWidth > x.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(x).overflowX) && !x.matches('pre, table, textarea, input, select') && !x.querySelector('table, pre')).map((x) => x.tagName.toLowerCase() + '.' + x.className)), [], `${alt} ${route} overflow inside the page`);
    if (alt === 'classic' && route.endsWith('/approve')) {
      eq(await html.evaluate((el) => !!el.querySelector('dialog[open]')), true, 'the approval dialog is open');
    }
  }
});

test('scenarios: a custom combination is named, linked, and restored from the link', async ({ page, nav, settle, appText }) => {
  await nav('Scenarios');
  await page.getByLabel('Person').selectOption('restricted'); await settle();
  eq(await page.getByRole('combobox', { name: 'Scenario', exact: true }).inputValue(), 'restricted', 'recognized as a preset');
  await page.getByLabel('Data', { exact: true }).selectOption('large'); await settle();
  eq(await page.getByRole('combobox', { name: 'Scenario', exact: true }).inputValue(), 'custom', 'custom');
  const url = page.url();
  await page.goto('about:blank'); await page.goto(url); await settle(900);
  eq(await page.getByLabel('Person').inputValue(), 'restricted', 'person restored');
  eq(await page.getByLabel('Data', { exact: true }).inputValue(), 'large', 'data restored');
  has(await appText(), 'Sam Ortiz');
});

/* ---------- Comparison ---------- */
test('compare: synced frames follow each other, independent ones do not', async ({ page, app, nav, settle, appText }) => {
  await nav('Design alternatives'); await settle(900);
  eq(await page.locator('.wb-iframe').count(), 3, 'it opens on every design the project has, each a live frame');
  eq(await page.getByRole('group', { name: 'Designs shown', exact: true }).getByRole('button', { pressed: true }).allInnerTexts(), ['A', 'B', 'C'], 'and the toolbar has every letter pressed');
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=compare&vs=classic,focus`); await settle(900);
  await page.getByLabel('Right alternative', { exact: true }).selectOption('signal'); await settle(900);
  await app(0).getByRole('link', { name: 'Payments', exact: true }).click(); await settle(200);
  await app(0).getByRole('link', { name: 'PAY-2046' }).click(); await settle(300);
  has(await appText(1), 'Castell Industrial Gas', 'the other frame');
  await app(0).getByRole('link', { name: 'Reject' }).click(); await settle(200);
  await app(0).getByRole('radio', { name: 'Wrong amount' }).check();
  await app(0).getByRole('button', { name: 'Reject payment' }).click(); await settle(900);
  has(await appText(0), 'Rejected PAY-2046.'); has(await appText(1), 'Rejected PAY-2046.');
  await page.getByRole('button', { name: 'Sync' }).click(); await settle(300);
  await app(0).getByRole('link', { name: 'Dashboard' }).click(); await settle(300);
  has(await appText(1), 'Castell Industrial Gas', 'independent frame stays put');
  await page.getByRole('button', { name: 'Show the preview in dark mode' }).click(); await settle(300);
  has(await appText(1), 'Castell Industrial Gas', 'and stays put when the theme changes');
});

test('compare: evaluation exports, and nothing is scored or chosen for you', async ({ page, nav, settle }) => {
  /* A review of two of the three: the third is not in what it exports. */
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=compare&vs=classic,focus`); await settle(900);
  const copyIt = async () => { const [d] = await Promise.all([page.waitForEvent('download'), page.locator('.wb-panel').getByRole('button', { name: 'Download .md' }).click()]); return fs.readFileSync(await d.path(), 'utf8'); };
  eq(await page.locator('.wb-inspector').isVisible(), false, 'the previews get the room: the inspector starts closed');
  await page.getByLabel('Right alternative', { exact: true }).selectOption('signal'); await settle(900);
  await page.getByRole('button', { name: 'Record what you saw' }).click(); await settle(200);
  eq(await page.evaluate(() => document.activeElement.tagName), 'TEXTAREA', 'focus lands on the first observation');
  let md = await copyIt();
  has(md, 'Not chosen yet.'); has(md, 'Nothing recorded yet.');
  /* Observations and the task's questions come before the general criteria. */
  const order = await page.locator('.wb-panel').evaluate((el) => [...el.querySelectorAll('h2, summary')].map((x) => x.textContent));
  eq(order, ['What you saw', 'Questions for this task', 'Direction', 'Broader criteria (7)'], 'order of the evaluation');
  await page.locator('.wb-panel').getByRole('textbox', { name: 'A, Payment details first' }).fill('The change is below the line items.');
  await page.getByRole('radiogroup', { name: 'Does the reviewer meet the bank change before they can approve?, A, Payment details first' }).getByLabel('No', { exact: true }).check();
  await page.locator('.wb-panel summary').click();
  eq(await page.locator('.wb-more .wb-criterion legend').allInnerTexts(), ['Clarity', 'Usability', 'Accessibility', 'Consistency', 'Efficiency', 'Error recovery', 'Fit for the person'], 'criteria');
  await page.getByRole('radiogroup', { name: 'Clarity, A, Payment details first' }).getByLabel('Mixed').check();
  eq(await page.getByRole('radiogroup', { name: 'Direction' }).getByRole('radio').count(), 6, 'three alternatives, a combination, another iteration, or not yet');
  await page.getByRole('radiogroup', { name: 'Direction' }).getByLabel('C, Issues to review first').check();
  await page.getByLabel('Why').fill('The exception is the reason someone is looking.');
  md = await copyIt();
  like(md, new RegExp(`### In: Typical week · ${PANE} · 100% text`)); has(md, '**A, Payment details first.** The change is below the line items.');
  has(md, '| Does the reviewer meet the bank change before they can approve? | No | Not checked |');
  has(md, '| Clarity | Mixed | Not checked |'); has(md, '**C, Issues to review first.** The exception is the reason someone is looking.');
  await page.getByRole('button', { name: 'Record as a decision' }).click(); await settle(200);
  eq(await page.getByLabel('Title').inputValue(), 'Direction: C, Issues to review first', 'decision seeded');
  const seen = await page.getByLabel('What was observed').inputValue();
  like(seen, new RegExp(`In Typical week · ${PANE} · 100% text, A, Payment details first: The change is below the line items\\.`), 'evidence carried into the decision, with the width it was seen at');
  has(seen, 'A, Payment details first: no', 'answers carried into the decision');
  not(await page.getByLabel('Alternatives considered').inputValue(), 'B, Review queue', 'only the alternatives that were reviewed');
  await page.getByRole('button', { name: 'Open the review' }).click(); await settle(500);
  eq(await page.locator('.wb-iframe').count(), 2, 'the decision links back to its review');
});

test('compare: a review belongs to its conditions, and each condition keeps its own', async ({ page, nav, scenario, settle }) => {
  await nav('Design alternatives'); await settle(600);
  eq(await page.locator('.wb-cond').getByRole('combobox').count(), 2, 'text size and the scenario, over the previews');
  await page.getByRole('button', { name: 'Scenario details' }).click();
  eq(await page.locator('.wb-cond').getByRole('combobox').count(), 6, 'and the scenario’s four parts, one press away');
  await page.getByRole('button', { name: 'Scenario details' }).click();
  await page.getByRole('button', { name: 'Record what you saw' }).click(); await settle(200);
  const clarity = page.getByRole('radiogroup', { name: 'Clarity, A, Payment details first' });
  await page.locator('.wb-panel summary').click();
  await clarity.getByLabel('Strong').check();
  await page.locator('.wb-panel').getByRole('textbox', { name: 'A, Payment details first' }).fill('Reads well with a full queue.');
  /* Change the scenario without leaving the comparison. */
  await scenario('Empty state'); await settle(400);
  like(await page.locator('.wb-cond-now').innerText(), new RegExp(`Empty state · ${PANE} · 100% text`));
  eq(await page.locator('.wb-panel').getByRole('textbox', { name: 'A, Payment details first' }).inputValue(), '', 'the observation did not follow into another scenario');
  await page.locator('.wb-panel summary').click();
  eq(await clarity.getByLabel('Not checked').isChecked(), true, 'nor did the rating');
  has(await page.locator('.wb-panel').innerText(), 'Also reviewed');
  has(await page.locator('.wb-cond').innerText(), '1 set of conditions reviewed');
  await page.locator('.wb-panel').getByRole('textbox', { name: 'A, Payment details first' }).fill('Says nothing is waiting.');
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('.wb-panel').getByRole('button', { name: 'Download .md' }).click()]);
  const md = fs.readFileSync(await d.path(), 'utf8');
  const full = md.search(new RegExp(`### In: Typical week · ${PANE} · 100% text`)); const empty = md.search(new RegExp(`### In: Empty state · ${PANE} · 100% text`));
  eq(full > 0 && empty > full, true, 'both conditions are in the export, each under its own name');
  has(md.slice(full, empty), 'Reads well with a full queue.'); has(md.slice(full, empty), '| Clarity | Strong |'); has(md.slice(empty), 'Says nothing is waiting.');
  not(md.slice(empty), 'Strong', 'the empty state');
  await page.locator('.wb-panel').getByRole('button', { name: 'Go there' }).click(); await settle(600);
  eq(await page.locator('.wb-panel').getByRole('textbox', { name: 'A, Payment details first' }).inputValue(), 'Reads well with a full queue.', 'going back restores the conditions and what was written in them');
});

test('compare: says what is compared, what each design is trying, and what to look for', async ({ page, nav, scenario, settle }) => {
  await nav('Design alternatives'); await settle(700);
  const brief = async () => (await page.locator('.wb-brief').innerText()).replace(/\s+/g, ' ');
  eq(await page.locator('.wb-brief-title').innerText(), 'Which approach helps you notice the bank-account change, understand its significance, and make an informed decision?', 'the question is the strip’s heading');
  has(await brief(), 'Kept the same The same payment, the same information, and the same decision, presented through different design patterns. User goal Review a payment and decide whether to approve it, request changes, or reject it.');
  not(await brief(), 'Situation', 'no situation is claimed on a screen the project names none for');
  eq(await page.locator('.wb-frame-pick').evaluateAll((els) => els.map((e) => e.selectedOptions[0].text)), ['A, Payment details first', 'B, Review queue', 'C, Issues to review first'], 'each pane keeps its letter and says its strategy, on its own picker');
  eq(await page.locator('.wb-frame-about').allInnerTexts(), ['A conventional record-based layout that gives the reviewer a complete view of the payment.', 'A queue the reviewer works through. Payments open one at a time, with only what the decision needs, and the next one opens after each decision.', 'An exception-focused layout that brings potential concerns forward before the reviewer makes a decision.'], 'and what it is trying, under the name');
  eq(await page.getByLabel('Right alternative', { exact: true }).locator('option').allInnerTexts(), ['A, Payment details first', 'B, Review queue', 'C, Issues to review first'], 'the same names in the pickers');
  has(await page.getByRole('button', { name: 'Sync' }).getAttribute('title'), 'Navigation and decisions stay synchronized', 'the sync sentence');
  /* On the screen the project names, the strip states the situation, each
     pane says where its design puts things, and each pane reports whether
     the bank change is on its screen. The report is measured: it changes
     when the page is scrolled. */
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=compare&vs=classic%2Csignal&route=${encodeURIComponent('/payments/PAY-2041')}`); await settle(900);
  has(await brief(), 'Situation Kessler Fastener Supply’s bank account changed 3 days before this $18,450 payment was submitted.');
  eq(await page.locator('.wb-frame-about').allInnerTexts(), ['Decision buttons first, then the full record. The bank change is in the third section, below the line items.', 'The bank change first, with both accounts. The decision buttons follow it, and the full record opens below them.'], 'what differs, per pane');
  eq(await page.locator('.wb-frame-find').allInnerTexts(), ['Bank change is further down ↓', 'Bank change in view'], 'where the bank change is, per pane');
  await page.frameLocator('.wb-frame[data-alt="classic"] iframe').locator('.al-exception').first().scrollIntoViewIfNeeded(); await settle(300);
  eq(await page.locator('.wb-frame-find').first().innerText(), 'Bank change in view', 'the report follows the scroll');
  await page.locator('.wb-brief-toggle').click(); await settle(200);
  eq(await page.locator('.wb-brief-title').isVisible(), true, 'the question stays when the strip is put away');
  eq(await page.locator('.wb-brief-facts').isVisible(), false, 'and the facts under it go');
  await page.locator('.wb-brief-toggle').click();
  /* The question follows the scenario, and is kept with what is recorded. */
  await scenario('Empty state'); await settle(300);
  has(await brief(), 'Which approach makes it clear that nothing is waiting, and what to do next?');
  await page.getByRole('button', { name: 'Record what you saw' }).click(); await settle(200);
  has(await page.locator('.wb-eval-q').innerText(), 'Which approach makes it clear that nothing is waiting', 'the inspector asks the same question over the observation fields');
  await page.locator('.wb-panel').getByRole('textbox', { name: 'A, Payment details first' }).fill('Says nothing is waiting.');
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('.wb-panel').getByRole('button', { name: 'Download .md' }).click()]);
  has(fs.readFileSync(await d.path(), 'utf8'), '**What was evaluated.** Which approach makes it clear that nothing is waiting, and what to do next?', 'the export');
  await page.getByRole('button', { name: 'Maximize the preview' }).click(); await settle(200);
  eq(await page.locator('.wb-brief').isVisible(), false, 'maximizing gives the strip’s room to the previews');
});

test('compare: every alternative gives the reviewer the same facts about the flagged payment', async ({ page, settle }) => {
  /* Placement differs by design. What is available must not: the change, both
     accounts, when and how it changed, what to confirm, and the record. */
  const facts = ['Bank details changed', 'First Prairie Bank •••• 4821', 'Coastline Federal •••• 7730', 'Changed Dec 1', 'vendor portal', 'Call the vendor on a number already on file and confirm the new account.',
    'INV-88213', 'PO-5521', 'Marcus Bell', '$18,450.00', 'Q4 restock of M8 and M10 hardware for line 3.', 'M8 hex bolts, zinc, 5,000 ct', 'Approve', 'Request changes', 'Reject'];
  for (const alt of ['classic', 'focus', 'signal']) {
    await page.goto('about:blank'); await page.goto(`${ALDER}#view=screens&alt=${alt}&route=${encodeURIComponent('/payments/PAY-2041')}`); await settle(800);
    const text = (await page.frameLocator('.wb-iframe').first().locator('body').evaluate((el) => el.textContent)).replace(/\s+/g, ' ');
    for (const f of facts) has(text, f, `${alt}, on the payment`);
    await page.frameLocator('.wb-iframe').first().getByRole('link', { name: /^Approve/ }).click(); await settle(300);
    has((await page.frameLocator('.wb-iframe').first().locator('body').innerText()).replace(/\s+/g, ' '), 'I confirmed the new bank account with the vendor by phone.', `${alt}, the same confirmation before approval`);
  }
});

test('compare: one alternative at a time keeps both running, at the same viewport', async ({ page, app, nav, settle, appText }) => {
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=compare&vs=classic,focus`); await settle(900);
  const widths = async () => page.locator('.wb-frame-box').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
  const [side] = await widths();
  has(await page.locator('.wb-frame-size').first().innerText(), `Pane width, ${side - 2} px`, 'the caption says the product is laid out for the pane');
  const letter = (name) => page.getByRole('group', { name: 'Designs shown', exact: true }).getByRole('button', { name, exact: true });
  const pressed = () => page.getByRole('group', { name: 'Designs shown', exact: true }).getByRole('button', { pressed: true }).allInnerTexts();
  eq(await page.getByRole('group', { name: 'Designs shown', exact: true }).getByRole('button').allInnerTexts(), ['A', 'B', 'C'], 'a letter for every design, and nothing else');
  eq(await pressed(), ['A', 'B'], 'the pressed letters are the pair on screen');
  await letter('A, Payment details first').click(); await settle(300);
  eq(await page.locator('.wb-frame:visible').count(), 1, 'one frame shown');
  eq(await pressed(), ['B'], 'and its letter is the one pressed');
  eq((await widths()).filter(Boolean)[0] > side * 1.8, true, 'and it has the whole width');
  await app(1).getByRole('link', { name: /Start reviewing/ }).click(); await settle(400);
  await letter('B, Review queue').click(); await settle(300);
  eq(await pressed(), ['B'], 'the last design shown stays shown');
  eq(await page.locator('.wb-frame:visible').count(), 1, 'and the stage did not empty');
  await letter('A, Payment details first').click(); await settle(300);
  eq(await page.locator('.wb-frame:visible').count(), 2, 'both again');
  not(await appText(0), 'Awaiting your approval', 'the hidden one followed, so it comes back on the same screen');
  await letter('B, Review queue').click(); await settle(300);
  await page.getByRole('button', { name: 'Desktop, 1280 by 800' }).click(); await settle(300);
  has(await page.locator('.wb-frame:visible .wb-frame-size').innerText(), 'Desktop, 1280 × 800, shown at', 'a fixed viewport says its size and its scale');
  await letter('C, Issues to review first').click(); await settle(900);
  eq(await page.locator('.wb-frame:visible').evaluateAll((els) => els.map((e) => e.dataset.alt).join()), 'classic,signal', 'a design outside the pair joins the one shown, in the project’s order');
  eq(await pressed(), ['A', 'C'], 'and the letters say which two');
  await letter('B, Review queue').click(); await settle(900);
  eq(await page.locator('.wb-frame:visible').evaluateAll((els) => els.map((e) => e.dataset.alt).join()), 'classic,focus,signal', 'every letter pressed puts every design side by side, in the project’s order');
  await letter('A, Payment details first').click(); await settle(300);
  eq(await page.locator('.wb-frame:visible').evaluateAll((els) => els.map((e) => e.dataset.alt).join()), 'focus,signal', 'and a letter released takes its design off');
});

/* ---------- Decisions and the agent ---------- */
test('decisions: saved, reloaded, and exported three ways', async ({ page, nav, settle }) => {
  await nav('Design decisions');
  has(await page.locator('.wb-page').innerText(), 'No decisions recorded yet.');
  await page.getByRole('button', { name: 'New decision' }).click();
  eq(await page.evaluate(() => document.activeElement.id), 'wb-d-title', 'focus on the title');
  await page.getByLabel('Title').fill('Exceptions first');
  await page.getByLabel('The decision').fill('Show exceptions above the record.');
  await page.getByLabel('Why').fill('They are the reason for the review.');
  await page.getByLabel('Constraints').fill('Bank confirmation stays');
  await page.reload(); await settle(600);
  eq(await page.getByLabel('Title').inputValue(), 'Exceptions first', 'persists');
  await page.getByRole('button', { name: 'Export agent guidelines' }).click();
  has(await page.locator('.wb-export textarea').inputValue(), 'No accepted decisions yet.');
  await page.getByLabel('Status').selectOption('accepted');
  await page.getByRole('button', { name: 'Export agent guidelines' }).click();
  has(await page.locator('.wb-export textarea').inputValue(), '- **Show exceptions above the record.** Why: They are the reason for the review.');
  await page.getByRole('button', { name: 'Export Markdown' }).click();
  has(await page.locator('.wb-export textarea').inputValue(), '## Exceptions first');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  eq(JSON.parse(await page.locator('.wb-export textarea').inputValue()).decisions[0].title, 'Exceptions first', 'json');
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Press again to delete' }).click();
  has(await page.locator('.wb-page').innerText(), 'No decisions recorded yet.');
  /* The empty log offers the project's worked example. */
  await page.getByRole('button', { name: 'Open an example decision' }).click(); await settle(200);
  eq(await page.getByLabel('Title').inputValue(), 'Example: lead with the exception', 'the example opens as a decision');
  has(await page.getByLabel('Why').inputValue(), 'The exception is the reason a person is reviewing at all.');
});

test('agent: a note becomes a prompt that carries its context', async ({ page, nav, tab, scenario, settle }) => {
  await nav('Scenarios'); await scenario('Restricted permissions');
  await tab('Notes');
  await page.getByLabel('What did you see?').fill('The view-only message does not say who to ask by name.');
  await page.getByRole('button', { name: 'Save note' }).click();
  await page.getByRole('button', { name: 'Send to agent' }).click(); await settle(300);
  await page.getByLabel('The outcome you want').fill('The reviewer knows who can decide.');
  await page.getByLabel('Acceptance criteria').fill('The message names a person\nThe name is text, not only a link');
  const prompt = await page.locator('#wb-prompt').inputValue();
  /* Fit is not "full width": the note was written with this panel open, and
     the brief gives the width the product was actually laid out at. */
  const seenAt = Math.round(await page.locator('.wb-frame-box').first().evaluate((e) => e.clientWidth));
  has(prompt, `Viewport: Fit to the pane, ${seenAt} px wide`, 'the brief gives the measured width');
  not(prompt, 'full width', 'prompt');
  for (const part of ['## Where', 'at route `/payments/PAY-2041`', 'demo/alder/views/classic.js', 'Restricted permissions', 'user: restricted', 'does not say who to ask by name', '- [ ] The message names a person', '## Design system constraints', '## Accessibility requirements', '## Leave unchanged', 'stop and ask']) has(prompt, part, 'prompt');
  not(prompt, 'undefined', 'prompt');
  /* The brief stays aimed at where the note was written. */
  await tab('Scenario'); await scenario('Failed save'); await settle(300);
  await tab('Agent');
  const later = await page.locator('#wb-prompt').inputValue();
  for (const part of ['at route `/payments/PAY-2041`', 'Restricted permissions', 'user: restricted', 'recorded as a problem']) has(later, part, 'prompt, after moving on');
  for (const part of ['PAY-2046', 'Failed save', 'network: drop']) not(later, part, 'prompt, after moving on');
  has(await page.locator('.wb-panel').innerText(), 'not at the screen you are on now');
  /* A second note starts a clean brief: nothing of the first one is left. */
  await tab('Notes');
  await page.getByLabel('What did you see?').fill('The failure message does not say the note was kept.');
  await page.getByRole('button', { name: 'Save note' }).click();
  eq(await page.getByRole('button', { name: 'Add to current brief' }).count(), 1, 'the new note can be added to the brief in progress, on purpose');
  await page.getByRole('button', { name: 'Send to agent' }).first().click(); await settle(300);
  const second = await page.locator('#wb-prompt').inputValue();
  for (const part of ['at route `/payments/PAY-2046/request-changes`', 'Failed save', 'does not say the note was kept']) has(second, part, 'second brief');
  for (const part of ['names a person', 'who can decide', 'who to ask by name', 'Restricted permissions']) not(second, part, 'second brief');
  await page.getByRole('button', { name: 'Use the current screen instead' }).click();
  has(await page.locator('.wb-panel').innerText(), 'Aimed at the screen you are on');
  await page.getByLabel(/Design system constraints/).uncheck();
  not(await page.locator('#wb-prompt').inputValue(), '## Design system constraints', 'prompt');
});

test('agent: a decision becomes a brief that carries its reason, constraints, and open questions', async ({ page, settle }) => {
  /* A review at a phone width, with C preferred, recorded as a decision. */
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=compare&vs=classic%2Csignal&vp=mobile&route=%2Fpayments%2FPAY-2041`); await settle(900);
  await page.getByRole('button', { name: 'Record what you saw' }).click(); await settle(200);
  await page.getByRole('radio', { name: /^C, / }).check();
  await page.getByRole('button', { name: 'Record as a decision' }).click(); await settle(300);
  await page.getByLabel('Why').fill('The bank change is the reason a person is reviewing at all.');
  await page.getByLabel('Constraints').fill('The bank-change confirmation stays required before approval');
  await page.getByLabel('Open questions').fill('Does leading with exceptions make a clean payment look safer than it is?');
  await page.getByLabel('Acceptance criteria').fill('On a 390-pixel screen, the bank change is visible without scrolling');
  await page.getByLabel('Status').selectOption('accepted');
  has(await page.locator('.wb-page').innerText(), 'aimed at the design it chose', 'the decision says where its brief is aimed');
  await page.getByRole('button', { name: 'Create agent brief' }).click(); await settle(500);
  /* The designer lands on the chosen design, in the conditions of the review. */
  has(await page.locator('.wb-panel').innerText(), 'From the decision “Direction: C, ', 'the brief names its decision');
  has(await page.locator('.wb-panel').innerText(), '1 constraint and 1 open question', 'and says what it carries');
  has(await page.locator('.wb-panel').innerText(), 'Other accepted decisions (0)', 'the decision is not counted twice');
  has(await page.locator('.wb-context').innerText(), 'C, ', 'aimed at C');
  has(await page.locator('.wb-context').innerText(), '390', 'at the phone width');
  eq(await page.locator('.wb-panel').getByLabel('Acceptance criteria').inputValue(), 'On a 390-pixel screen, the bank change is visible without scrolling', 'criteria carried into the form');
  const prompt = await page.locator('#wb-prompt').inputValue();
  for (const part of ['Carries out a design decision recorded on', '(accepted)', 'Chosen design alternative: **C, ', 'demo/alder/views/signal.js', 'Mobile, 390', '## The outcome wanted\n\nBuild this task as alternative C', '## Why it was decided\n\nThe bank change is the reason', '## Acceptance criteria\n\n- [ ] On a 390-pixel screen', '## Constraints from the decision', '- The bank-change confirmation stays required before approval', '## Open questions', 'Do not settle them yourself', '- Does leading with exceptions']) has(prompt, part, 'prompt from a decision');
  for (const part of ['undefined', '## Decisions already made', 'demo/alder/views/classic.js']) not(prompt, part, 'prompt from a decision');
  /* The prompt reads the decision as it stands, and can let go of it. */
  await page.getByRole('button', { name: 'Open the decision' }).click(); await settle(300);
  await page.locator('.wb-page').getByLabel('Constraints').fill('The bank-change confirmation stays required before approval\nThe audit entry names who confirmed');
  await page.getByRole('button', { name: 'Create agent brief' }).click();
  has(await page.getByRole('button', { name: 'Replace the brief in progress' }).innerText(), 'Replace', 'a brief in progress is not replaced on one press');
  await page.getByRole('button', { name: 'Replace the brief in progress' }).click(); await settle(500);
  has(await page.locator('#wb-prompt').inputValue(), '- The audit entry names who confirmed', 'a later constraint reaches the prompt');
  await page.getByRole('button', { name: 'Detach it' }).click();
  const loose = await page.locator('#wb-prompt').inputValue();
  for (const part of ['## Constraints from the decision', '## Open questions', 'Carries out a design decision']) not(loose, part, 'detached prompt');
  has(loose, '## Decisions already made', 'detached, the accepted decision is a standing one again');
  has(loose, 'Must not break: The bank-change confirmation stays required before approval; The audit entry names who confirmed.', 'and a standing decision keeps its constraints');
});

test('agent: a brief from a payment review stays aimed at the payment after a trip to another scenario', async ({ page, scenario, settle }) => {
  /* The audit's steps: a note on PAY-2041 in A and C, to Empty and back,
     which leaves the previews on Home, then a decision and its brief. */
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=compare&vs=classic%2Csignal&route=%2Fpayments%2FPAY-2041`); await settle(900);
  await page.getByRole('button', { name: 'Record what you saw' }).click(); await settle(200);
  await page.locator('.wb-panel').getByRole('textbox', { name: 'C, Issues to review first' }).fill('The bank-change warning sits right above Approve.');
  await scenario('Empty state'); await scenario('Typical week'); await settle(400);
  eq(await page.evaluate(() => new URLSearchParams(location.hash.slice(1)).get('route')), null, 'the previews are back on Home');
  await page.getByRole('radio', { name: /^C, / }).check();
  await page.getByRole('button', { name: 'Record as a decision' }).click(); await settle(300);
  await page.getByRole('button', { name: 'Create agent brief' }).click(); await settle(500);
  const prompt = await page.locator('#wb-prompt').inputValue();
  has(prompt, 'route `/payments/PAY-2041`', 'the brief is aimed at the payment the note was about');
  not(prompt, 'route `/`', 'not at Home');
  not(prompt, 'which one this change is for', 'one screen needs no question');
});

test('agent: a decision from several screens makes the brief ask which one', async ({ page, scenario, settle }) => {
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=compare&vs=classic%2Csignal&route=%2Fpayments%2FPAY-2041`); await settle(900);
  await page.getByRole('button', { name: 'Record what you saw' }).click(); await settle(200);
  await page.locator('.wb-panel').getByRole('textbox', { name: 'C, Issues to review first' }).fill('The bank change leads.');
  await scenario('Empty state'); await settle(300);
  await page.locator('.wb-panel').getByRole('textbox', { name: 'C, Issues to review first' }).fill('Says nothing is waiting.');
  await page.getByRole('radio', { name: /^C, / }).check();
  await page.getByRole('button', { name: 'Record as a decision' }).click(); await settle(300);
  await page.getByRole('button', { name: 'Create agent brief' }).click(); await settle(500);
  has(await page.locator('#wb-prompt').inputValue(), 'Before changing anything, ask which screen it is.', 'two screens, no target chosen');
  await page.locator('#wb-brief-screens').getByRole('button', { name: 'Payment details' }).click(); await settle(200);
  const picked = await page.locator('#wb-prompt').inputValue();
  has(picked, 'route `/payments/PAY-2041`', 'aimed where the designer picked');
  has(picked, 'The designer chose the screen above.', 'and says it was chosen');
});

test('compare: acting in one design keeps focus in that design', async ({ page, app, settle }) => {
  const frameWithFocus = () => page.evaluate(() => [...document.querySelectorAll('.wb-iframe')].indexOf(document.activeElement));
  for (const i of [1, 0]) {
    await page.goto('about:blank'); await page.goto(`${ALDER}#view=compare&vs=classic%2Csignal&route=%2Fpayments%2FPAY-2041`); await settle(900);
    await app(i).getByRole('link', { name: 'Approve', exact: true }).first().focus();
    await page.keyboard.press('Enter'); await settle(800);
    eq(await frameWithFocus(), i, `after Approve in pane ${i}, focus stays in that pane`);
    /* A puts its decision in a dialog and C on the page, so focus is on the
       dialog's first control in A and on the heading in C: in either, not
       lost to the body. */
    const inner = await page.evaluate((n) => document.querySelectorAll('.wb-iframe')[n].contentDocument.activeElement?.tagName, i);
    eq(inner, i === 0 ? 'INPUT' : 'H1', `on a control or heading inside pane ${i}`);
    eq(await page.evaluate((n) => !!document.querySelectorAll('.wb-iframe')[n].contentDocument.querySelector('dialog[open]'), 0), true, 'and A shows its dialog either way');
    await page.keyboard.press('Escape'); await settle(800);
    eq(await frameWithFocus(), i, `Escape in pane ${i} keeps focus there`);
    eq(await page.evaluate((n) => document.querySelectorAll('.wb-iframe')[n].contentDocument.activeElement?.tagName, i) !== 'BODY', true, `and on something inside pane ${i}`);
  }
});

test('compare: the empty scenario asks about an empty queue, not a bank change', async ({ page, nav, scenario, settle }) => {
  await nav('Design alternatives'); await settle(600);
  await page.getByRole('button', { name: 'Record what you saw' }).click(); await settle(200);
  has(await page.locator('.wb-panel').innerText(), 'Does the reviewer meet the bank change before they can approve?', 'typical week');
  await scenario('Empty state'); await settle(300);
  const text = await page.locator('.wb-panel').innerText();
  has(text, 'Is it clear that no payment is waiting for a decision?', 'empty');
  not(text, 'bank change', 'empty');
  has(await page.locator('.wb-brief').innerText(), 'find earlier decisions', 'the strip states the empty queue’s goal');
});

/* ---------- Components, tokens, accessibility ---------- */
test('components and tokens come from the running application', async ({ page, app, nav, settle }) => {
  await nav('Components'); await settle(400);
  await page.getByLabel('label', { exact: true }).fill('Pay now');
  eq(await page.evaluate(() => document.activeElement.tagName), 'INPUT', 'typing keeps focus');
  await page.getByLabel('variant').selectOption('danger'); await settle(200);
  eq(await app().locator('.al-btn--danger').innerText(), 'Pay now', 'property reaches the component');
  for (const c of ['Status', 'Exception', 'Decision form', 'Confirmation', 'Empty, loading, and error states']) { await nav(c); eq(await app().locator('.al-specimen').count(), 1, c); }
  await nav('Design tokens');
  has(await page.locator('.wb-page').innerText(), '--al-accent'); has(await page.locator('.wb-page').innerText(), '#8fa3ff');
});

test('accessibility: findings come from the live screen and can be shown on it', async ({ page, app, nav, settle }) => {
  await nav('Accessibility'); await settle(800);
  has(await page.locator('.wb-panel').innerText(), 'a clean result is not conformance');
  const doc = page.locator('.wb-iframe').first();
  await doc.evaluate((f) => { const b = f.contentDocument.createElement('button'); b.style.cssText = 'width:12px;height:12px'; f.contentDocument.querySelector('main').append(b); });
  await page.getByRole('button', { name: 'Run again' }).click();
  has(await page.locator('.wb-findings').innerText(), 'Control has no accessible name');
  await page.locator('.wb-finding', { hasText: 'no accessible name' }).click();
  eq(await doc.evaluate((f) => f.contentDocument.querySelector('main > button:last-child').style.outlineWidth), '3px', 'marked on screen');
});

/* ---------- The shell ---------- */
test('embedded with a task: starts on one design at the home screen, walks to the comparison, and starts over on a reload', async ({ page, appText, settle }) => {
  const url = `${ALDER}&embed=start#view=compare&vs=classic,signal&route=/payments/PAY-2041`;
  const open = async () => { await page.goto('about:blank'); await page.goto(url); await page.waitForTimeout(700); };
  await page.evaluate(() => localStorage.clear());
  await open();
  has(await page.locator('.wb-tour').innerText(), 'Try the task first.');
  eq(await page.locator('.wb-frame').count(), 1, 'one design');
  has(await appText(), 'Awaiting your approval', 'the home screen');
  await page.getByRole('button', { name: 'Walk through it' }).click(); await settle(500);
  eq(await page.locator('.wb-tour-title').innerText(), 'Find the payment');
  has(await page.locator('.wb-tour-count').innerText(), '1 of 3');
  /* Opening the payment in the product is the step done. */
  const app = page.frameLocator('.wb-frame iframe');
  await app.getByRole('link', { name: /Flagged for review/ }).click(); await settle(500);
  eq(await page.locator('.wb-tour-title').innerText(), 'Find the payment', 'still finding it on the list');
  await app.locator('a[href="#/payments/PAY-2041"]').first().click(); await settle(700);
  eq(await page.locator('.wb-tour-title').innerText(), 'Read it before you decide');
  await page.locator('.wb-tour').getByRole('button', { name: 'Next' }).click(); await settle(700);
  eq(await page.locator('.wb-tour-title').innerText(), 'Now compare another design');
  eq(await page.locator('.wb-frame').count(), 2, 'both designs');
  await page.locator('.wb-tour').getByRole('button', { name: 'Done' }).click();
  eq(await page.locator('.wb-tour').isHidden(), true, 'card gone');
  has(await page.locator('#wb-brief-title').innerText(), 'bank-account change');
  /* A reload is the beginning again, with nothing saved from last time. */
  await page.evaluate(() => localStorage.setItem('design-workbench:alder', JSON.stringify({ taskSeen: true, tourSeen: true, decisions: [{ id: 'old' }] })));
  await open();
  has(await page.locator('.wb-tour').innerText(), 'Try the task first.', 'asked again');
  eq(await page.locator('.wb-frame').count(), 1, 'one design again');
  eq(await page.evaluate(() => (JSON.parse(localStorage.getItem('design-workbench:alder') || '{}').decisions || []).length), 0, 'saved work cleared');
  /* Skipping goes where the task ends. */
  await page.getByRole('button', { name: 'Skip to the comparison' }).click(); await settle(700);
  eq(await page.locator('.wb-frame').count(), 2, 'skip: both designs');
  has(await page.locator('.wb-brief').innerText(), 'Kessler Fastener Supply', 'skip: on the flagged payment');
  eq(await page.locator('.wb-tour').isHidden(), true, 'skip: card gone');
});

test('tour: five steps, real states, and it cleans up after itself', async ({ page, settle, nav }) => {
  await page.getByRole('button', { name: 'Take the one-minute tour' }).click();
  const seen = [];
  for (let i = 0; i < 5; i++) { await settle(700); seen.push(await page.locator('.wb-tour-title').innerText()); eq(await page.evaluate(() => document.activeElement.className), 'wb-tour-title', 'focus on step ' + (i + 1)); if (i === 4) { const brief = await page.locator('#wb-prompt').inputValue(); has(brief, 'Move exceptions above the payment record'); has(brief, 'Mobile, 390 × 844', 'the example brief names its conditions'); } await page.locator('.wb-tour').getByRole('button', { name: i === 4 ? 'Done' : 'Next' }).click(); }
  eq(seen, ['Start with a question', 'Compare another design', 'Change one condition', 'Record the judgment', 'Brief the agent'], 'steps');
  not(await page.locator('#wb-prompt').inputValue(), 'Move exceptions above the payment record', 'the example brief goes when the tour ends');
  eq(await page.evaluate(() => document.activeElement.id), 'wb-tour-btn', 'focus returns to the Tour button');
  await nav('Design decisions');
  has(await page.locator('.wb-page').innerText(), 'No decisions recorded yet.');
}, { welcome: true });

test('keyboard: tabs, panels, maximize, and Escape', async ({ page }) => {
  await page.getByRole('tab', { name: 'Scenario' }).focus();
  await page.keyboard.press('ArrowRight');
  eq(await page.evaluate(() => document.activeElement.id), 'wb-tab-a11y', 'arrow moves the tab');
  await page.getByRole('button', { name: 'Design inspector' }).press('Enter');
  eq(await page.locator('.wb-inspector').isHidden(), true, 'inspector collapses');
  await page.getByRole('button', { name: 'Maximize the preview' }).press('Enter');
  eq(await page.locator('.wb-nav').isHidden(), true, 'maximized');
  await page.keyboard.press('Escape');
  eq(await page.locator('.wb-nav').isHidden(), false, 'Escape restores');
});

test('search narrows the navigation', async ({ page }) => {
  await page.getByRole('searchbox').fill('network');
  eq(await page.locator('.wb-nav-child').allInnerTexts(), ['Network failure'], 'results');
  await page.getByRole('searchbox').fill('zzz');
  has(await page.locator('.wb-nav').innerText(), 'Nothing matches');
});

test('phone: no sideways scroll, and the panels are drawers', async ({ page, settle }) => {
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  eq(await wide() <= 0, true, 'no sideways scroll');
  eq(await page.locator('.wb-nav').isHidden(), true, 'navigation starts closed');
  await page.getByRole('button', { name: 'Project navigation' }).click();
  await page.locator('.wb-nav').getByRole('button', { name: 'Design alternatives' }).click(); await settle(700);
  eq(await page.locator('.wb-nav').isHidden(), true, 'picking closes it');
  eq(await wide() <= 0, true, 'compare: no sideways scroll');
  await page.getByRole('button', { name: 'Design inspector' }).click();
  await page.keyboard.press('Escape');
  eq(await page.locator('.wb-inspector').isHidden(), true, 'Escape closes the drawer');
  eq(await page.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Design inspector', 'focus returns');
}, { viewport: { width: 390, height: 844 } });

test('compare: a pane picks its own design, and the controls are one row where they fit', async ({ page, nav, settle }) => {
  await nav('Design alternatives'); await settle(700);
  const middle = page.getByLabel('Middle alternative', { exact: true });
  eq(await middle.evaluate((e) => !!e.closest('.wb-frame-cap')), true, 'the picker is on its pane');
  await middle.selectOption('signal'); await settle(700);
  eq(await page.locator('.wb-frame').evaluateAll((els) => els.map((e) => e.dataset.alt).join()), 'classic,signal,focus', 'the pane shows what was picked, and the pane that had it takes the other');
  eq(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Middle alternative', 'focus stays on the picker that was used');
  const lines = () => page.locator('.wb-bar > *').evaluateAll((els) => new Set(els.filter((e) => e.offsetWidth).map((e) => Math.round(e.getBoundingClientRect().top))).size);
  eq(await page.locator('.wb-bar > .wb-cond').count(), 1, 'the conditions are in the toolbar row');
  eq(await lines(), 1, 'and the row is one line');
  eq(await page.locator('.wb-workspace-head .wb-record').count(), 1, 'recording is the tab row’s action');
  await page.setViewportSize({ width: 1000, height: 700 }); await settle(400);
  eq(await page.locator('.wb-bar > .wb-cond').count(), 0, 'narrower, the conditions are their own row');
  eq(await page.locator('.wb-bar + .wb-cond').count(), 1, 'directly under the toolbar');
  await page.setViewportSize({ width: 800, height: 700 }); await settle(400);
  eq(await page.locator('.wb-brief-end .wb-record').count(), 1, 'and where the tabs take their row, recording sits by the strip’s toggle');
}, { viewport: { width: 1440, height: 900 } });

/* ---------- axe-core ---------- */
if (AXE) {
  const source = fs.readFileSync(AXE, 'utf8');
  const run = async (frame, where) => {
    await frame.evaluate(source);
    const bad = await frame.evaluate(() => window.axe.run(document, { iframes: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }).then((r) => r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`)));
    return bad.map((b) => `${where}: ${b}`);
  };
  const VIEWS = ['overview', 'journeys', 'screens', 'scenarios', 'compare', 'components', 'tokens', 'accessibility', 'decisions', 'agent-review'];
  test('axe: every Workbench view and inspector tab', async ({ page, tab, settle }) => {
    const bad = [];
    for (const v of VIEWS) { await page.goto('about:blank'); await page.goto(`${ALDER}#view=${v}`); await settle(600); bad.push(...await run(page.mainFrame(), v)); }
    /* The last view is a document, and a document has no inspector. */
    await page.goto('about:blank'); await page.goto(`${ALDER}#view=screens`); await settle(600);
    for (const t of ['Accessibility', 'Notes', 'Agent']) { await tab(t); await settle(300); bad.push(...await run(page.mainFrame(), 'tab ' + t)); }
    if (bad.length) throw new Error(bad.join('\n      '));
  });
  test('axe: the demo product, each alternative, light and dark', async ({ page, settle }) => {
    const bad = [];
    for (const alt of ['classic', 'focus', 'signal']) for (const theme of ['light', 'dark']) for (const [route, sc] of [['/', 'default'], ['/payments', 'default'], ['/payments/PAY-2041', 'default'], ['/payments/PAY-2042/reject', 'validation'], ['/payments/PAY-2041', 'restricted'], ['/payments', 'network-failure']]) {
      await page.goto('about:blank');
      await page.goto(`${ALDER}#view=screens&alt=${alt}&theme=${theme}&scenario=${sc}&route=${encodeURIComponent(route)}`); await settle(750);
      const frame = page.frames().find((f) => f.parentFrame());
      bad.push(...await run(frame, `${alt} ${theme} ${route} ${sc}`));
    }
    if (bad.length) throw new Error(bad.join('\n      '));
  });
  test('axe: the second sample product, each alternative, light and dark', async ({ page, settle }) => {
    const bad = [];
    await page.evaluate(() => localStorage.setItem('design-workbench:passdown', JSON.stringify({ tourSeen: true })));
    for (const alt of ['checklist', 'note', 'changes']) for (const theme of ['light', 'dark']) for (const [route, sc] of [['/', 'default'], ['/handovers/H-1209-N', 'default'], ['/handovers/H-1209-N', 'busy'], ['/handovers/H-1209-N/accept', 'default'], ['/handovers/H-1209-N/raise', 'validation'], ['/handovers/H-1209-N', 'restricted'], ['/handovers/H-1209-N', 'network-failure'], ['/', 'new']]) {
      await page.goto('about:blank');
      await page.goto(`${PASSDOWN}#view=screens&alt=${alt}&theme=${theme}&scenario=${sc}&route=${encodeURIComponent(route)}`); await settle(750);
      const frame = page.frames().find((f) => f.parentFrame());
      bad.push(...await run(frame, `${alt} ${theme} ${route} ${sc}`));
    }
    if (bad.length) throw new Error(bad.join('\n      '));
  });
}

test('a link to Accessibility opens the Accessibility tab, and documents hide the inspector', async ({ page, settle }) => {
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=accessibility`); await settle(500);
  const tab = page.getByRole('tab', { name: 'Accessibility', exact: true });
  if (await tab.getAttribute('aria-selected') !== 'true') throw new Error('the Accessibility tab is not the selected one');
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=tokens`); await settle(500);
  if (await tab.isVisible()) throw new Error('the inspector is showing beside a document');
});

test('a second application, registered by address, works without a change to src/', async ({ page, nav, tab, settle }) => {
  await page.route((u) => u.pathname.endsWith('/projects/passdown.js'), (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(HERE, 'second-app/project.js'), 'utf8') }));
  await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html`); await settle(600);
  const skip = page.getByRole('button', { name: /skip|dismiss|explore on your own|look around/i }).first();
  if (await skip.isVisible().catch(() => false)) await skip.click();
  const lamp = page.frameLocator('.wb-iframe').first();
  await lamp.getByText('The lamp is off.').waitFor();
  await lamp.getByRole('button', { name: 'Turn on' }).click();
  await settle(200);
  const current = await page.locator('.wb-journey [aria-current]').innerText();
  if (!/Lit/.test(current)) throw new Error('the journey did not follow the lamp: ' + current);
  for (const v of ['overview', 'screens', 'tokens', 'components', 'scenarios', 'compare', 'accessibility', 'decisions']) {
    await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html#view=${v}`); await settle(300);
  }
  await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html#view=screens&alt=switch&scenario=broken&route=%2Fattic`); await settle(500);
  await lamp.getByRole('heading', { name: 'Attic' }).waitFor();
  await lamp.getByText('The bulb is broken.').waitFor();
  await lamp.getByRole('switch').waitFor();
});

/* ---------- The second sample project ---------- */
/* Passdown, the shift handover, is opened by name. These cases hold the
   promises the README makes about any project: the alternatives differ in
   where things are and never in what can be found, and nothing scrolls
   sideways. They also hold what the shell gained for it: a project asked
   for in the address, two things reported per pane, and a tour that
   changes a scenario. The handover is the first project, so its address
   is the plain one. */
const PASSDOWN = `${ORIGIN}/index.html`;
const HANDOVER = '/handovers/H-1209-N';
const PASSDOWN_ALTS = ['checklist', 'note', 'changes'];
const passdown = async (page, hash = '') => {
  await page.evaluate(() => localStorage.setItem('design-workbench:passdown', JSON.stringify({ tourSeen: true })));
  await page.goto('about:blank'); await page.goto(PASSDOWN + (hash ? '#' + hash : '')); await page.waitForTimeout(800);
};
const flat = (text) => text.replace(/\s+/g, ' ');

test('passdown: the plain address opens the handover, and another project is opened by name', async ({ page, appText, settle }) => {
  await passdown(page);
  has(await appText(), 'Read the handover');
  eq(new URL(page.url()).search, '', 'the first project is the plain address');
  has(await page.locator('.wb-project').innerText(), 'Passdown handovers', 'the top bar names the project');
  eq(await page.getByRole('combobox', { name: 'Project', exact: true }).count(), 0, 'the top bar offers no other project');
  /* A link copied from the plain address stays plain. */
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('[data-bar="link"]').click(); await settle(200);
  not(await page.evaluate(() => navigator.clipboard.readText()), '?project=', 'a link to the first project');
  /* Another project is in the address, and a link copied there keeps it. */
  await page.goto('about:blank'); await page.goto(`${ALDER}#view=screens`); await settle(900);
  has(await appText(), 'Awaiting your approval');
  has(await page.locator('.wb-project').innerText(), 'Alder', 'the top bar names the project asked for');
  await page.locator('[data-bar="link"]').click(); await settle(200);
  has(await page.evaluate(() => navigator.clipboard.readText()), 'index.html?project=alder#', 'a link to a project opened by name');
  /* Each project keeps its own saved work. */
  eq(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('design-workbench:')).sort()), ['design-workbench:alder', 'design-workbench:passdown'], 'one saved record a project');
  /* A name the Workbench does not know opens the first project. */
  await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html?project=nothing`); await settle(900);
  has(await appText(), 'Read the handover');
  /* Inside another page it runs the same way. */
  await page.goto('about:blank'); await page.goto(`${PASSDOWN}?embed#view=compare&vs=checklist,note`); await settle(800);
  eq(await page.locator('.wb-frame').count(), 2, 'the handover runs embedded');
});

test('passdown: every alternative gives the incoming operator the same entries, the same note, and the same sign-off', async ({ page, settle }) => {
  /* Placement differs by design. What can be found must not, whoever is
     reading and whatever the last shift wrote: every entry, when it changed
     and what it was, the whole note, and the three ways out. */
  const worlds = { default: {}, away: {}, busy: { shift: 'busy' }, brief: { note: 'brief' }, long: { note: 'long' } };
  for (const [scenario, params] of Object.entries(worlds)) {
    const [h] = passdownData(params);
    const facts = [...h.entries.map((e) => e.text), ...h.note.map((p) => p.text), 'Changed Dec 8, 22:40. Was: In service.', ...(params.shift ? [] : ['None outside limits.']), 'Owen Burke, night shift. Written Dec 9, 05:50.', 'Accept the handover', 'Ask a question', 'Raise with the supervisor'];
    for (const alt of PASSDOWN_ALTS) {
      await passdown(page, `view=screens&alt=${alt}&scenario=${scenario}&route=${encodeURIComponent(HANDOVER)}`);
      const text = flat(await page.frameLocator('.wb-iframe').first().locator('body').evaluate((el) => el.textContent));
      for (const f of facts) has(text, flat(f), `${alt}, ${scenario}`);
      if (scenario !== 'default') continue;
      await page.frameLocator('.wb-iframe').first().getByRole('link', { name: 'Accept the handover' }).click(); await settle(300);
      has(flat(await page.frameLocator('.wb-iframe').first().locator('body').innerText()), 'I have read the bypass still in place: P-103 low-flow trip.', `${alt}, the same confirmation before accepting`);
    }
  }
});

test('passdown: accepting needs the bypass confirmed, the designs stay in step, and it can be undone', async ({ page, app, appText, settle }) => {
  await passdown(page, `view=compare&vs=checklist,note&route=${encodeURIComponent(HANDOVER)}`);
  await app(0).getByRole('link', { name: 'Accept the handover' }).click(); await settle(400);
  has(await appText(1), 'I have read the bypass still in place', 'the other design opens the same form');
  eq(await app(0).locator('form[data-form]').evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }), true, 'the form at the bottom of the checklist is brought into view');
  await app(0).getByRole('button', { name: 'Accept and take the unit' }).click(); await settle(400);
  has(await appText(0), 'Confirm that you have read the bypass still in place before accepting.');
  await app(0).getByRole('checkbox').check();
  await app(0).getByRole('button', { name: 'Accept and take the unit' }).click(); await settle();
  for (const i of [0, 1]) has(await appText(i), 'Accepted H-1209-N. You have the unit.', 'pane ' + (i + 1));
  await app(0).getByRole('button', { name: 'Undo' }).click(); await settle(400);
  for (const i of [0, 1]) has(await appText(i), 'Waiting for you', 'undone in pane ' + (i + 1));
});

test('passdown: each pane reports the noise and the bypass, and the reader decides what counts as changed', async ({ page, appText, scenario }) => {
  await passdown(page, `view=compare&vs=checklist,note,changes&route=${encodeURIComponent(HANDOVER)}`);
  eq(await page.locator('.wb-frame-find').allInnerTexts(), ['Noise is further down ↓ · Bypass in view', 'Noise in view · Bypass is further down ↓', 'Noise is further down ↓ · Bypass in view'], 'where the two facts are, per pane');
  /* The name over a pane is a select set heavier than its options. It is
     as wide as the name it shows, whichever that is. */
  eq(await page.locator('.wb-frame-pick').evaluateAll((els) => els.filter((el) => {
    const cs = getComputedStyle(el); const c = document.createElement('canvas').getContext('2d'); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return el.getBoundingClientRect().width < c.measureText(el.selectedOptions[0].textContent).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  }).map((el) => el.selectedOptions[0].textContent)), [], 'no pane’s name is cut short');
  has(await appText(2), 'Changed since your last shift 6');
  await scenario('Back after 11 days');
  has(await appText(2), 'Changed since your last shift 20', 'the list is this reader’s');
  has(await appText(0), 'Nov 28, 11 days ago', 'and the form says since when');
  await scenario('One-line note');
  has(await appText(1), 'Quiet night. P-103 sounds a bit rough.');
  await scenario('Busy night');
  has(await appText(2), 'Changed since your last shift 23');
});

test('passdown: every preset changes the running app, in every alternative', async ({ page, scenario, appText, nav, settle }) => {
  await passdown(page); await nav('Scenarios');
  const expect = {
    'Back after 11 days': ['11 days ago'], 'Second week on the unit': ['New to this unit?'], 'One-line note': ['Quiet night. P-103 sounds a bit rough.'],
    'Five-paragraph note': ['His tools are in the cage'], 'Busy night': ['LAH-306'], 'Nothing waiting': ['Nothing is waiting for you'],
    'Loading state': ['Loading the handover'], 'Network failure': ['The handover could not load'], 'Failed save': ['Send question'],
    'Validation errors': ['Choose what you are raising.'], 'Read-only role': ['Your role can read handovers but not accept them.'],
  };
  for (const alt of ['A, The checklist', 'B, The note', 'C, What changed']) {
    await page.getByRole('button', { name: alt }).click(); await settle(600);
    for (const [name, parts] of Object.entries(expect)) { await scenario(name); for (const p of parts) has(await appText(), p, `${alt} / ${name}`); }
  }
});

test('accessibility: a link straight to the view checks the product and not the blank page before it', async ({ page }) => {
  await passdown(page, 'view=accessibility&alt=checklist&route=%2F');
  await page.waitForTimeout(900);
  const panel = await page.locator('.wb-panel').innerText();
  has(panel, 'No findings from the automated checks');
  eq(panel.includes('Page language is not set'), false, 'nothing reported about the blank page');
});
test('a date is the reader\'s own day, not UTC', async ({ page }) => {
  const day = await page.evaluate(async () => (await import('./src/dom.js')).localDate(new Date(2026, 11, 15, 22, 30)));
  eq(day, '2026-12-15');
});
test('passdown: 320 pixels with text at 200 percent scrolls nowhere, in every alternative', async ({ page }) => {
  const stops = [['/', 'default'], [HANDOVER, 'default'], [HANDOVER, 'busy'], [HANDOVER, 'long'], [HANDOVER + '/accept', 'default'], [HANDOVER + '/ask', 'default'], [HANDOVER + '/raise', 'validation'], ['/handovers/H-1208-E', 'default'], ['/', 'empty']];
  for (const alt of PASSDOWN_ALTS) for (const [route, sc] of stops) {
    await passdown(page, `view=screens&alt=${alt}&scenario=${sc}&vp=small&scale=2&route=${encodeURIComponent(route)}`);
    const html = page.frameLocator('.wb-iframe').first().locator('html');
    eq(await html.evaluate((el) => [el.clientWidth, el.scrollWidth - el.clientWidth]), [320, 0], `${alt} ${route} ${sc} overflow`);
    eq(await html.evaluate((el) => [...el.querySelectorAll('body *')].filter((x) => x.clientWidth > 1 && x.scrollWidth > x.clientWidth + 1 && !x.matches('textarea, input, select') && !x.closest('.pd-visually-hidden, thead')).map((x) => x.tagName.toLowerCase() + '.' + x.className)), [], `${alt} ${route} ${sc} overflow inside the page`);
  }
});

test('passdown: the journey forks three ways, and an undo reopens the fork', async ({ page, app, step, settle, appText }) => {
  await passdown(page);
  eq(await step(), 'Land', 'first step');
  await app().getByRole('link', { name: 'Read the handover' }).click(); await settle(200);
  eq(await step(), 'Read it', 'map follows the app');
  eq(await page.locator('.wb-step[data-state="locked"]').count(), 1, 'confirmation is locked');
  await app().getByRole('link', { name: 'Ask a question' }).click(); await settle(200);
  eq(await step(), 'Ask a question', 'map follows into the branch');
  await app().getByRole('textbox').fill('What did the rattle sound like, and is it getting worse?');
  await app().getByRole('button', { name: 'Send question' }).click(); await settle();
  eq(await step(), 'Confirmation', 'branch completes');
  has(await page.locator('.wb-journey-say').innerText(), 'A question sent to the outgoing operator');
  has(await appText(), 'Question sent to Owen Burke.');
  await app().getByRole('button', { name: 'Undo' }).click(); await settle(200);
  eq(await page.locator('.wb-step[data-state="locked"]').count(), 1, 'undo reopens the fork');
});

test('passdown: a failed save keeps the question', async ({ page, app, step, settle, nav, appText }) => {
  await passdown(page); await nav('Recover from a failed save'); await settle(900);
  eq(await step(), 'Write the question', 'first step');
  const asked = 'What did the rattle sound like, and is it getting worse?';
  await app().getByRole('textbox').fill(asked);
  await app().getByRole('button', { name: 'Send question' }).click(); await settle();
  eq(await step(), 'The save fails', 'failure moves the map');
  has(await appText(), 'Nothing was saved');
  eq(await app().getByRole('textbox').inputValue(), asked, 'question kept');
  await page.locator('.wb-step', { hasText: 'Network returns' }).click(); await settle(400);
  eq(await app().getByRole('textbox').inputValue(), asked, 'question kept after recovery');
  await app().getByRole('button', { name: 'Send question' }).click(); await settle();
  eq(await step(), 'Send again', 'retry completes');
});

test('passdown: the tour changes what the last shift wrote, and cleans up after itself', async ({ page, appText, settle, nav }) => {
  await page.goto('about:blank'); await page.goto(PASSDOWN); await settle(800);
  has(await page.locator('.wb-tour').innerText(), 'a working shift handover product');
  await page.getByRole('button', { name: 'Take the one-minute tour' }).click();
  for (let i = 0; i < 5; i++) {
    await settle(700);
    eq(await page.evaluate(() => document.activeElement.className), 'wb-tour-title', 'focus on step ' + (i + 1));
    if (i === 2) {
      eq(await page.locator('[data-cond="preset"]').evaluate((el) => el.selectedOptions[0].textContent), 'One-line note', 'the condition changed is a scenario');
      has(await appText(1), 'Quiet night. P-103 sounds a bit rough.', 'in the running product');
      eq(await page.locator('.wb-frame').count(), 2, 'in both designs');
    }
    if (i === 4) { const brief = await page.locator('#wb-prompt').inputValue(); has(brief, 'Move the operator’s note above the fourteen fields'); has(brief, 'One-line note', 'the example brief names its conditions'); }
    await page.locator('.wb-tour').getByRole('button', { name: i === 4 ? 'Done' : 'Next' }).click();
  }
  /* Like Alder's tour, which ends at the viewport it changed to, this one
     ends in the scenario it changed to: the last step's brief is aimed there. */
  has(page.url(), 'scenario=brief', 'the tour ends where its last step was');
  await nav('Design decisions');
  has(await page.locator('.wb-page').innerText(), 'No decisions recorded yet.');
}, { welcome: true });

/* The card's own buttons do what opening the handover in the product does.
   Until 2026-12-17 Next on the first step moved the card on and left the
   product on the Shift log, because one design at one view heard nothing of
   a route the Workbench set. */
test('passdown: the task walks by its own Next and Back, and the product follows', async ({ page, appText, settle }) => {
  await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html?embed=start#view=compare&vs=checklist%2Cnote&route=%2Fhandovers%2FH-1209-N`); await settle(800);
  await page.getByRole('button', { name: 'Walk through it' }).click(); await settle(500);
  eq(await page.locator('.wb-tour-title').innerText(), 'Open the handover');
  has(await appText(), 'Shift log', 'the home screen');
  const next = () => page.locator('.wb-tour').getByRole('button', { name: 'Next' }).click();
  await next(); await settle(700);
  eq(await page.locator('.wb-tour-title').innerText(), 'Read it before you sign off');
  eq(await page.locator('.wb-frame').count(), 1, 'still one design');
  has(await appText(), 'Night shift handover', 'Next opened the handover in the product');
  not(await appText(), 'Earlier handovers', 'and left the Shift log');
  eq(await page.evaluate(() => document.activeElement.className), 'wb-tour-title', 'focus stays on the card');
  await page.locator('.wb-tour').getByRole('button', { name: 'Back' }).click(); await settle(700);
  eq(await page.locator('.wb-tour-title').innerText(), 'Open the handover', 'Back is the first step');
  has(await appText(), 'Earlier handovers', 'Back returned the product to the Shift log');
  await next(); await settle(700); await next(); await settle(800);
  eq(await page.locator('.wb-tour-title').innerText(), 'Now compare another design');
  eq(await page.locator('.wb-frame').count(), 2, 'both designs');
  has(await appText(0), 'H-1209-N', 'A is on the handover'); has(await appText(1), 'H-1209-N', 'B is on the handover');
  await page.locator('.wb-tour').getByRole('button', { name: 'Back' }).click(); await settle(800);
  eq(await page.locator('.wb-frame').count(), 1, 'Back from the comparison is one design');
  has(await appText(), 'Night shift handover', 'on the handover');
});

/* ---------- Run ---------- */
const only = process.argv[2];
let failed = 0;
const picked = cases.filter((c) => !only || c.name.includes(only));
for (const c of picked) {
  const context = await browser.newContext({ viewport: c.opts.viewport || { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true });
  /* Fonts are the only thing the page asks another host for. */
  await context.route((url) => url.hostname !== '127.0.0.1', (r) => r.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(ALDER);
  if (!c.opts.welcome) { await page.evaluate(() => localStorage.setItem('design-workbench:alder', JSON.stringify({ tourSeen: true }))); await page.goto('about:blank'); await page.goto(ALDER); }
  await page.waitForTimeout(700);
  try { await c.body(tools(page)); if (errors.length) throw new Error('page error: ' + errors[0]); console.log('  ✓ ' + c.name); } catch (e) { failed++; console.log('  ✗ ' + c.name + '\n      ' + String(e.message).split('\n').slice(0, 14).join('\n      ')); }
  await context.close();
}
if (!AXE) console.log('  - axe cases skipped: axe-core is not installed');
console.log(`\n${failed ? '✗' : '✓'} ${picked.length - failed} of ${picked.length} passed`);
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
