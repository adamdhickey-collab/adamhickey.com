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
const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});

const cases = [];
const test = (name, body, opts = {}) => cases.push({ name, body, opts });
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${what}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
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
test('opens on a working example, with a welcome that can be dismissed', async ({ page, appText }) => {
  has(await appText(), 'Awaiting your approval');
  has(await page.locator('.wb-tour').innerText(), 'A new workspace for product designers.');
  await page.getByRole('button', { name: 'Look around' }).click();
  eq(await page.locator('.wb-tour').isHidden(), true, 'welcome hidden');
  await page.reload(); await page.waitForTimeout(700);
  eq(await page.locator('.wb-tour').isHidden(), true, 'welcome stays dismissed');
}, { welcome: true });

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
  for (const alt of ['A, Record', 'B, Queue', 'C, Triage']) {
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
  for (const alt of ['A, Record', 'B, Queue', 'C, Triage']) {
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
  await scenario('Default'); eq((await frame())[1], '16px', 'restored text'); eq((await frame())[0] > 600, true, 'restored width');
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
  eq(await page.locator('.wb-iframe').count(), 2, 'two live frames');
  await page.locator('.wb-bar').getByLabel('Right alternative').selectOption('signal'); await settle(900);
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
  await page.getByRole('button', { name: 'Show the dark theme' }).click(); await settle(300);
  has(await appText(1), 'Castell Industrial Gas', 'and stays put when the theme changes');
});

test('compare: evaluation exports, and nothing is scored or chosen for you', async ({ page, nav, settle }) => {
  await nav('Design alternatives'); await settle(600);
  const copyIt = async () => { const [d] = await Promise.all([page.waitForEvent('download'), page.locator('.wb-panel').getByRole('button', { name: 'Download .md' }).click()]); return fs.readFileSync(await d.path(), 'utf8'); };
  let md = await copyIt();
  has(md, 'Not chosen yet.'); has(md, '| Clarity | Not rated | Not rated |');
  eq(await page.locator('.wb-criterion legend').allInnerTexts(), ['Clarity', 'Usability', 'Accessibility', 'Consistency', 'Efficiency', 'Error recovery', 'Fit for the person'], 'criteria');
  await page.getByRole('radiogroup', { name: 'Clarity, A, Record' }).getByLabel('Mixed').check();
  await page.getByRole('radiogroup', { name: 'Preferred direction' }).getByLabel('C, Triage').check();
  await page.getByLabel('Why').fill('The exception is the reason someone is looking.');
  md = await copyIt();
  has(md, '| Clarity | Mixed | Not rated |'); has(md, '**C, Triage.** The exception is the reason someone is looking.');
  await page.getByRole('button', { name: 'Record as a decision' }).click(); await settle(200);
  eq(await page.getByLabel('Title').inputValue(), 'Payment review follows Triage', 'decision seeded');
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
  for (const part of ['## Where', 'at route `/payments/PAY-2041`', 'demo/alder/views/classic.js', 'Restricted permissions', 'user: restricted', 'does not say who to ask by name', '- [ ] The message names a person', '## Design system constraints', '## Accessibility requirements', '## Leave unchanged', 'stop and ask']) has(prompt, part, 'prompt');
  not(prompt, 'undefined', 'prompt');
  await page.getByLabel(/Design system constraints/).uncheck();
  not(await page.locator('#wb-prompt').inputValue(), '## Design system constraints', 'prompt');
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
test('tour: five steps, real states, and it cleans up after itself', async ({ page, settle, nav }) => {
  await page.getByRole('button', { name: 'Take the one-minute tour' }).click();
  const seen = [];
  for (let i = 0; i < 5; i++) { await settle(700); seen.push(await page.locator('.wb-tour-title').innerText()); eq(await page.evaluate(() => document.activeElement.className), 'wb-tour-title', 'focus on step ' + (i + 1)); await page.locator('.wb-tour').getByRole('button', { name: i === 4 ? 'Done' : 'Next' }).click(); }
  eq(seen, ['Walk the journey', 'Change the situation', 'Compare two designs', 'Record the decision', 'Instruct the agent'], 'steps');
  has(await page.locator('#wb-prompt').inputValue(), 'Move exceptions above the payment record');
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
    for (const v of VIEWS) { await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html#view=${v}`); await settle(600); bad.push(...await run(page.mainFrame(), v)); }
    /* The last view is a document, and a document has no inspector. */
    await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html#view=screens`); await settle(600);
    for (const t of ['Accessibility', 'Notes', 'Agent']) { await tab(t); await settle(300); bad.push(...await run(page.mainFrame(), 'tab ' + t)); }
    if (bad.length) throw new Error(bad.join('\n      '));
  });
  test('axe: the demo product, each alternative, light and dark', async ({ page, settle }) => {
    const bad = [];
    for (const alt of ['classic', 'focus', 'signal']) for (const theme of ['light', 'dark']) for (const [route, sc] of [['/', 'default'], ['/payments', 'default'], ['/payments/PAY-2041', 'default'], ['/payments/PAY-2042/reject', 'validation'], ['/payments/PAY-2041', 'restricted'], ['/payments', 'network-failure']]) {
      await page.goto('about:blank');
      await page.goto(`${ORIGIN}/index.html#view=screens&alt=${alt}&theme=${theme}&scenario=${sc}&route=${encodeURIComponent(route)}`); await settle(750);
      const frame = page.frames().find((f) => f.parentFrame());
      bad.push(...await run(frame, `${alt} ${theme} ${route} ${sc}`));
    }
    if (bad.length) throw new Error(bad.join('\n      '));
  });
}

test('a link to Accessibility opens the Accessibility tab, and documents hide the inspector', async ({ page, settle }) => {
  await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html#view=accessibility`); await settle(500);
  const tab = page.getByRole('tab', { name: 'Accessibility', exact: true });
  if (await tab.getAttribute('aria-selected') !== 'true') throw new Error('the Accessibility tab is not the selected one');
  await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html#view=tokens`); await settle(500);
  if (await tab.isVisible()) throw new Error('the inspector is showing beside a document');
});

test('a second application, registered by address, works without a change to src/', async ({ page, nav, tab, settle }) => {
  await page.route('**/projects/alder.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(HERE, 'second-app/project.js'), 'utf8') }));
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
  await page.goto(`${ORIGIN}/index.html`);
  if (!c.opts.welcome) { await page.evaluate(() => localStorage.setItem('design-workbench:alder', JSON.stringify({ tourSeen: true }))); await page.goto('about:blank'); await page.goto(`${ORIGIN}/index.html`); }
  await page.waitForTimeout(700);
  try { await c.body(tools(page)); if (errors.length) throw new Error('page error: ' + errors[0]); console.log('  ✓ ' + c.name); } catch (e) { failed++; console.log('  ✗ ' + c.name + '\n      ' + String(e.message).split('\n').slice(0, 14).join('\n      ')); }
  await context.close();
}
if (!AXE) console.log('  - axe cases skipped: axe-core is not installed');
console.log(`\n${failed ? '✗' : '✓'} ${picked.length - failed} of ${picked.length} passed`);
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
