/* main.js -- the Workbench shell: the top bar, the project navigation, the
   toolbar over the live experience, and the actions that tie the views
   together. Which application it shows is a line in projects/index.js. */

import { PROJECTS } from '../projects/index.js';
import { h, clear, icon, iconButton, select, copy, announce } from './dom.js';
import { createState } from './state.js';
import { createStage, createBus, VIEWPORTS } from './stage.js';
import { createJourneys } from './journeys.js';
import { createInspector } from './inspector.js';
import { createPages } from './pages.js';
import { createTour } from './tour.js';
import { evidence } from './exports.js';
import { reviewed, conditionOf } from './conditions.js';

/* WHICH PROJECT. The first one listed, unless the address asks for another
   by name: ?project=larch. */
const project = PROJECTS.find((p) => p.id === new URLSearchParams(location.search).get('project')) || PROJECTS[0];

const root = document.getElementById('workbench');
/* Links that belong to wherever the Workbench is hosted, not to it. */
const host = { caseStudy: root.dataset.caseStudy, agentReview: root.dataset.agentReview, home: root.dataset.home };
/* ?embed: the Workbench is running inside a page that already introduces it,
   such as its own case study. No welcome card, no link back to that page, and
   links that leave open in the whole window rather than inside the frame.
   ?embed=start opens it on the project's task instead of the state in the
   address: one design, from the home screen, under a card that says what to
   do. It starts over on every load, saved work included, since 2026-12-14
   (Adam: a refresh should put the prototype back at its beginning); until
   then a visitor who had finished or skipped the task got the address. */
const embedMode = new URLSearchParams(location.search).get('embed');
const embedded = embedMode !== null;
if (embedded) { host.caseStudy = null; host.top = true; root.dataset.embed = ''; }

const store = createState(project, { fresh: embedMode === 'start' });
const { state } = store;
const starting = embedMode === 'start' && !!project.example?.task;
if (starting) Object.assign(state, { view: 'screens', alt: project.example.compare[0], route: project.home, solo: null, left: false, right: false });
const bus = createBus();
const narrow = matchMedia('(max-width: 1000px)');
if (narrow.matches) Object.assign(state, { left: false, right: false });
/* A comparison is two live screens, and they need the room: it opens with
   both panels put away, and they come back when the comparison is left. */
