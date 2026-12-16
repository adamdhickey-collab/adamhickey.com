/* journeys.js -- the Journey Explorer: a map of one journey over the live
   application, which follows the person as they use the real screens.

   The map is not a script. Pressing a step takes the frame to that step's
   address; using the application moves the map by itself, because the
   application reports where it is and what happened (client.js). A fork is
   finished by the event its branch names, so "Approve" is done when a
   payment was approved, not when a button was pressed. */

import { h, clear, icon } from './dom.js';

export function createJourneys(store, stage, bus, actions) {
  const { state, project } = store;
  const el = h('section', { class: 'wb-journey', 'aria-label': 'Journey map' });
  const progress = {};

  const journey = () => project.journeys.find((j) => j.id === state.journey) || project.journeys[0];
  const prog = (j) => (progress[j.id] = progress[j.id] || { at: null, done: new Set(), branch: null });
  const keyOf = (step, branch) => (branch ? step.id + '.' + branch.id : step.id);
  const flat = (j) => j.steps.flatMap((s) => (s.branches ? s.branches.map((b) => ({ step: s, branch: b, key: keyOf(s, b), route: b.route })) : [{ step: s, key: s.id, route: s.route }]));

  function reach(j, key) {
    const p = prog(j);
    p.at = key;
    p.done.add(key);
    store.set({ step: key });
    render();
  }

  function goTo(j, entry) {
    const { step, branch } = entry;
    if (step.after && !prog(j).done.has(entry.key)) return;
    const preset = (branch || step).scenario;
    if (preset) actions.applyPreset(preset, { navigate: false });
    if (entry.route) stage.go(entry.route);
    reach(j, entry.key);
  }

  function start(j, { reset = true } = {}) {
    progress[j.id] = { at: null, done: new Set(), branch: null };
    if (reset) stage.reset();
    actions.applyPreset(j.scenario || 'default', { navigate: false });
    const first = flat(j)[0];
    if (first.route) stage.go(first.route);
    reach(j, first.key);
  }

  bus.on('route', ({ frame, route }) => {
    if (state.view !== 'journeys' || frame !== stage.primary) return;
    const j = journey(); const p = prog(j);
    const hit = flat(j).filter((e) => e.route === route && !(e.step.after && !p.done.has(e.key)));
    if (!hit.length) return;
    /* After a decision the payment's own address is the confirmation, not
       "read it" again, so prefer the latest step already reached. */
    const entry = hit.length > 1 && p.branch ? hit[hit.length - 1] : hit[0];
    if (p.at !== entry.key && !(p.branch && !entry.step.after)) reach(j, entry.key);
  });

  bus.on('event', ({ frame, name }) => {
    if (state.view !== 'journeys' || frame !== stage.primary) return;
    const j = journey(); const p = prog(j);
    /* An application says a decision was taken back with an event whose
       name ends in .undo; the fork it closed opens again. */
    if (name.endsWith('.undo') && p.branch) { p.done.delete(p.branch); const fork = j.steps.find((s) => s.branches); j.steps.filter((s) => s.after).forEach((s) => p.done.delete(s.id)); p.branch = null; reach(j, fork ? flat(j).find((e) => e.step === fork).key : flat(j)[0].key); return; }
    for (const s of j.steps) {
      const b = s.branches?.find((x) => x.done === name);
      if (b) {
        p.branch = keyOf(s, b); p.done.add(p.branch);
        const next = j.steps[j.steps.indexOf(s) + 1];
        reach(j, next && next.after === 'branch' ? next.id : p.branch);
        return;
      }
      if (s.after === 'event' && s.done === name) { reach(j, s.id); return; }
    }
  });

  bus.on('reset', () => { if (state.view === 'journeys') { const j = journey(); progress[j.id] = { at: flat(j)[0].key, done: new Set([flat(j)[0].key]), branch: null }; render(); } });

  function stepButton(j, entry, n) {
    const p = prog(j);
    const { step, branch } = entry;
    const locked = !!step.after && !p.done.has(entry.key);
    const current = p.at === entry.key;
    const done = p.done.has(entry.key) && !current;
    return h('button', {
      type: 'button', class: 'wb-step', 'aria-current': current ? 'step' : null, 'aria-disabled': locked ? 'true' : null,
      title: locked ? 'Reached by using the application' : null,
      dataset: { state: current ? 'current' : done ? 'done' : locked ? 'locked' : 'todo', key: entry.key },
      onClick: () => goTo(j, entry),
    }, branch ? null : h('span', { class: 'wb-step-n' }, done ? icon('check') : String(n)), h('span', { class: 'wb-step-name' }, (branch || step).name), done && branch ? icon('check') : null,
    h('span', { class: 'wb-visually-hidden' }, current ? ' (you are here)' : done ? ' (done)' : locked ? ' (not reached yet)' : ''));
  }

  function render() {
    const j = journey(); const p = prog(j);
    const entries = flat(j);
    const last = j.steps[j.steps.length - 1];
    const complete = p.done.has(last.id) && (last.after || p.at === last.id);
    const at = entries.find((e) => e.key === p.at);
    const branch = p.branch && entries.find((e) => e.key === p.branch)?.branch;
    const map = h('ol', { class: 'wb-map' }, j.steps.map((s, i) => h('li', { class: s.branches ? 'wb-map-fork' : 'wb-map-step' },
      s.branches
        ? [h('span', { class: 'wb-fork-name' }, h('span', { class: 'wb-step-n' }, p.branch && entries.some((e) => e.step === s && e.key === p.branch) ? icon('check') : String(i + 1)), s.name), h('ul', { class: 'wb-fork', 'aria-label': s.name + ', ways out' }, s.branches.map((b) => h('li', {}, stepButton(j, { step: s, branch: b, key: keyOf(s, b), route: b.route }, i + 1))))]
        : stepButton(j, { step: s, key: s.id, route: s.route }, i + 1))));
    const say = complete
      ? h('p', { class: 'wb-journey-say' }, h('strong', {}, 'Journey complete. '), branch ? branch.outcome + ' ' : '', j.steps.some((s) => s.branches) ? 'Restart to try another way out.' : 'Restart to walk it again.')
      : h('p', { class: 'wb-journey-say' }, h('strong', {}, (at?.branch || at?.step)?.name + ': '), at?.step.about || '');
    clear(el).append(
      h('div', { class: 'wb-journey-head' },
        h('div', {}, h('h2', { class: 'wb-journey-title' }, j.name), h('p', { class: 'wb-journey-about' }, j.about)),
        h('button', { type: 'button', class: 'wb-btn', onClick: () => start(j) }, icon('reset'), 'Restart')),
      map, say);
  }

  function open({ fresh = false } = {}) {
    const j = journey(); const p = prog(j);
    const wanted = state.step && flat(j).find((e) => e.key === state.step);
    if (fresh || !p.at) {
      if (wanted && !wanted.step.after && !fresh) { actions.applyPreset(j.scenario || state.preset, { navigate: false }); goTo(j, wanted); } else start(j, { reset: fresh });
    } else {
      const here = flat(j).find((e) => e.key === p.at);
      if (here?.route && here.route !== state.route) start(j); else render();
    }
  }

  return { el, open, render };
}
