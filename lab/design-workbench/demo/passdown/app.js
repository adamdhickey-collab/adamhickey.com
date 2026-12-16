/* app.js -- Passdown's entry point: the router, the rendering loop, and the
   wiring between the store, the three alternatives, and the Workbench.

   Passdown is a demonstration product, not part of the Workbench. It talks to
   the Workbench only through src/client.js, the same file any other
   application would import, and shares no code with Alder.

   ROUTES are addresses, including an action in progress, so every state a
   journey or a deep link names can be reached directly:
     /                        the handover waiting, and the ones before it
     /handovers/H-1209-N      one handover
     /handovers/H-1209-N/accept | ask | raise
     /~component/button       one component, for the Components view

   RENDERING replaces the app's markup and then puts focus back where it
   was, by data-fk. Typing never re-renders: fields write to a draft, and
   the draft survives a failed save.

   A FORM OPENS WHERE ITS DESIGN PUTS THE SIGN-OFF, which in one design is
   the bottom of a long page. So opening one moves to it: focus for the
   person who pressed, a scroll and no focus for a design that is only
   repeating what was pressed in another. */

import { connectWorkbench, applyPresentation, configFromLocation, collectTokens } from '../../src/client.js';
import { createStore } from './store.js';
import { VERB } from './ui.js';
import { manifest, renderComponent } from './gallery.js';
import * as checklist from './views/checklist.js';
import * as note from './views/note.js';
import * as changes from './views/changes.js';

const VIEWS = { checklist, note, changes };
const DEFAULTS = { reader: 'regular', shift: 'typical', note: 'full', network: 'ok', validation: 'off' };

const root = document.getElementById('passdown') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'passdown' }));
const store = createStore();
const ui = { alt: 'checklist', route: '/', draft: {}, introDismissed: false, open: {}, props: {} };
let home = '/';
/* A form asked for by address (a deep link, a Workbench screen) has not
   been shown yet when the handover is still loading. This remembers to
   bring it into view on the first render that has it. */
let owed = false;

function parse(route) {
  const [path, qs = ''] = route.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs));
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === '~component') return { name: 'component', id: parts[1], query };
  if (parts[0] === 'handovers' && parts[1]) return { name: 'detail', id: parts[1], verb: VERB[parts[2]] ? parts[2] : null, query };
  return { name: 'home', query };
}

function title(r) {
  if (r.name === 'component') return 'Component';
  if (r.name === 'detail') return r.id + (r.verb ? ', ' + r.verb : '');
  return 'Handovers';
}

/* In the "validation errors" scenario a form opens already showing what an
   empty submit would say, so the error design can be looked at directly. */
function prime() {
  const r = parse(ui.route);
  if (r.name === 'detail' && r.verb && store.state.config.validation === 'eager' && !ui.draft.touched && store.state.load === 'ready') {
    ui.draft.errors = store.validate(VERB[r.verb], r.id, ui.draft);
  }
}

function render({ focusMain = false, focusInvalid = false, reveal = false } = {}) {
  /* Focus is only put back if this document had it. Inside a Workbench
     frame the person may be working in the Workbench, and a re-render here
     must not pull them in. */
  const active = document.activeElement;
  const fk = document.hasFocus() && active && root.contains(active) ? active.dataset.fk : null;
  const sel = fk && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
  const r = parse(ui.route);
  prime();
  const ctx = { store, state: store.state, ui, draft: ui.draft, route: r, user: store.user() };
  root.innerHTML = r.name === 'component' ? renderComponent(r.id, ui.props) : VIEWS[ui.alt].render(ctx);
  document.title = title(r) + ' · Passdown';

  const form = root.querySelector('[data-form-title]');
  let target = null;
  if (focusInvalid) target = root.querySelector('[aria-invalid="true"], fieldset[aria-describedby] input');
  else if (focusMain) target = form || root.querySelector('[data-main]');
  else if (fk) target = root.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
  if (target) {
    target.focus({ preventScroll: true });
    if (sel && target.setSelectionRange) { try { target.setSelectionRange(sel[0], sel[1]); } catch { /* not a text field */ } }
  }
  if ((focusMain || reveal || owed) && form) {
    const box = form.closest('form');
    box.scrollIntoView({ block: box.offsetHeight > window.innerHeight ? 'start' : 'center' });
    owed = false;
  }
  else if (focusInvalid && target) target.scrollIntoView({ block: 'center' });
  else if (focusMain) window.scrollTo(0, 0);
}