let panels = null;
if (state.view === 'compare' && !narrow.matches) { panels = { left: true, right: true }; Object.assign(state, { left: false, right: false }); }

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
    if (!narrow.matches && view === 'compare' && state.view !== 'compare') { panels = { left: state.left, right: state.right }; Object.assign(next, { left: false, right: false }); }
    if (!narrow.matches && view !== 'compare' && state.view === 'compare' && panels) { Object.assign(next, panels); panels = null; }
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
    if (c.view === 'compare') { patch.vs = c.alt.split(','); patch.solo = null; } else patch.alt = c.alt;
    if (c.component) patch.component = c.component;
    store.set({ ...patch, view: pages.is(c.view) || c.view === 'journeys' ? 'screens' : c.view });
    announce('Back where the note was written.');
  },
  decisionFromEvaluation() {
    /* A brief made from the decision is aimed where the evidence was
       recorded, not wherever the designer has gone since: a note about the
       bank change on PAY-2041 stays aimed at PAY-2041 after a trip to the
       empty scenario and back has left the previews on Home. Evidence from
       one screen names that screen and the conditions it was seen in. From
       several, the decision keeps all of them in `screens` and the brief
       asks which one the change is for (exports.js). */
    function decisionTarget(pref, records) {
      const base = { view: 'screens', alt: pref.id, component: null };
      const now = { route: state.route, preset: state.preset, params: state.params, viewport: state.viewport, theme: state.theme, textScale: state.textScale };
      const routes = [...new Set(records.map((r) => r.route).filter(Boolean))];
      if (routes.length !== 1) return { ...base, ...now };
      const here = records.find((r) => r.context && conditionOf(project, r.context).key === conditionOf(project, state).key);
      const seen = here || [...records].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
      return { ...base, ...(seen.context || now), route: routes[0] };
    }
    /* The draft carries what the review already holds: the alternatives
       that were looked at, what was seen and where, and the direction.
       The designer edits it down; they do not write it again. */
    const ev = store.work().evaluation;
    const records = Object.values(ev.conditions).filter(reviewed);
    const pref = project.alternatives.find((a) => a.id === ev.preferred);
    const looked = project.alternatives.filter((a) => a === pref || state.vs.includes(a.id) || records.some((r) => r.vs?.includes(a.id)));
    const later = ev.preferred === 'iterate';
    pages.addDecision({
      title: pref ? `Direction: ${pref.letter}, ${pref.name}` : later ? 'Another iteration before choosing' : ev.preferred === 'combine' ? 'Direction: combine elements of the alternatives' : 'Direction not chosen yet',
      problem: project.review?.task ? `Which design to build for this task: ${project.review.task.replace(/^[A-Z]/, (c) => c.toLowerCase())}.` : '',
      alternatives: looked.map((a) => `${a.letter}, ${a.name}: ${a.hypothesis}`).join('\n'),
      evidence: evidence(project, ev, state.vs),
      direction: pref ? `Build this task as alternative ${pref.letter}, ${pref.name}.` : '',
      /* Where a brief made from this decision is aimed: the chosen design,
         under the conditions the designer was in when they recorded it. */
      chosen: pref ? pref.id : null,
      target: pref ? decisionTarget(pref, records) : null,
      screens: [...new Set(records.map((r) => r.route).filter(Boolean))],
      reasoning: later ? '' : ev.rationale || '', questions: later ? ev.rationale || '' : '',
      review: { link: store.hash(), conditions: records.map((r) => r.label) },
    });
    actions.setView('decisions');
    announce('Decision started from your evaluation.');
  },
  /* A decision becomes a brief: the designer lands on the design and
     conditions the brief is aimed at, with the brief open beside it. */
  briefFromDecision(id) {
    const d = store.work().decisions.find((x) => x.id === id);
    if (!d) return;
    inspector.briefFromDecision(d);
    if (d.target) { const c = d.target; store.set({ view: 'screens', alt: c.alt, route: c.route, preset: c.preset, params: c.params, viewport: c.viewport, theme: c.theme, textScale: c.textScale }); }
    actions.openTab('agent');
    announce(d.target ? 'Brief started from the decision, aimed at the design it chose.' : 'Brief started from the decision, aimed at the screen you are on.');
  },
  openDecision(id) { pages.select(id); actions.setView('decisions'); },
  briefStarted: () => inspector.briefStarted(),
  seedDecision(seed) { pages.addDecision(seed); const d = store.work().decisions[0]; return { id: d.id, was: JSON.stringify(d) }; },
  unseedDecision({ id, was }) {
    const d = store.work().decisions.find((x) => x.id === id);
    if (d && JSON.stringify(d) === was) { store.update((w) => { w.decisions = w.decisions.filter((x) => x.id !== id); }); pages.render(); }
  },
  fillAgent: (values) => inspector.fillExample(values),
  fillAgentFrom: (id, over) => { const d = store.work().decisions.find((x) => x.id === id); return d && !inspector.briefStarted() ? inspector.briefFromDecision(d, over) : null; },
  clearAgent: (was) => inspector.clearExample(was),
  tour: () => tour.start(),
};

const stage = createStage(store, bus);
const journeys = createJourneys(store, stage, bus, actions);
const pages = createPages(store, stage, bus, actions, host);
const inspector = createInspector(store, stage, bus, { ...actions, evaluateQuestion: () => evaluateQuestion() });
const tour = createTour(store, actions, project);

/* ---------- Top bar ---------- */
/* ANOTHER PROJECT IS ANOTHER ADDRESS. The view, the scenario, and the saved
   work all belong to a project, so choosing one loads the page for it and
   carries nothing over. A Workbench inside another page shows the project
   that page is about and offers no other. */
