/* main.js -- the Workbench shell: the top bar, the project navigation, the
   toolbar over the live experience, and the actions that tie the views
   together. To show a different application, change the project import. */

import project from '../projects/alder.js';
import { h, clear, icon, iconButton, select, copy, announce } from './dom.js';
import { createState } from './state.js';
import { createStage, createBus, VIEWPORTS } from './stage.js';
import { createJourneys } from './journeys.js';
import { createInspector } from './inspector.js';
import { createPages } from './pages.js';
import { createTour } from './tour.js';

const root = document.getElementById('workbench');
/* Links that belong to wherever the Workbench is hosted, not to it. */
const host = { caseStudy: root.dataset.caseStudy, agentReview: root.dataset.agentReview, home: root.dataset.home };

const store = createState(project);
const { state } = store;
const bus = createBus();
const narrow = matchMedia('(max-width: 1000px)');
if (narrow.matches) Object.assign(state, { left: false, right: false });

const NAV = [
  ['Explore', [['overview', 'Overview'], ['journeys', 'User journeys'], ['screens', 'Screens']]],
  ['Vary', [['scenarios', 'Scenarios'], ['compare', 'Design alternatives']]],
  ['System', [['components', 'Components'], ['tokens', 'Design tokens'], ['accessibility', 'Accessibility']]],
  ['Judge', [['decisions', 'Design decisions'], ['agent-review', 'Agent Review']]],
];
const VIEW_NAME = Object.fromEntries(NAV.flatMap(([, items]) => items));
if (!VIEW_NAME[state.view]) state.view = 'journeys';
if (state.view === 'accessibility') state.tab = 'a11y';

/* ---------- Actions the views share ---------- */
const actions = {
  setView(view, opts = {}) {
    const { fresh, ...patch } = opts;
    const next = { view, ...patch };
    if (view === 'components' && !state.component) next.component = stage.primary?.manifest?.components?.[0]?.id || 'button';
    if (view === 'accessibility') { next.tab = 'a11y'; next.right = !narrow.matches || state.right; }
    else if (['components', 'compare', 'scenarios'].includes(view) && state.view !== view) next.tab = 'context';
    store.set(next);
    if (narrow.matches) store.set({ left: false });
    if (view === 'journeys') journeys.open({ fresh });
  },
  applyPreset(id, { navigate = true } = {}) {
    const p = project.scenarios.presets.find((x) => x.id === id);
    if (!p) return;
    const was = store.preset();
    const patch = { preset: p.id, params: { ...(p.params || {}) } };
    if (p.viewport) patch.viewport = p.viewport; else if (was.viewport && state.viewport === was.viewport) patch.viewport = 'fit';
    if (p.textScale) patch.textScale = p.textScale; else if (was.textScale) patch.textScale = 1;
    if (navigate && p.route) patch.route = p.route;
    store.set(patch);
    if (navigate) announce(`Scenario: ${p.name}.`);
  },
  setParam(key, value) {
    const params = { ...state.params };
    if (value === Object.keys(project.scenarios.dimensions[key].options)[0]) delete params[key]; else params[key] = value;
    const same = project.scenarios.presets.find((p) => !p.viewport && !p.textScale && JSON.stringify(Object.entries(p.params || {}).sort()) === JSON.stringify(Object.entries(params).sort()));
    store.set({ params, preset: same ? same.id : 'custom' });
  },
  openTab(tab) { if (pages.is(state.view)) actions.setView('screens'); store.set(narrow.matches ? { tab, right: true, left: false } : { tab, right: true }); },
  restore(c) {
    const patch = { route: c.route, preset: c.preset, params: c.params, viewport: c.viewport, theme: c.theme, textScale: c.textScale };
    if (c.view === 'compare') patch.vs = c.alt.split(','); else patch.alt = c.alt;
    if (c.component) patch.component = c.component;
    store.set({ ...patch, view: pages.is(c.view) || c.view === 'journeys' ? 'screens' : c.view });
    announce('Back where the note was written.');
  },
  decisionFromEvaluation() {
    const ev = store.work().evaluation;
    const pref = project.alternatives.find((a) => a.id === ev.preferred);
    const label = (a) => `${a.letter}, ${a.name}: ${a.hypothesis}`;
    pages.addDecision({
      title: pref ? `Payment review follows ${pref.name}` : 'Direction for the payment review',
      alternatives: project.alternatives.map(label).join('\n'),
      direction: pref ? `Build the payment review as alternative ${pref.letter}, ${pref.name}.` : '', reasoning: ev.rationale || '',
    });
    actions.setView('decisions');
    announce('Decision started from your evaluation.');
  },
  seedDecision(seed) { pages.addDecision(seed); const d = store.work().decisions[0]; return { id: d.id, was: JSON.stringify(d) }; },
  unseedDecision({ id, was }) {
    const d = store.work().decisions.find((x) => x.id === id);
    if (d && JSON.stringify(d) === was) { store.update((w) => { w.decisions = w.decisions.filter((x) => x.id !== id); }); pages.render(); }
  },
  fillAgent(values) { if (!inspector.agentForm.problem) Object.assign(inspector.agentForm, values); },
  tour: () => tour.start(),
};

