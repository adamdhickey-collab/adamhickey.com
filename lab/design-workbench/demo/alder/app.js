/* app.js -- Alder's entry point: the router, the rendering loop, and the
   wiring between the store, the three alternatives, and the Workbench.

   Alder is the demonstration product, not part of the Workbench. It talks
   to the Workbench only through src/client.js, the same file any other
   application would import.

   ROUTES are addresses, including a decision in progress, so every state a
   journey or a deep link names can be reached directly:
     /                       the alternative's home
     /payments?filter=&page= the list
     /payments/PAY-2041      one payment
     /payments/PAY-2041/approve | request-changes | reject
     /~component/button      one component, for the Components view

   RENDERING replaces the app's markup and then puts focus back where it
   was, by data-fk. Typing never re-renders: fields write to a draft, and
   the draft survives a failed save. */

import { connectWorkbench, applyPresentation, configFromLocation, collectTokens } from '../../src/client.js';
import { createStore } from './store.js';
import { VERB } from './ui.js';
import { manifest, renderComponent } from './gallery.js';
import * as classic from './views/classic.js';
import * as focus from './views/focus.js';
import * as signal from './views/signal.js';

const VIEWS = { classic, focus, signal };
const DEFAULTS = { user: 'returning', data: 'default', network: 'ok', validation: 'off' };

const root = document.getElementById('alder') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'alder' }));
const store = createStore();
const ui = { alt: 'classic', route: '/', draft: {}, introDismissed: false, confirmBatch: false, props: {} };
let home = '/';

function parse(route) {
  const [path, qs = ''] = route.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs));
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === '~component') return { name: 'component', id: parts[1], query };
  if (parts[0] === 'payments' && parts[1]) return { name: 'detail', id: parts[1], verb: VERB[parts[2]] ? parts[2] : null, query };
  if (parts[0] === 'payments') return { name: 'list', query };
  return { name: 'home', query };
}

function title(r) {
  if (r.name === 'component') return 'Component';
  if (r.name === 'detail') return r.id + (r.verb ? ', ' + r.verb.replace('-', ' ') : '');
  return r.name === 'list' ? 'Payments' : 'Home';
}

/* In the "validation errors" scenario a form opens already showing what an
   empty submit would say, so the error design can be looked at directly. */
function prime() {
  const r = parse(ui.route);
  if (r.name === 'detail' && r.verb && store.state.config.validation === 'eager' && !ui.draft.touched && store.state.load === 'ready') {
    ui.draft.errors = store.validate(VERB[r.verb], r.id, ui.draft);
  }
}

function render({ focusMain = false, focusInvalid = false } = {}) {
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
  document.title = title(r) + ' · Alder';

  const dlg = root.querySelector('dialog[data-modal]');
  if (dlg) {
    /* showModal() always takes focus. In a comparison, this document may be
       the design repeating what the person did in the other one, and a
       modal here moved their next key press into this design's checkbox.
       A document without focus shows the dialog in place, looking the same,
       and makes it modal once the person works in it. */
    if (document.hasFocus() || window.parent === window) dlg.showModal();
    else {
      dlg.dataset.mirror = ''; dlg.setAttribute('open', '');
      window.addEventListener('focus', () => {
        if (!dlg.isConnected || !('mirror' in dlg.dataset)) return;
        delete dlg.dataset.mirror; dlg.close(); dlg.showModal();
      }, { once: true });
    }
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); go(dlg.dataset.back.slice(1)); });
  }
  let target = null;
  if (focusInvalid) target = root.querySelector('[aria-invalid="true"], fieldset[aria-describedby] input');
  else if (focusMain) target = dlg ? dlg.querySelector('input, textarea, button') : root.querySelector('[data-main]');
  else if (fk) target = root.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
  if (target) {
    target.focus({ preventScroll: !focusMain && !focusInvalid });
    if (sel && target.setSelectionRange) { try { target.setSelectionRange(sel[0], sel[1]); } catch { /* not a text field */ } }
  }
  if (focusMain && !dlg) window.scrollTo(0, 0);
}

