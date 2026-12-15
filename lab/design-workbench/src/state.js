/* state.js -- what the Workbench is showing, and what the designer has
   written down.

   TWO KINDS OF STATE, kept apart on purpose.
   - The view (which journey, scenario, alternative, viewport) lives in the
     address, after the #, so any state can be linked to. Nothing about it
     is saved: a fresh visit opens the curated example.
   - The work (notes, reviews, decisions, checklist marks) lives in
     localStorage under one key per project, and nowhere else. Nothing is
     sent anywhere. A review is filed under the conditions it was made in
     (see conditions.js), so `evaluation.conditions` is keyed by them. */

const VIEW_DEFAULTS = {
  view: 'journeys', journey: null, screen: null, component: null,
  preset: 'default', params: {}, alt: null, vs: [], sync: true,
  viewport: 'fit', theme: 'light', textScale: 1, route: null, tab: 'context',
};

export function createState(project, { fresh = false } = {}) {
  const listeners = [];
  const state = {
    ...VIEW_DEFAULTS,
    journey: project.journeys[0]?.id, screen: project.screens[0]?.id,
    alt: project.alternatives[0]?.id, vs: project.alternatives.map((a) => a.id),
    route: project.home,
    left: true, right: true, max: false, step: null, solo: null,
  };

  const key = 'design-workbench:' + project.id;
  /* The project the address names, if it names one. A plain address opens
     the first project, and its links stay plain. */
  const named = new URLSearchParams(location.search).get('project') === project.id ? project.id : null;
  let work = { notes: [], evaluation: { conditions: {}, preferred: null, rationale: '' }, decisions: [], checklist: {}, tourSeen: false };
  /* fresh: the Workbench is a demonstration in someone else's page, and a
     reload of that page starts it over, saved work included. */
  if (fresh) { try { localStorage.removeItem(key); } catch { /* storage unavailable */ } }
  try { work = { ...work, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch { /* private mode or bad JSON: start clean */ }
  /* Before reviews were filed by condition, ratings and observations sat
     on the evaluation itself with nothing saying where they were made.
     They are kept, and labeled as exactly that. */
  const ev = work.evaluation;
  ev.conditions = ev.conditions || {};
  if (Object.keys(ev.ratings || {}).length || Object.values(ev.notes || {}).some((n) => n && n.trim())) ev.conditions.unrecorded = { label: 'Conditions not recorded', ratings: ev.ratings || {}, notes: ev.notes || {}, answers: {} };
  delete ev.ratings; delete ev.notes;
  const save = () => { try { localStorage.setItem(key, JSON.stringify(work)); } catch { /* storage unavailable */ } };

  function toHash() {
    const q = new URLSearchParams();
    q.set('view', state.view);
    if (state.view === 'journeys') { q.set('journey', state.journey); if (state.step) q.set('step', state.step); }
    if (state.view === 'components') q.set('component', state.component || '');
    if (state.view === 'compare') { q.set('vs', state.vs.join(',')); if (!state.sync) q.set('sync', '0'); if (state.solo) q.set('show', state.solo); } else q.set('alt', state.alt);
    if (state.preset !== 'default') q.set('scenario', state.preset);
    Object.entries(state.params).forEach(([k, v]) => q.set('p.' + k, v));
    if (state.viewport !== 'fit') q.set('vp', state.viewport);
    if (state.theme !== 'light') q.set('theme', state.theme);
    if (state.textScale !== 1) q.set('scale', String(state.textScale));
    if (state.route && state.route !== project.home) q.set('route', state.route);
    return '#' + q.toString();
  }

  function fromHash(hash) {
    const q = new URLSearchParams(hash.replace(/^#/, ''));
    if (![...q.keys()].length) return {};
    const patch = {};
    const has = (list, id) => list.some((x) => x.id === id);
    if (q.get('view')) patch.view = q.get('view');
    if (has(project.journeys, q.get('journey'))) patch.journey = q.get('journey');
    if (q.get('step')) patch.step = q.get('step');
    if (q.get('component')) patch.component = q.get('component');
    if (has(project.alternatives, q.get('alt'))) patch.alt = q.get('alt');
    if (q.get('vs')) { const vs = q.get('vs').split(',').filter((id) => has(project.alternatives, id)); if (vs.length > 1) patch.vs = vs; }
    if (q.get('sync') === '0') patch.sync = false;
    if (has(project.alternatives, q.get('show'))) patch.solo = q.get('show');
    if (has(project.scenarios.presets, q.get('scenario'))) patch.preset = q.get('scenario');
    const params = {};
    q.forEach((v, k) => { if (k.startsWith('p.') && project.scenarios.dimensions[k.slice(2)]?.options[v]) params[k.slice(2)] = v; });
    if (patch.preset || Object.keys(params).length) patch.params = { ...(project.scenarios.presets.find((p) => p.id === (patch.preset || 'default'))?.params || {}), ...params };
    if (q.get('vp')) patch.viewport = q.get('vp');
    if (q.get('theme') === 'dark') patch.theme = 'dark';
    if (Number(q.get('scale')) > 0) patch.textScale = Number(q.get('scale'));
    if (q.get('route')) patch.route = q.get('route');
    return patch;
  }

  function set(patch, { silent = false } = {}) {
    const changed = Object.keys(patch).filter((k) => JSON.stringify(patch[k]) !== JSON.stringify(state[k]));
    if (!changed.length) return;
    Object.assign(state, patch);
    history.replaceState(null, '', toHash());
    if (!silent) listeners.forEach(([keys, fn]) => { if (!keys || keys.some((k) => changed.includes(k))) fn(state, changed); });
  }

  Object.assign(state, fromHash(location.hash));

  return {
    state, set, project,
    on: (keys, fn) => listeners.push([keys, fn]),
    /* A project opened by name is part of the address, so a link to a
       screen in it carries the name too. */
    link: () => location.origin + location.pathname + (named ? '?project=' + encodeURIComponent(named) : '') + toHash(),
    hash: toHash,
    /* Goes to a state saved as an address, such as a review's. */
    open: (hash) => set({ preset: 'default', params: {}, viewport: 'fit', theme: 'light', textScale: 1, solo: null, ...fromHash(hash) }),
    work: () => work,
    update: (fn) => { fn(work); save(); listeners.forEach(([keys, f]) => { if (keys && keys.includes('work')) f(state, ['work']); }); },
    /* Resolves the scenario the frames should run: the app's parameters,
       plus the two the Workbench owns (viewport and text size). */
    preset: () => project.scenarios.presets.find((p) => p.id === state.preset) || project.scenarios.presets[0],
  };
}
