/* gallery.js -- Passdown's components, one at a time, for the Workbench's
   Components view. Each entry names its properties so the inspector can
   draw a control for each; render() uses the same functions the product's
   screens use, so what is shown here is the component and not a copy. */

import { dataset, CURRENT } from './data.js';
import { createStore } from './store.js';
import { button, status, entry, note, decisionForm, notice, emptyHome, loadFailed, loading, restricted } from './ui.js';

const sample = createStore();
sample.state.handovers = dataset();
sample.state.load = 'ready';
const NOTES = Object.fromEntries(['full', 'brief', 'long'].map((kind) => [kind, dataset({ note: kind })[0]]));

export const COMPONENTS = [
  {
    id: 'button', name: 'Button', source: 'demo/passdown/ui.js → button()',
    about: 'One primary action a group. A busy button keeps its place and says it is saving.',
    tokens: ['--pd-accent', '--pd-on-accent', '--pd-line-strong', '--pd-radius'],
    props: {
      label: { type: 'text', value: 'Accept the handover' },
      variant: { type: 'select', options: ['primary', 'secondary', 'quiet'], value: 'primary' },
      icon: { type: 'select', options: ['none', 'check', 'ask', 'up', 'undo'], value: 'check' },
      busy: { type: 'boolean', value: false },
      disabled: { type: 'boolean', value: false },
    },
    render: (p) => button({ label: p.label, variant: p.variant, icon: p.icon === 'none' ? null : p.icon, busy: p.busy, disabled: p.disabled }),
  },
  {
    id: 'status', name: 'Status', source: 'demo/passdown/ui.js → status()',
    about: 'An icon and words before a color, so the status survives grayscale and a screen reader.',
    tokens: ['--pd-ok', '--pd-accent', '--pd-muted'],
    props: { status: { type: 'select', options: ['waiting', 'accepted', 'asked', 'raised'], value: 'waiting' } },
    render: (p) => status(p.status),
  },
  {
    id: 'entry', name: 'Log entry', source: 'demo/passdown/ui.js → entry()',
    about: 'What was written in a field. When it is a change for the person reading, it says when it changed and what was true before.',
    tokens: ['--pd-change', '--pd-ink', '--pd-line'],
    props: { changed: { type: 'boolean', value: true }, was: { type: 'boolean', value: true } },
    render: (p) => {
      const e = sample.state.handovers[0].entries.find((x) => x.bypass);
      return `<ul class="pd-entries">${entry({ store: { isChange: () => p.changed } }, { ...e, was: p.was ? e.was : undefined })}</ul>`;
    },
  },
  {
    id: 'note', name: 'Operator’s note', source: 'demo/passdown/ui.js → note()',
    about: 'The outgoing operator’s own words, with who wrote them and when. Plain sets them like any other entry.',
    tokens: ['--pd-note-bg', '--pd-ink', '--pd-muted'],
    props: { note: { type: 'select', options: ['full', 'brief', 'long'], value: 'full' }, plain: { type: 'boolean', value: false } },
    render: (p) => note(NOTES[p.note], { plain: p.plain }),
  },
  {
    id: 'decision-form', name: 'Sign-off form', source: 'demo/passdown/ui.js → decisionForm()',
    about: 'One form for accept, ask, and raise. A failed save keeps what was typed.',
    tokens: ['--pd-surface', '--pd-line-strong', '--pd-danger', '--pd-focus'],
    props: {
      verb: { type: 'select', options: ['accept', 'ask', 'raise'], value: 'accept' },
      errors: { type: 'boolean', value: false },
      saveFailed: { type: 'boolean', value: false },
    },
    render: (p) => {
      const state = { ...sample.state, busy: null, error: p.saveFailed ? { id: CURRENT, message: 'Passdown could not reach the server, so nothing was saved. Your entries are still here.' } : null };
      return decisionForm({ store: sample, state, draft: { errors: p.errors ? sample.validate(p.verb, CURRENT, {}) : {} } }, p.verb, sample.byId(CURRENT), { cancelHref: '#/~component/decision-form' });
    },
  },
  {
    id: 'notice', name: 'Confirmation', source: 'demo/passdown/ui.js → notice()',
    about: 'Says what just happened without taking focus, and offers Undo while it still applies.',
    tokens: ['--pd-ink', '--pd-surface'],
    props: { text: { type: 'text', value: 'Accepted H-1209-N. You have the unit.' }, undo: { type: 'boolean', value: true } },
    render: (p) => notice({ notice: { text: p.text, undo: p.undo }, last: p.undo ? {} : null }),
  },
  {
    id: 'state', name: 'Empty, loading, and error states', source: 'demo/passdown/ui.js',
    about: 'What the page shows when it has nothing to show, and what the person can do next.',
    tokens: ['--pd-muted', '--pd-line'],
    props: { kind: { type: 'select', options: ['empty', 'loading', 'failed', 'restricted'], value: 'empty' } },
    render: (p) => ({ empty: emptyHome, loading: () => loading(4), failed: loadFailed, restricted: () => restricted('Your role can read handovers but not accept them. The incoming operator accepts.') }[p.kind]()),
  },
];

export const manifest = () => COMPONENTS.map(({ render, ...rest }) => rest);

export function renderComponent(id, props = {}) {
  const c = COMPONENTS.find((x) => x.id === id) || COMPONENTS[0];
  const values = Object.fromEntries(Object.entries(c.props).map(([k, def]) => [k, props[k] ?? def.value]));
  return `<div class="pd-app pd-gallery"><main class="pd-main"><h1 class="pd-visually-hidden" tabindex="-1" data-main>${c.name}</h1><div class="pd-specimen">${c.render(values)}</div></main></div>`;
}
