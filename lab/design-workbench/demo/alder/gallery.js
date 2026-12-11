/* gallery.js -- Alder's components, one at a time, for the Workbench's
   Components view. Each entry names its properties so the inspector can
   draw a control for each; render() uses the same functions the product's
   screens use, so what is shown here is the component and not a copy. */

import { dataset } from './data.js';
import { createStore } from './store.js';
import { button, status, exception, notice, decisionForm, emptyQueue, loadFailed, loading, restricted, FLAGS } from './ui.js';

const sample = createStore();
sample.state.payments = dataset('returning');
sample.state.load = 'ready';

export const COMPONENTS = [
  {
    id: 'button', name: 'Button', source: 'demo/alder/ui.js → button()',
    about: 'One primary action a group. A busy button keeps its place and says it is saving.',
    tokens: ['--al-accent', '--al-on-accent', '--al-danger', '--al-line-strong', '--al-radius'],
    props: {
      label: { type: 'text', value: 'Approve' },
      variant: { type: 'select', options: ['primary', 'secondary', 'danger', 'quiet'], value: 'primary' },
      icon: { type: 'select', options: ['none', 'check', 'reply', 'x', 'undo'], value: 'check' },
      busy: { type: 'boolean', value: false },
      disabled: { type: 'boolean', value: false },
    },
    render: (p) => button({ label: p.label, variant: p.variant, icon: p.icon === 'none' ? null : p.icon, busy: p.busy, disabled: p.disabled }),
  },
  {
    id: 'status', name: 'Status', source: 'demo/alder/ui.js → status()',
    about: 'An icon and words before a color, so the status survives grayscale and a screen reader.',
    tokens: ['--al-ok', '--al-warn', '--al-danger', '--al-muted'],
    props: { status: { type: 'select', options: ['pending', 'approved', 'escalated', 'changes_requested', 'rejected'], value: 'pending' } },
    render: (p) => status(p.status),
  },
  {
    id: 'exception', name: 'Exception', source: 'demo/alder/ui.js → exception()',
    about: 'What is unusual, the two things that differ, and the check to make before deciding.',
    tokens: ['--al-warn', '--al-warn-bg', '--al-line'],
    props: {
      flag: { type: 'select', options: ['bank_changed', 'duplicate', 'amount_mismatch', 'over_limit', 'new_vendor', 'resubmitted'], value: 'bank_changed' },
      check: { type: 'boolean', value: true },
    },
    render: (p) => {
      const pay = sample.state.payments.find((x) => x.flags.includes(p.flag));
      return `<ul class="al-exceptions">${exception(pay, p.flag, { check: p.check })}</ul>`;
    },
  },
  {
    id: 'decision-form', name: 'Decision form', source: 'demo/alder/ui.js → decisionForm()',
    about: 'One form for approve, request changes, and reject. A failed save keeps what was typed.',
    tokens: ['--al-surface', '--al-line-strong', '--al-danger', '--al-focus'],
    props: {
      verb: { type: 'select', options: ['approve', 'request_changes', 'reject'], value: 'request_changes' },
      errors: { type: 'boolean', value: false },
      saveFailed: { type: 'boolean', value: false },
    },
    render: (p) => {
      const id = 'PAY-2041';
      const state = { ...sample.state, busy: null, error: p.saveFailed ? { id, message: 'Alder could not reach the server, so nothing was saved. Your entries are still here.' } : null };
      return decisionForm({ store: sample, state, draft: { errors: p.errors ? sample.validate(p.verb, id, {}) : {} } }, p.verb, sample.byId(id), { cancelHref: '#/~component/decision-form' });
    },
  },
  {
    id: 'notice', name: 'Confirmation', source: 'demo/alder/ui.js → notice()',
    about: 'Says what just happened without taking focus, and offers Undo while it still applies.',
    tokens: ['--al-ink', '--al-surface'],
    props: { text: { type: 'text', value: 'Approved PAY-2044.' }, undo: { type: 'boolean', value: true } },
    render: (p) => notice({ notice: { text: p.text, undo: p.undo }, last: p.undo ? {} : null }),
  },
  {
    id: 'state', name: 'Empty, loading, and error states', source: 'demo/alder/ui.js',
    about: 'What a list shows when it has nothing to show, and what the person can do next.',
    tokens: ['--al-muted', '--al-line'],
    props: { kind: { type: 'select', options: ['empty', 'loading', 'failed', 'restricted'], value: 'empty' } },
    render: (p) => ({ empty: emptyQueue, loading: () => loading(4), failed: loadFailed, restricted: () => restricted('Your role can view payments but not decide on them. Ask an accounts payable manager.') }[p.kind]()),
  },
];

export const manifest = () => COMPONENTS.map(({ render, ...rest }) => rest);

export function renderComponent(id, props = {}) {
  const c = COMPONENTS.find((x) => x.id === id) || COMPONENTS[0];
  const values = Object.fromEntries(Object.entries(c.props).map(([k, def]) => [k, props[k] ?? def.value]));
  return `<div class="al-app al-gallery"><main class="al-main"><h1 class="al-visually-hidden" tabindex="-1" data-main>${c.name}</h1><div class="al-specimen">${c.render(values)}</div></main></div>`;
}
