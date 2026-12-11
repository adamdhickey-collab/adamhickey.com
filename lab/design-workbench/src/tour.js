/* tour.js -- the welcome card and the five-step tour. Neither is modal:
   the product stays usable underneath, and a step is a real state of the
   Workbench rather than a picture of one, so leaving in the middle leaves
   the person somewhere useful. */

import { h, clear, icon, iconButton } from './dom.js';

export function createTour(store, actions, project) {
  const el = h('div', { class: 'wb-tour', role: 'region', 'aria-label': 'Guided tour', hidden: true });
  const example = project.example;
  let at = -1; let lit = null; let seeded = null; let cameFrom = null;

  const light = (sel) => {
    lit?.removeAttribute('data-lit');
    lit = sel ? document.querySelector(sel) : null;
    lit?.setAttribute('data-lit', '');
    lit?.scrollIntoView({ block: 'nearest' });
  };

  const steps = [
    { title: 'Walk the journey', text: 'This is a working product, not a picture of one. Press a step to go there, or use the screen itself and the map follows.', target: '.wb-journey',
      run: () => { actions.applyPreset('default', { navigate: false }); actions.setView('journeys', { journey: example.journey, step: null, fresh: true }); } },
    { title: 'Change the situation', text: 'The same payment, now opened by someone with a view-only role. Each scenario changes the conditions and leaves the code alone.', target: '.wb-inspector',
      run: () => { actions.setView('scenarios'); actions.openTab('context'); actions.applyPreset(example.scenario); } },
    { title: 'Compare two designs', text: 'Two bets on the same payment, with the same data and rules. Use one and the other follows. You decide which reads better.', target: '.wb-stage',
      run: () => { actions.applyPreset('default', { navigate: false }); actions.setView('compare', { vs: example.compare, route: example.route }); actions.openTab('context'); } },
    { title: 'Record the decision', text: 'What you chose, what you turned down, and why. This one is an example, and it goes away when the tour ends unless you edit it.', target: '.wb-page',
      run: () => { if (!seeded) { seeded = actions.seedDecision(example.decision); } actions.setView('decisions'); } },
    { title: 'Instruct the agent', text: 'The problem, the scenario, and the system’s constraints become a prompt for Claude Code. Copy it from here. Nothing is sent.', target: '.wb-inspector',
      run: () => { actions.setView('screens', { route: example.route, alt: example.compare[0] }); actions.fillAgent(example.prompt); actions.openTab('agent'); } },
  ];

  function draw(content) { el.hidden = false; clear(el).append(...content); }

  function show(i) {
    at = i;
    const s = steps[i];
    s.run();
    draw([
      h('div', { class: 'wb-tour-head' }, h('p', { class: 'wb-tour-count' }, `${i + 1} of ${steps.length}`), iconButton('x', 'Close the tour', { onClick: end })),
      h('h2', { class: 'wb-tour-title', tabindex: '-1' }, s.title), h('p', {}, s.text),
      h('div', { class: 'wb-actions' }, i ? h('button', { type: 'button', class: 'wb-btn', onClick: () => show(i - 1) }, 'Back') : null,
        h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: () => (i === steps.length - 1 ? end() : show(i + 1)) }, i === steps.length - 1 ? 'Done' : 'Next'))]);
    light(s.target);
    el.querySelector('h2').focus({ preventScroll: true });
  }

  function end() {
    light(null);
    if (seeded) { actions.unseedDecision(seeded); seeded = null; }
    at = -1; el.hidden = true;
    store.update((w) => { w.tourSeen = true; });
    (cameFrom?.isConnected ? cameFrom : document.getElementById('wb-tour-btn'))?.focus();
  }

  function welcome() {
    draw([
      h('div', { class: 'wb-tour-head' }, h('p', { class: 'wb-tour-count' }, 'Design Workbench'), iconButton('x', 'Close', { onClick: end })),
      h('h2', { class: 'wb-tour-title' }, 'A new workspace for product designers.'),
      h('p', {}, 'Behind this card is a working payment approval product. Use it, change its situation, compare other designs for it, and tell a coding agent what to fix.'),
      h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: start }, icon('play'), 'Take the one-minute tour'), h('button', { type: 'button', class: 'wb-btn', onClick: end }, 'Look around'))]);
  }

  function start() { cameFrom = document.getElementById('wb-tour-btn'); show(0); }

  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(); } });
  return { el, start, welcome, get active() { return at >= 0; } };
}
