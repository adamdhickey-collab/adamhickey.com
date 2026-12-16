/* tour.js -- the welcome card, the five-step tour, and the task a visitor
   can try first when the Workbench opens inside another page. The words come from
   the project file, because they are about its product. Neither is modal:
   the product stays usable underneath, and a step is a real state of the
   Workbench rather than a picture of one, so leaving in the middle leaves
   the person somewhere useful. */

import { h, clear, icon, iconButton } from './dom.js';

export function createTour(store, actions, project) {
  const el = h('div', { class: 'wb-tour', role: 'region', 'aria-label': 'Guided tour', hidden: true });
  /* A project file says what its own tour is about. One that does not gets
     words that are true of any product. */
  const example = { viewport: 'mobile', ...project.example };
  example.welcome = example.welcome || 'Behind this card is a working product. Use it, change the conditions it runs in, compare other designs for it, and tell a coding agent what to change.';
  example.steps = example.steps || [
    'This is a working product, not a picture of one. Use the screen, and note what you would question.',
    'Another design for the same problem, with the same data and rules. Use either one and the other follows.',
    'Now both are on a smaller screen. The conditions above the previews apply to both designs.',
    'What was seen and where, what was chosen, and why. This one is an example, and it goes away when the tour ends unless you edit it.',
    'The decision becomes a change request for Claude Code, aimed at the screen and conditions it was observed in. Copy it from here. Nothing is sent.',
  ];
  let at = -1; let lit = null; let seeded = null; let brief = null; let cameFrom = null;
  const start0 = { preset: 'default', params: {}, textScale: 1, theme: 'light', solo: null };
  /* The one condition the tour changes. A project whose designs trade
     places under a scenario names it (`preset`); otherwise it is a smaller
     screen. */
  const turn = project.scenarios.presets.find((p) => p.id === example.preset);
  const changed = turn ? { ...start0, preset: turn.id, params: { ...(turn.params || {}) }, viewport: turn.viewport || 'fit', textScale: turn.textScale || 1 } : { ...start0, viewport: example.viewport };

  const light = (sel) => {
    lit?.removeAttribute('data-lit');
    lit = sel ? document.querySelector(sel) : null;
    lit?.setAttribute('data-lit', '');
    lit?.scrollIntoView({ block: 'nearest' });
  };

  /* One question, carried through every step, so the tour shows a design
     decision being made and not a list of features. */
  const tourSteps = [
    { title: 'Start with a question', text: example.steps[0], target: '.wb-stage',
      run: () => { store.set({ ...start0, viewport: 'fit' }); actions.setView('screens', { route: example.route, alt: example.compare[0] }); } },
    { title: 'Compare another design', text: example.steps[1], target: '.wb-stage',
      run: () => { store.set({ ...start0, viewport: 'fit' }); actions.setView('compare', { vs: example.compare, route: example.route }); } },
    { title: 'Change one condition', text: example.steps[2], target: '.wb-cond',
      run: () => { store.set(changed); actions.setView('compare', { vs: example.compare, route: example.route }); } },
    { title: 'Record the judgment', text: example.steps[3], target: '.wb-page',
      run: () => { if (!seeded) { seeded = actions.seedDecision(example.decision); } actions.setView('decisions'); } },
    { title: 'Brief the agent', text: example.steps[4], target: '.wb-inspector',
      run: () => {
        store.set(changed); actions.setView('screens', { route: example.route, alt: example.compare[0] });
        const aim = { target: { view: 'screens', alt: example.compare[0], route: example.route, ...changed, component: null }, from: null };
        brief = brief || (seeded && actions.fillAgentFrom(seeded.id, { ...example.prompt, ...aim })) || actions.fillAgent({ ...example.prompt, ...aim });
        actions.openTab('agent');
      } },
  ];

  /* The task, tried before the comparison: the first design alone, from the
     home screen, so the second design answers a question the visitor has
     already met. The project file writes it; one without a task has none. */
  const job = example.task;
  /* The product gets the room: both panels are put away, as they are over a
     comparison. */
  const one = (route) => () => { store.set({ ...start0, viewport: 'fit' }); actions.setView('screens', { route, alt: example.compare[0] }); store.set({ left: false, right: false }); };
  const taskSteps = job && [
    { ...job.steps[0], target: '.wb-stage', run: one(project.home) },
    { ...job.steps[1], target: '.wb-stage', run: one(example.route) },
    { ...job.steps[2], target: '.wb-stage', run: tourSteps[1].run },
  ];
  let steps = tourSteps;
  /* Opening the payment is the first step done, so the card moves on. */
  store.on(['route'], (state) => { if (steps === taskSteps && at === 0 && state.route === example.route) show(1); });

  function draw(content) { el.hidden = false; clear(el).append(...content); }

  function show(i) {
    at = i;
    const s = steps[i];
    s.run();
    draw([
      h('div', { class: 'wb-tour-head' }, h('p', { class: 'wb-tour-count' }, `${i + 1} of ${steps.length}`), iconButton('x', steps === taskSteps ? 'Close' : 'Close the tour', { onClick: end })),
      h('h2', { class: 'wb-tour-title', tabindex: '-1' }, s.title), h('p', {}, s.text),
      h('div', { class: 'wb-actions' }, i ? h('button', { type: 'button', class: 'wb-btn', onClick: () => show(i - 1) }, 'Back') : null,
        h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: () => (i === steps.length - 1 ? end() : show(i + 1)) }, i === steps.length - 1 ? 'Done' : 'Next'))]);
    light(s.target);
    el.querySelector('h2').focus({ preventScroll: true });
  }

  function end() {
    light(null);
    if (seeded) { actions.unseedDecision(seeded); seeded = null; }
    if (brief) { actions.clearAgent(brief); brief = null; }
    at = -1; el.hidden = true;
    store.update((w) => { w.tourSeen = true; if (steps === taskSteps) w.taskSeen = true; });
    (cameFrom?.isConnected ? cameFrom : document.getElementById('wb-tour-btn'))?.focus();
  }

  function welcome() {
    draw([
      h('div', { class: 'wb-tour-head' }, h('p', { class: 'wb-tour-count' }, 'Design Workbench'), iconButton('x', 'Close', { onClick: end })),
      h('h2', { class: 'wb-tour-title' }, 'Three designs worked. Which should ship?'),
      h('p', {}, example.welcome),
      h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: start }, icon('play'), 'Take the one-minute tour'), h('button', { type: 'button', class: 'wb-btn', onClick: end }, 'Look around'))]);
  }

  function start() { steps = tourSteps; cameFrom = document.getElementById('wb-tour-btn'); show(0); }

  /* The card over the start of the task. Skipping it goes where the task
     ends, at the comparison. */
  function task() {
    steps = taskSteps; cameFrom = document.getElementById('wb-tour-btn');
    draw([
      h('div', { class: 'wb-tour-head' }, h('p', { class: 'wb-tour-count' }, 'Design Workbench'), iconButton('x', 'Close', { onClick: end })),
      h('h2', { class: 'wb-tour-title' }, job.title),
      h('p', {}, job.text),
      h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: () => show(0) }, icon('play'), 'Walk through it'),
        h('button', { type: 'button', class: 'wb-btn', onClick: () => { tourSteps[1].run(); end(); } }, 'Skip to the comparison'))]);
  }

  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(); } });
  return { el, start, welcome, task: taskSteps ? task : null, get active() { return at >= 0; }, get tasking() { return steps === taskSteps && !el.hidden; } };
}