const stage = createStage(store, bus);
const journeys = createJourneys(store, stage, bus, actions);
const pages = createPages(store, stage, bus, actions, host);
const inspector = createInspector(store, stage, bus, actions);
const tour = createTour(store, actions, project);

/* ---------- Top bar ---------- */
const leftBtn = iconButton('left', 'Project navigation', { 'aria-controls': 'wb-nav', onClick: () => store.set({ left: !state.left, ...(narrow.matches ? { right: false } : {}) }) });
const rightBtn = iconButton('right', 'Design inspector', { 'aria-controls': 'wb-side', onClick: () => store.set({ right: !state.right, ...(narrow.matches ? { left: false } : {}) }) });
const top = h('header', { class: 'wb-top' }, leftBtn,
  h('h1', { class: 'wb-brand' }, h('span', { class: 'wb-mark', 'aria-hidden': 'true' }), 'Design Workbench'),
  h('p', { class: 'wb-project' }, project.name, h('span', { class: 'wb-tag' }, project.kind)),
  h('div', { class: 'wb-top-end' },
    h('button', { type: 'button', class: 'wb-btn wb-btn--quiet', id: 'wb-tour-btn', onClick: () => tour.start() }, icon('help'), h('span', { class: 'wb-btn-label' }, 'Tour')),
    host.caseStudy ? h('a', { class: 'wb-btn wb-btn--quiet', href: host.caseStudy }, h('span', {}, 'Case study')) : null, rightBtn));

/* ---------- Navigation ---------- */
const search = h('input', { class: 'wb-input', type: 'search', 'aria-label': 'Search this project', placeholder: 'Search', onInput: drawNav });
const navList = h('div', { class: 'wb-nav-list' });
const nav = h('nav', { class: 'wb-nav', id: 'wb-nav', 'aria-label': 'Project' }, h('div', { class: 'wb-search' }, icon('search'), search), navList);

function children(view) {
  const comps = stage.primary?.manifest?.components || [];
  if (view === 'journeys') return project.journeys.map((j) => [j.name, state.journey === j.id, () => actions.setView('journeys', { journey: j.id, step: null, fresh: state.journey !== j.id })]);
  if (view === 'screens') return project.screens.map((s) => [s.name, state.route === s.route, () => { actions.setView('screens', { screen: s.id }); stage.go(s.route); }]);
  if (view === 'components') return comps.map((c) => [c.name, state.component === c.id, () => actions.setView('components', { component: c.id, props: {} })]);
  if (view === 'scenarios') return project.scenarios.presets.map((p) => [p.name, state.preset === p.id, () => { actions.setView('scenarios'); actions.applyPreset(p.id); }]);
  return [];
}