function go(route, { remote = false } = {}) {
  const prev = parse(ui.route), next = parse(route);
  if (prev.verb && (prev.verb !== next.verb || prev.id !== next.id)) { ui.draft = {}; store.state.error = null; }
  ui.route = route;
  ui.confirmBatch = false;
  render({ focusMain: !remote });
  if (!wb.embedded) history.replaceState(null, '', '#' + route);
  if (!remote) wb.route(route, title(next));
}

function readForm(form) {
  const data = new FormData(form);
  return { note: (data.get('note') || '').toString(), reason: (data.get('reason') || '').toString(), verified: data.get('verified') === 'on' };
}

async function decide(verb, id, form = {}, { remote = false } = {}) {
  const res = await store.decide(verb, id, form);
  if (res.errors) { ui.draft = { ...ui.draft, ...form, errors: res.errors, touched: true }; render({ focusInvalid: !remote }); return; }
  if (!res.ok) { render(); return; }
  ui.draft = {};
  if (!remote) wb.action({ kind: 'decide', verb, id, form });
  if (ui.alt === 'focus') {
    const next = store.nextPending(id);
    go(next ? '/payments/' + next.id : '/', { remote });
  } else go('/payments/' + id, { remote });
}

async function act(name, el, { remote = false } = {}) {
  const mirror = () => { if (!remote) wb.action({ kind: 'act', name, id: el?.dataset?.id }); };
  if (name === 'undo') { store.undo(); mirror(); }
  if (name === 'dismiss') { store.dismiss(); mirror(); }
  if (name === 'dismiss-intro') { ui.introDismissed = true; render(); mirror(); }
  if (name === 'retry') { mirror(); store.load(); }
  if (name === 'batch-ask') { ui.confirmBatch = true; render(); root.querySelector('[data-fk="batch-go"]')?.focus(); mirror(); }
  if (name === 'batch-cancel') { ui.confirmBatch = false; render(); root.querySelector('[data-fk="batch-ask"]')?.focus(); mirror(); }
  if (name === 'batch-approve') { mirror(); const res = await store.approveMany(store.batchable().map((p) => p.id)); if (res.ok) { ui.confirmBatch = false; render(); } }
  if (name === 'quick-approve') decide('approve', el.dataset.id, {}, { remote });
}

root.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#/"]');
  if (link) { e.preventDefault(); go(link.getAttribute('href').slice(1)); return; }
  const btn = e.target.closest('[data-act]');
  if (btn && !btn.disabled) act(btn.dataset.act, btn);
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

store.subscribe(() => render());

const wb = connectWorkbench({
  onConfigure: configure,
  onNavigate: (route) => { if (route !== ui.route) go(route, { remote: true }); },
  onAction: (a) => { if (a.kind === 'decide') decide(a.verb, a.id, a.form, { remote: true }); else act(a.name, { dataset: { id: a.id } }, { remote: true }); },
  onReset: () => { ui.draft = {}; ui.introDismissed = false; ui.confirmBatch = false; ui.route = home; store.load(); },
});
store.onEvent((ev) => wb.event(ev.name, ev));

let started = false;
function configure(config = {}) {
  if (config.alternative && VIEWS[config.alternative]) ui.alt = config.alternative;
  if (config.props) ui.props = config.props;
  if (config.home) home = config.home;
  const params = { ...DEFAULTS, ...(config.params || {}) };
  /* A change of person or data is a different world, so it reloads. A
     change of network or form behavior is the same world getting better or
     worse, so whatever was typed stays: that is the point of testing it. */
  const was = store.state.config;
  const changed = !started || params.user !== was.user || params.data !== was.data || store.state.load !== 'ready';
  if (!changed) { store.state.config = params; store.state.error = null; }
  if (config.route != null && config.route !== ui.route) {
    const prev = parse(ui.route), next = parse(config.route);
    if (prev.verb && (prev.verb !== next.verb || prev.id !== next.id)) ui.draft = {};
    ui.route = config.route;
    ui.confirmBatch = false;
  }
  started = true;
  if (changed) { ui.introDismissed = false; ui.draft = {}; store.configure(params); } else render();
}

wb.ready({ components: manifest(), tokens: collectTokens('--al-') });
if (wb.embedded) setTimeout(() => { if (!started) configure({}); }, 600);
else { const c = configFromLocation(); applyPresentation(c); configure(c); }