function go(route, { remote = false } = {}) {
  const prev = parse(ui.route), next = parse(route);
  if (prev.verb && (prev.verb !== next.verb || prev.id !== next.id)) { ui.draft = {}; store.state.error = null; }
  if (prev.id !== next.id) ui.open = {};
  ui.route = route;
  render({ focusMain: !remote, reveal: remote && !!next.verb });
  if (!wb.embedded) history.replaceState(null, '', '#' + route);
  if (!remote) wb.route(route, title(next));
}

function readForm(form) {
  const data = new FormData(form);
  return { note: (data.get('note') || '').toString(), reason: (data.get('reason') || '').toString(), ack: data.get('ack') === 'on' };
}

async function decide(verb, id, form = {}, { remote = false } = {}) {
  const res = await store.decide(verb, id, form);
  if (res.errors) { ui.draft = { ...ui.draft, ...form, errors: res.errors, touched: true }; render({ focusInvalid: !remote }); return; }
  if (!res.ok) { render(); return; }
  ui.draft = {};
  if (!remote) wb.action({ kind: 'decide', verb, id, form });
  go('/handovers/' + id, { remote });
}

function act(name, { remote = false } = {}) {
  const mirror = () => { if (!remote) wb.action({ kind: 'act', name }); };
  if (name === 'undo') { store.undo(); mirror(); }
  if (name === 'dismiss') { store.dismiss(); mirror(); }
  if (name === 'dismiss-intro') { ui.introDismissed = true; render(); mirror(); }
  if (name === 'retry') { mirror(); store.load(); }
}

root.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#/"]');
  if (link) { e.preventDefault(); go(link.getAttribute('href').slice(1)); return; }
  const btn = e.target.closest('[data-act]');
  if (btn && !btn.disabled) act(btn.dataset.act);
});

root.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const values = readForm(form);
  ui.draft = { ...ui.draft, ...values, touched: true };
  decide(form.dataset.form, form.dataset.id, values);
});

root.addEventListener('input', (e) => {
  const form = e.target.closest('form[data-form]');
  if (form) ui.draft = { ...ui.draft, ...readForm(form), touched: true };
});

/* A section the person opened stays open across a re-render. */
root.addEventListener('toggle', (e) => { if (e.target.dataset?.keep) ui.open[e.target.dataset.keep] = e.target.open; }, true);

store.subscribe(() => render());

const wb = connectWorkbench({
  onConfigure: configure,
  onNavigate: (route) => { if (route !== ui.route) go(route, { remote: true }); },
  onAction: (a) => { if (a.kind === 'decide') decide(a.verb, a.id, a.form, { remote: true }); else act(a.name, { remote: true }); },
  onReset: () => { ui.draft = {}; ui.introDismissed = false; ui.open = {}; ui.route = home; store.load(); },
});
store.onEvent((ev) => wb.event(ev.name, ev));

let started = false;
function configure(config = {}) {
  if (config.alternative && VIEWS[config.alternative]) ui.alt = config.alternative;
  if (config.props) ui.props = config.props;
  if (config.home) home = config.home;
  const params = { ...DEFAULTS, ...(config.params || {}) };
  /* A different reader, shift, or note is a different world, so it
     reloads. A change of network or form behavior is the same world getting
     better or worse, so whatever was typed stays: that is the point of
     testing it. */
  const was = store.state.config;
  const changed = !started || params.reader !== was.reader || params.shift !== was.shift || params.note !== was.note || store.state.load !== 'ready';
  if (!changed) { store.state.config = params; store.state.error = null; }
  if (config.route != null && config.route !== ui.route) {
    const prev = parse(ui.route), next = parse(config.route);
    if (prev.verb && (prev.verb !== next.verb || prev.id !== next.id)) ui.draft = {};
    ui.route = config.route;
  }
  started = true;
  owed = !!parse(ui.route).verb;
  if (changed) { ui.introDismissed = false; ui.draft = {}; ui.open = {}; store.configure(params); } else render();
}

wb.ready({ components: manifest(), tokens: collectTokens('--pd-') });
if (wb.embedded) setTimeout(() => { if (!started) configure({}); }, 600);
else { const c = configFromLocation(); applyPresentation(c); configure(c); }