function drawNav() {
  const q = search.value.trim().toLowerCase();
  const focus = navList.contains(document.activeElement) ? document.activeElement.dataset.nav : null;
  const sub = (view, items) => h('ul', { class: 'wb-nav-sub' }, items.map(([name, on, go]) => h('li', {}, h('button', { type: 'button', class: 'wb-nav-child', dataset: { nav: view + '/' + name }, 'aria-current': on && state.view === view ? 'true' : null, onClick: go }, name))));
  const groups = NAV.map(([group, items]) => {
    const rows = items.map(([view, name]) => {
      const kids = children(view).filter(([n]) => !q || n.toLowerCase().includes(q) || name.toLowerCase().includes(q));
      if (q && !kids.length && !name.toLowerCase().includes(q)) return null;
      const open = q ? kids.length > 0 : state.view === view && kids.length > 0;
      return h('li', {}, h('button', { type: 'button', class: 'wb-nav-item', dataset: { nav: view }, 'aria-current': state.view === view ? 'page' : null, 'aria-expanded': children(view).length ? String(open) : null, onClick: () => actions.setView(view) }, h('span', {}, name), children(view).length ? icon('chev') : null), open ? sub(view, kids) : null);
    }).filter(Boolean);
    return rows.length ? h('section', { class: 'wb-nav-group' }, h('h2', { class: 'wb-nav-title' }, group), h('ul', {}, rows)) : null;
  }).filter(Boolean);
  clear(navList).append(...(groups.length ? groups : [h('p', { class: 'wb-empty' }, `Nothing matches “${search.value}”.`)]));
  if (focus) navList.querySelector(`[data-nav="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}

/* ---------- Toolbar ---------- */
const bar = h('div', { class: 'wb-bar', role: 'group', 'aria-label': 'Preview controls' });
const segmented = (label, options, value, onPick) => h('div', { class: 'wb-seg', role: 'group', 'aria-label': label }, options.map(([id, text, name]) => h('button', { type: 'button', 'aria-pressed': String(id === value), title: name || text, dataset: { bar: label + id }, 'aria-label': name || null, onClick: () => onPick(id) }, text)));
const altName = (a) => `${a.letter}, ${a.name}`;

function drawBar() {
  const focus = bar.contains(document.activeElement) ? document.activeElement.dataset.bar : null;
  const alts = Object.fromEntries(project.alternatives.map((a) => [a.id, altName(a)]));
  const pick = (i) => select(alts, state.vs[i], (id) => { const vs = [...state.vs]; const other = vs.indexOf(id); if (other > -1) vs[other] = vs[i]; vs[i] = id; store.set({ vs }); }, { 'aria-label': i ? 'Right alternative' : 'Left alternative', 'data-bar': 'pick' + i });
  const which = state.view === 'compare'
    ? h('div', { class: 'wb-bar-group' }, pick(0), h('span', { class: 'wb-quiet' }, 'and'), pick(1), h('button', { type: 'button', class: 'wb-btn wb-toggle', 'aria-pressed': String(state.sync), 'data-bar': 'sync', title: 'When on, what you do in one alternative happens in the other', onClick: () => { store.set({ sync: !state.sync }); announce(state.sync ? 'Interactions are synced.' : 'Interactions are independent.'); } }, icon('sync'), 'Sync'))
    : state.view === 'components' ? h('p', { class: 'wb-bar-title' }, stage.primary?.manifest?.components?.find((c) => c.id === state.component)?.name || 'Component')
      : segmented('Design alternative', project.alternatives.map((a) => [a.id, altName(a)]), state.alt, (id) => store.set({ alt: id }));
  clear(bar).append(which,
    segmented('Viewport', Object.entries(VIEWPORTS).map(([id, v]) => [id, v.name, v.w ? `${v.name}, ${v.w} by ${v.h}` : 'Fit, fills the space']), state.viewport, (id) => store.set({ viewport: id })),
    h('div', { class: 'wb-bar-group wb-bar-end' },
      iconButton(state.theme === 'dark' ? 'sun' : 'moon', state.theme === 'dark' ? 'Show the light theme' : 'Show the dark theme', { 'data-bar': 'theme', onClick: () => store.set({ theme: state.theme === 'dark' ? 'light' : 'dark' }) }),
      iconButton('reset', 'Reset the experience', { 'data-bar': 'reset', onClick: () => { stage.reset(); announce('Experience reset.'); } }),
      iconButton('link', 'Copy a link to this state', { 'data-bar': 'link', onClick: async () => announce((await copy(store.link())) ? 'Link copied.' : 'Copy failed.') }),
      iconButton(state.max ? 'min' : 'max', state.max ? 'Show the panels' : 'Maximize the preview', { 'data-bar': 'max', onClick: () => store.set({ max: !state.max }) })));
  if (focus) bar.querySelector(`[data-bar="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}

/* ---------- Center ---------- */
const about = h('p', { class: 'wb-about' });
const center = h('main', { class: 'wb-center', id: 'wb-center', tabindex: '-1' }, bar, journeys.el, about, stage.el, pages.el);

function aboutText() {
  if (state.view === 'screens') return project.screens.find((s) => s.route === state.route)?.about || 'Somewhere between the listed screens. Pick one on the left to jump.';
  if (state.view === 'scenarios') return state.preset === 'custom' ? 'A combination of your own.' : store.preset().about;
  if (state.view === 'compare') return state.sync ? 'Use either one. The other follows.' : 'Each one moves on its own.';
  if (state.view === 'components') return 'One component from the running application. Change its properties in the inspector.';
  if (state.view === 'accessibility') return 'Press a finding in the inspector to see it on the screen.';
  return '';
}

function layout() {
  const doc = pages.is(state.view);
  root.dataset.left = String(state.left && !state.max);
  /* A document has nothing to inspect, so it gets the inspector's room. */
  const side = state.right && !state.max && !doc;
  root.dataset.right = String(side);
  root.dataset.view = state.view;
  nav.inert = !state.left || state.max; inspector.el.inert = !side;
  leftBtn.setAttribute('aria-expanded', String(state.left && !state.max));
  rightBtn.setAttribute('aria-expanded', String(side)); rightBtn.hidden = doc;
  bar.hidden = doc; stage.el.hidden = doc; pages.el.hidden = !doc;
  journeys.el.hidden = state.view !== 'journeys' || state.max;
  about.hidden = doc || state.view === 'journeys' || state.max; about.textContent = aboutText();
  document.title = `${VIEW_NAME[state.view]} · Design Workbench`;
}

inspector.el.id = 'wb-side';
const scrim = h('button', { type: 'button', class: 'wb-scrim', 'aria-label': 'Close the panel', tabindex: '-1', onClick: closeDrawer });
root.append(h('a', { class: 'wb-skip', href: '#wb-center', onClick: (e) => { e.preventDefault(); center.focus(); } }, 'Skip to the workspace'),
  top, h('div', { class: 'wb-body' }, nav, center, inspector.el, scrim), tour.el, h('p', { class: 'wb-visually-hidden', role: 'status', id: 'wb-live' }));

function closeDrawer() { const btn = state.left ? leftBtn : rightBtn; store.set({ left: false, right: false }); btn.focus(); }
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (state.max) store.set({ max: false });
  else if (narrow.matches && (state.left || state.right)) closeDrawer();
});
narrow.addEventListener('change', () => store.set(narrow.matches ? { left: false, right: false } : { left: true, right: true }));

/* ---------- Redraw on change ---------- */
store.on(['view', 'left', 'right', 'max', 'route', 'preset', 'sync'], layout);
store.on(['view', 'journey', 'route', 'component', 'preset'], drawNav);
store.on(['view', 'alt', 'vs', 'sync', 'viewport', 'theme', 'max', 'component'], drawBar);
store.on(['view', 'alt', 'vs', 'params', 'preset', 'theme', 'textScale', 'component', 'props', 'sync'], () => { if (!pages.is(state.view)) stage.configure(); });
store.on(['viewport', 'left', 'right', 'max'], () => stage.size());
store.on(['view'], () => pages.render());
bus.on('ready', () => { drawNav(); drawBar(); });

drawBar(); drawNav(); layout();
stage.configure();
pages.render();
inspector.render();
if (state.view === 'journeys') journeys.open();
if (!store.work().tourSeen) tour.welcome();
root.removeAttribute('aria-busy');