const openProject = (id) => { const u = new URL(location.href); if (id === PROJECTS[0].id) u.searchParams.delete('project'); else u.searchParams.set('project', id); u.hash = ''; location.assign(u.toString()); };
const projectName = PROJECTS.length > 1 && !embedded
  ? select(Object.fromEntries(PROJECTS.map((p) => [p.id, p.name])), project.id, openProject, { class: 'wb-select wb-project-pick', 'aria-label': 'Project' })
  : project.name;
const leftBtn = iconButton('left', 'Project navigation', { 'aria-controls': 'wb-nav', onClick: () => store.set({ left: !state.left, ...(narrow.matches ? { right: false } : {}) }) });
const rightBtn = iconButton('right', 'Design inspector', { 'aria-controls': 'wb-side', onClick: () => store.set({ right: !state.right, ...(narrow.matches ? { left: false } : {}) }) });
const top = h('header', { class: 'wb-top' }, leftBtn,
  h('h1', { class: 'wb-brand' }, h('span', { class: 'wb-mark', 'aria-hidden': 'true', html: '<svg viewBox="0 0 32 32" focusable="false"><rect class="wb-mark-tile" width="32" height="32" rx="7"/><g class="wb-mark-line"><rect x="6" y="12.8" width="20" height="3.4" rx="1.2"/><path d="M9.6 16.2v9.2M22.4 16.2v9.2M9.6 21.6h12.8M12.4 8.2h7.2"/></g><circle class="wb-mark-dot" cx="10.2" cy="8.2" r="1.6"/><circle class="wb-mark-dot" cx="21.8" cy="8.2" r="1.6"/></svg>' }), 'Design Workbench'),
  h('p', { class: 'wb-project' }, projectName, h('span', { class: 'wb-tag' }, project.kind)),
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
const cond = h('div', { class: 'wb-cond', role: 'group', 'aria-label': 'Conditions, for every alternative shown' });
/* Whether the conditions are in the toolbar's row; see ROW_WIDE. */
let rowWide = false;
const bar = h('div', { class: 'wb-bar', role: 'group', 'aria-label': 'Preview controls' });
const segmented = (label, options, value, onPick) => h('div', { class: 'wb-seg', role: 'group', 'aria-label': label }, options.map(([id, text, name]) => h('button', { type: 'button', 'aria-pressed': String(id === value), title: name || text, dataset: { bar: label + id }, 'aria-label': name || null, onClick: () => onPick(id) }, text)));
const altName = (a) => `${a.letter}, ${a.name}`;

/* What a comparison says about Sync. The words are held to what stage.js
   does: a route and a reported action are passed to the other frame, and
   nothing else is. */
const SYNC_ON = 'Navigation and decisions stay synchronized so you can compare the designs under the same conditions. Typed input and selections remain independent.';
const SYNC_OFF = 'Each design moves on its own, from the same conditions.';
const viewports = () => segmented('Viewport', Object.entries(VIEWPORTS).map(([id, v]) => [id, v.name, v.w ? `${v.name}, ${v.w} by ${v.h}` : 'Fit, the product lays itself out for the pane’s width']), state.viewport, (id) => store.set({ viewport: id }));
const themeButton = (key) => iconButton(state.theme === 'dark' ? 'sun' : 'moon', state.theme === 'dark' ? 'Show the preview in light mode' : 'Show the preview in dark mode', { [key]: 'theme', onClick: () => store.set({ theme: state.theme === 'dark' ? 'light' : 'dark' }) });

/* WHICH DESIGN A PANE SHOWS IS CHOSEN ON THE PANE. Until 2026-12-14 the
   two pickers led the toolbar ("Compare A with C"), and at 493px they were
   what kept the comparison's controls on two rows. On the pane, the name
   is the control: the choice sits where its result shows. A choice moves
   focus to the new pane's picker, which stage.js builds fresh. */
const pick = (i) => select(Object.fromEntries(project.alternatives.map((a) => [a.id, altName(a)])), state.vs[i], (id) => {
  const vs = [...state.vs]; const other = vs.indexOf(id); if (other > -1) vs[other] = vs[i]; vs[i] = id; store.set({ vs, solo: null });
  requestAnimationFrame(() => stage.el.querySelector(`[data-pick="${i}"]`)?.focus({ preventScroll: true }));
}, { class: 'wb-select wb-frame-pick', 'aria-label': `${({ 2: ['Left', 'Right'], 3: ['Left', 'Middle', 'Right'] }[state.vs.length] || [])[i] || 'Pane ' + (i + 1)} alternative`, 'data-pick': String(i) });
stage.picker = pick;

/* THE COMPARISON'S CONTROLS ARE ONE ROW, in the order a person asks about
   them: how the two designs behave together, how they are displayed, and
   the conditions they run in, then the utilities. Which designs is on the
   panes (pick, above). The display and scenario groups are their own
   element (drawCond), drawn into this row, because both apply to every
   design shown; where the row is too narrow they wrap as one. */
function drawBar() {
  const focus = bar.contains(document.activeElement) ? document.activeElement.dataset.bar : null;
  const compare = state.view === 'compare';
  const current = project.alternatives.find((a) => a.id === state.alt);
  const all = project.alternatives.length > 2 && state.vs.length === project.alternatives.length;
  const which = compare
    ? [h('div', { class: 'wb-bar-group wb-bar-together', role: 'group', 'aria-label': 'How the designs behave together' },
        h('button', { type: 'button', class: 'wb-btn wb-toggle', 'aria-pressed': String(state.sync), 'aria-describedby': 'wb-sync-about', 'data-bar': 'sync', title: state.sync ? SYNC_ON : SYNC_OFF, onClick: () => { store.set({ sync: !state.sync }); announce(state.sync ? 'Navigation and decisions are synchronized.' : 'Each design moves on its own.'); } }, icon('sync'), h('span', {}, 'Sync'), h('span', { class: 'wb-sync-state' }, state.sync ? 'On' : 'Off')),
        /* EVERY DESIGN HAS A LETTER HERE, since 2026-12-14 (Adam): with only
           the pair's two letters, a project with three designs looked like
           it had two. A letter outside the pair takes a pane to be shown:
           the one on its own now, or else the right one. */
        /* ALL OF THEM IS THE FIRST CHOICE, since 2026-12-14 (Adam): the
           comparison opens on every design the project has, because the
           welcome card over it says three. A pair, which the tour and a
           saved review narrow to, adds Both for as long as it is shown. */
        segmented('Show', [...(project.alternatives.length > 2 ? [['all', 'All', `Show all ${project.alternatives.length}, side by side`]] : []), ...(all ? [] : [['', 'Both', 'Show both, side by side']]), ...project.alternatives.map((a) => [a.id, a.letter, `Show only ${altName(a)}`])], state.solo && state.vs.includes(state.solo) ? state.solo : all ? 'all' : '', (id) => {
          if (id === 'all') { store.set({ vs: project.alternatives.map((a) => a.id), solo: null }); return; }
          if (!id || state.vs.includes(id)) { store.set({ solo: id || null }); return; }
          const vs = [...state.vs]; vs[state.vs.includes(state.solo) ? vs.indexOf(state.solo) : vs.length - 1] = id; store.set({ vs, solo: id });
        }),
        /* What Sync does is the button's tooltip and its description, not
           a line on the row: the row has no width to spare for it. */
        h('span', { class: 'wb-visually-hidden', id: 'wb-sync-about' }, state.sync ? SYNC_ON : SYNC_OFF))]
    : state.view === 'components' ? [h('p', { class: 'wb-bar-title' }, stage.primary?.manifest?.components?.find((c) => c.id === state.component)?.name || 'Component')]
      /* Three letters and the name of the one in use: three full names side
         by side would not fit beside the viewports with both panels open. */
      : [h('div', { class: 'wb-bar-group wb-bar-alternatives' }, segmented('Design alternative', project.alternatives.map((a) => [a.id, a.letter, altName(a)]), state.alt, (id) => store.set({ alt: id })), current ? h('p', { class: 'wb-bar-alt' }, current.name) : null)];
  clear(bar).append(...which, ...(compare ? (rowWide ? [cond] : []) : [h('div', { class: 'wb-bar-group wb-bar-viewports' }, viewports())]),
    h('div', { class: 'wb-bar-group wb-bar-end wb-bar-utilities' },
      compare ? null : themeButton('data-bar'),
      iconButton('reset', 'Reset the experience', { 'data-bar': 'reset', onClick: () => { stage.reset(); announce('Experience reset.'); } }),
      iconButton('link', 'Copy a link to this screen and scenario', { 'data-bar': 'link', onClick: async () => announce((await copy(store.link())) ? 'Link copied. It opens this screen and scenario, not what was typed or decided.' : 'Copy failed.') }),
      iconButton(state.max ? 'min' : 'max', state.max ? 'Show the panels' : 'Maximize the preview', { 'data-bar': 'max', onClick: () => store.set({ max: !state.max }) })));
  if (focus) bar.querySelector(`[data-bar="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}

/* ---------- Center ---------- */
/* ---------- The conditions every alternative runs in ---------- */
/* In a comparison the inspector holds the evaluation, so the scenario's
   controls live here, over the previews, where a change to one visibly
   applies to both. */
/* The parts a scenario is made of sit behind one button: the scenario's name
   says most of it, and four more selects in the row pushed the previews'
   own controls off a laptop's width. A combination of the designer's own
   opens them, since its name says nothing. */
let partsOpen = false;
function drawCond() {
  const focus = cond.contains(document.activeElement) ? document.activeElement.dataset.cond : null;
  const item = (label, control) => h('label', { class: 'wb-cond-item' }, h('span', { class: 'wb-hint' }, label), control);
  const presets = Object.fromEntries(project.scenarios.presets.map((p) => [p.id, p.name]));
  if (state.preset === 'custom') { presets.custom = 'Custom'; partsOpen = true; }
  const n = Object.values(store.work().evaluation.conditions).filter(reviewed).length;
  const dims = Object.entries(project.scenarios.dimensions);
  clear(cond).append(
    h('div', { class: 'wb-cond-group', role: 'group', 'aria-label': 'Display, for every design shown' },
      viewports(),
      item('Text size', select({ 1: '100%', 1.5: '150%', 2: '200%' }, String(state.textScale), (v) => store.set({ textScale: Number(v) }), { 'data-cond': 'text' })),
      themeButton('data-cond')),
    h('div', { class: 'wb-cond-group wb-cond-scenario', role: 'group', 'aria-label': 'Scenario, for every design shown' },
      item('Scenario', select(presets, state.preset, (v) => actions.applyPreset(v), { 'data-cond': 'preset' })),
      dims.length ? h('button', { type: 'button', class: 'wb-btn wb-btn--quiet wb-cond-more', 'aria-expanded': String(partsOpen), 'aria-controls': 'wb-cond-parts', 'data-cond': 'parts', onClick: () => { partsOpen = !partsOpen; drawCond(); stage.size(); } }, h('span', {}, 'Scenario details'), icon('chev')) : null),
    ...(n ? [h('div', { class: 'wb-cond-end' }, h('span', { class: 'wb-hint' }, n === 1 ? '1 set of conditions reviewed' : `${n} sets of conditions reviewed`))] : []),
    h('div', { class: 'wb-cond-parts', id: 'wb-cond-parts', role: 'group', 'aria-label': 'What the scenario is made of', hidden: !partsOpen }, dims.map(([key, dim]) => item(dim.label, select(dim.options, state.params[key] || Object.keys(dim.options)[0], (v) => actions.setParam(key, v), { 'data-cond': key })))));
  if (focus) cond.querySelector(`[data-cond="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
}

/* ---------- What a comparison is of ---------- */
/* Two live screens side by side do not say they are one problem solved two
   ways. This strip says it before anything is pressed: what the designs
   have in common, what the person using the product is trying to do, and
   what to look for in these conditions. The words are the project's
   (review.same, .goal, .evaluate, and a preset's own `evaluate`); a project
   without them gets words that are true of any comparison. */
const evaluateQuestion = () => (state.preset !== 'custom' && store.preset().evaluate) || project.review?.evaluate || 'Which approach makes the task easier to finish correctly in these conditions?';
const briefFacts = h('dl', { class: 'wb-brief-facts', id: 'wb-brief-facts' });
/* The strip can be put away, which is remembered: it is for the first look,
   and the previews want its room after that. Its heading and the recording
   button stay. */
const briefToggle = iconButton('chev', 'Hide what is being compared', { class: 'wb-iconbtn wb-brief-toggle', 'aria-controls': 'wb-brief-facts', onClick: () => { store.update((w) => { w.briefClosed = !w.briefClosed; }); drawBrief(); stage.size(); } });
function drawBrief() {
  const fact = (term, text) => h('div', {}, h('dt', { class: 'wb-hint' }, term), h('dd', {}, text));
  const closed = !!store.work().briefClosed;
  brief.dataset.open = String(!closed);
  briefFacts.hidden = closed;
  briefToggle.setAttribute('aria-expanded', String(!closed));
  const label = closed ? 'Show what is being compared' : 'Hide what is being compared';
  briefToggle.setAttribute('aria-label', label); briefToggle.title = label;
  /* The question is the strip's heading, so it is what stays when the strip
     is put away. Under it: the situation on this screen when the project
     names one, and otherwise what every design shown has in common; then
     what the person in the product is trying to do. Two lines, so the
     strip takes no more of the previews' room than it did. */
  briefTitle.textContent = evaluateQuestion();
  const focus = (project.review?.focus || []).find((x) => String(state.route || '').startsWith(x.route)
    && Object.entries(x.when || {}).every(([k, v]) => (state.params[k] || Object.keys(project.scenarios.dimensions[k]?.options || {})[0]) === v));
  clear(briefFacts).append(...[focus?.situation ? fact('Situation', focus.situation) : fact('Kept the same', project.review?.same || 'The same task, the same data, and the same rules, presented through different designs.'),
    (state.preset !== 'custom' && store.preset().goal) || project.review?.goal ? fact('User goal', (state.preset !== 'custom' && store.preset().goal) || project.review.goal) : null].filter(Boolean));
}

/* These are routes, not tabs within a panel. Keep the project tree for the
   full inventory, and the common working views in reach when it is closed. */
const viewNav = h('nav', { class: 'wb-viewnav', 'aria-label': 'Workspace views' },
  ['journeys', 'scenarios', 'compare', 'decisions'].map((view) => h('button', { type: 'button', class: 'wb-viewlink', dataset: { view }, onClick: () => actions.setView(view) }, VIEW_NAME[view])));
const recordBtn = h('button', { type: 'button', class: 'wb-btn wb-btn--primary wb-record', 'data-cond': 'record', onClick: () => {
  store.set({ tab: 'context', right: true, max: false, ...(narrow.matches ? { left: false } : {}) });
  setTimeout(() => document.querySelector('.wb-panel textarea')?.focus(), 60);
} }, 'Record what you saw');
/* The recording action is the tab row's, at its right end, where a
   workspace keeps its one primary action: in the strip it took the
   question's width and put the question on two lines on a laptop. */
const workspaceHead = h('div', { class: 'wb-workspace-head' }, viewNav, recordBtn);
const briefTitle = h('strong', { class: 'wb-brief-title', id: 'wb-brief-title' });
const brief = h('section', { class: 'wb-brief', 'aria-labelledby': 'wb-brief-title' },
  h('div', { class: 'wb-brief-text' }, h('p', { class: 'wb-brief-main' }, briefTitle), briefFacts),
  h('div', { class: 'wb-brief-end' }, briefToggle));
const about = h('p', { class: 'wb-about' });
const center = h('main', { class: 'wb-center', id: 'wb-center', tabindex: '-1' }, workspaceHead, brief, bar, cond, journeys.el, about, stage.el, pages.el);

/* WHERE TWO CONTROLS SIT DEPENDS ON THE WIDTH THEY HAVE, which CSS cannot
   decide for an element that has to change parents. The conditions join
   the toolbar's row where the whole row fits, about 84.6rem, and are their
   own row under it otherwise. The recording action sits at the right of
   the tab row while the tabs leave it room, and beside the strip's toggle
   when the tabs take the row (the 54rem of workbench.css). */
const ROW_WIDE = 86 * 16, HEAD_ROOMY = 54 * 16;
function place() {
  const w = center.clientWidth;
  if (!w) return;
  const roomy = w > HEAD_ROOMY;
  if (roomy && recordBtn.parentElement !== workspaceHead) workspaceHead.append(recordBtn);
  if (!roomy && recordBtn.parentElement !== brief.lastElementChild) brief.lastElementChild.append(recordBtn);
  if ((w >= ROW_WIDE) !== rowWide) {
    rowWide = w >= ROW_WIDE;
    if (!rowWide) bar.after(cond);
    /* Only a comparison's previews move when the row changes; sizing the
       stage in any other view re-decides its caption early, before the
       fonts it measures with have loaded. */
    drawBar(); if (state.view === 'compare') stage.size();
  }
}
/* Held, so the observer lives as long as the page; the resize listener is
   the backstop for a window that changes size while the page is hidden. */
const placer = new ResizeObserver(place);
placer.observe(center);
addEventListener('resize', place);

function aboutText() {
  if (state.view === 'screens') return project.screens.find((s) => s.route === state.route)?.about || 'Somewhere between the listed screens. Pick one on the left to jump.';
  if (state.view === 'scenarios') return state.preset === 'custom' ? 'A combination of your own.' : store.preset().about;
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
  workspaceHead.hidden = state.max;
  brief.hidden = state.view !== 'compare' || state.max;
  recordBtn.hidden = state.view !== 'compare';
  for (const button of viewNav.children) {
    if (button.dataset.view === state.view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  bar.hidden = doc; stage.el.hidden = doc; pages.el.hidden = !doc;
  journeys.el.hidden = state.view !== 'journeys' || state.max;
  cond.hidden = state.view !== 'compare';
  if (cond.hidden) clear(cond);
  about.hidden = doc || state.view === 'journeys' || state.view === 'compare' || state.max; about.textContent = aboutText();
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
/* Widening brings the panels back, except over a comparison, which keeps its
   room. A frame in another page starts with no width and widens once it is
   laid out, so this is also how an embedded comparison opens. */
narrow.addEventListener('change', () => {
  if (narrow.matches) return store.set({ left: false, right: false });
  if (state.view === 'compare') { panels = { left: true, right: true }; return store.set({ left: false, right: false }); }
  /* The task keeps its room too. */
  if (tour.tasking) return;
  store.set({ left: true, right: true });
});

/* ---------- Redraw on change ---------- */
store.on(['view', 'left', 'right', 'max', 'route', 'preset', 'sync'], layout);
store.on(['view', 'journey', 'route', 'component', 'preset'], drawNav);
store.on(['view', 'alt', 'vs', 'sync', 'viewport', 'theme', 'max', 'component', 'solo'], drawBar);
store.on(['view', 'preset', 'params', 'textScale', 'viewport', 'theme', 'work'], () => { if (state.view === 'compare') drawCond(); });
store.on(['view', 'preset', 'params', 'route'], () => { if (state.view === 'compare') drawBrief(); });
store.on(['view', 'alt', 'vs', 'params', 'preset', 'theme', 'textScale', 'component', 'props', 'sync'], () => { if (!pages.is(state.view)) stage.configure(); });
store.on(['viewport', 'left', 'right', 'max', 'solo', 'view'], () => stage.size());
store.on(['view'], () => pages.render());
bus.on('ready', () => { drawNav(); drawBar(); });

drawBar(); drawNav(); if (state.view === 'compare') { drawCond(); drawBrief(); } layout(); place();
stage.configure();
pages.render();
inspector.render();
if (state.view === 'journeys') journeys.open();
if (starting) tour.task?.();
else if (!store.work().tourSeen && !embedded) tour.welcome();
root.removeAttribute('aria-busy');
