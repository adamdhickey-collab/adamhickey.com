/* store.js -- Passdown's state and rules. The three design alternatives
   render from this one store, so a comparison between them is a comparison
   of design and never of data or rules.

   THE RULES, in one place:
   - Only an operator may act on a handover, and only while it is waiting.
   - A handover with a bypass still in place cannot be accepted until the
     incoming operator confirms they have read it.
   - Asking the outgoing operator a question needs at least 10 characters.
   - Raising it with the shift supervisor needs a reason, and a note when
     the reason is "Something else".
   - The last action can be undone until the next one.

   WHAT COUNTS AS CHANGED is one rule, too: an entry is a change for the
   person reading when it became true after they were last on the unit. A
   view never works that out for itself; it asks changed() and settled().

   THE NETWORK IS SIMULATED. Nothing leaves the page: load() and decide()
   wait on a timer, and the scenario decides whether they succeed, stall, or
   fail. `hold` stalls forever so a loading state can be looked at. */

import { dataset, USERS, LAST_SEEN, FIELDS, SUPERVISOR } from './data.js';

const LATENCY = { ok: 280, slow: 2600 };
const ORDER = Object.fromEntries(FIELDS.map((f, i) => [f.id, i]));

export function createStore(initial = {}) {
  const listeners = new Set();
  const events = new Set();
  let token = 0;

  const state = {
    config: { reader: 'regular', shift: 'typical', note: 'full', network: 'ok', validation: 'off', ...initial },
    load: 'idle',          // idle | loading | ready | failed
    handovers: [],
    busy: null,            // id of the handover being submitted
    error: null,           // { id, message } after a failed submit
    last: null,            // { id, prev } for undo
    notice: null,          // { text, undo } confirmation after an action
  };

  const notify = () => listeners.forEach((fn) => fn(state));
  const emit = (name, detail = {}) => events.forEach((fn) => fn({ name, ...detail }));

  const user = () => (state.config.reader === 'restricted' ? USERS.viewer : USERS.operator);
  const lastSeen = () => LAST_SEEN[state.config.reader] || LAST_SEEN.regular;
  const byId = (id) => state.handovers.find((h) => h.id === id);
  const waiting = () => state.handovers.filter((h) => h.status === 'waiting');

  /* In the form's order, then newest first, so a list of changes reads
     top to bottom the way the fourteen fields do. */
  const inOrder = (rows) => [...rows].sort((a, b) => ORDER[a.field] - ORDER[b.field] || b.since.localeCompare(a.since));
  const isChange = (e) => e.since > lastSeen();
  const changed = (h) => inOrder(h.entries.filter(isChange));
  const settled = (h) => inOrder(h.entries.filter((e) => !isChange(e)));
  const bypasses = (h) => h.entries.filter((e) => e.bypass);

  /* `drop` loads fine and fails on save, the way a connection lost halfway
     through a form does. */
  function wait(saving = false) {
    const net = state.config.network;
    if (net === 'hold') return new Promise(() => {});
    return new Promise((resolve, reject) => {
      setTimeout(() => (net === 'fail' || (net === 'drop' && saving) ? reject(new Error('offline')) : resolve()), LATENCY[net] || LATENCY.ok);
    });
  }

  async function load() {
    const mine = ++token;
    state.load = 'loading'; state.error = null; state.notice = null; state.last = null; state.busy = null;
    notify();
    try {
      await wait();
      if (mine !== token) return;
      state.handovers = dataset(state.config);
      state.load = 'ready';
      emit('load.ready');
    } catch {
      if (mine !== token) return;
      state.load = 'failed';
      emit('load.failed');
    }
    notify();
  }

  function configure(config) {
    state.config = { ...state.config, ...config };
    return load();
  }

  /* What the current user may do with a handover, and why not. Views ask
     this instead of deciding for themselves. */
  function can(id) {
    const h = byId(id);
    const u = user();
    if (!h) return { decide: false, reason: 'This handover is not in the log.' };
    if (u.role !== 'operator') return { decide: false, reason: 'Your role can read handovers but not accept them. The incoming operator accepts.' };
    if (h.status !== 'waiting') return { decide: false, reason: 'This handover has already been acted on.' };
    return { decide: true, bypasses: bypasses(h) };
  }

  /* Returns a map of field -> message. Empty means valid. */
  function validate(verb, id, form = {}) {
    const errors = {};
    const h = byId(id);
    if (verb === 'accept' && h && bypasses(h).length && !form.ack) {
      errors.ack = bypasses(h).length === 1 ? 'Confirm that you have read the bypass still in place before accepting.' : 'Confirm that you have read the bypasses still in place before accepting.';
    }
    if (verb === 'ask') {
      const note = (form.note || '').trim();
      if (!note) errors.note = `Write the question so ${h ? h.from : 'the outgoing operator'} can answer it before leaving.`;
      else if (note.length < 10) errors.note = 'Add a little more detail, at least 10 characters.';
    }
    if (verb === 'raise') {
      if (!form.reason) errors.reason = 'Choose what you are raising.';
      if (form.reason === 'other' && !(form.note || '').trim()) errors.note = 'Describe what you are raising.';
    }
    return errors;
  }

  const OUTCOME = { accept: 'accepted', ask: 'asked', raise: 'raised' };

  async function decide(verb, id, form = {}) {
    const allowed = can(id);
    if (!allowed.decide) { emit('decision.blocked', { id, verb }); return { ok: false, blocked: allowed.reason }; }
    const errors = validate(verb, id, form);
    if (Object.keys(errors).length) { emit('validation.failed', { id, verb }); return { ok: false, errors }; }
    state.busy = id; state.error = null; notify();
    try {
      await wait(true);
    } catch {
      state.busy = null;
      state.error = { id, verb, message: 'Passdown could not reach the server, so nothing was saved. Your entries are still here.' };
      emit('submit.failed', { id, verb });
      notify();
      return { ok: false, failed: true };
    }
    const h = byId(id);
    const prev = { status: h.status, said: h.said, reason: h.reason, decidedAt: h.decidedAt, decidedBy: h.decidedBy };
    const status = OUTCOME[verb];
    Object.assign(h, { status, said: (form.note || '').trim() || undefined, reason: form.reason, decidedAt: '2026-12-09T06:00', decidedBy: user().name });
    state.busy = null;
    state.last = { id, prev };
    state.notice = { text: { accepted: `Accepted ${id}. You have the unit.`, asked: `Question sent to ${h.from}.`, raised: `Raised ${id} with ${SUPERVISOR}.` }[status], undo: true };
    emit('handover.' + status, { id, verb });
    notify();
    return { ok: true, status };
  }

  function undo() {
    if (!state.last) return;
    const { id, prev } = state.last;
    Object.assign(byId(id), prev);
    state.last = null;
    state.notice = { text: `Undone. ${id} is waiting for you again.` };
    emit('handover.undo', { id });
    notify();
  }

  function dismiss() { state.notice = null; state.error = null; notify(); }

  return {
    state, user, lastSeen, byId, waiting, changed, settled, bypasses, isChange, can, validate, decide, undo, dismiss, load, configure,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    onEvent: (fn) => { events.add(fn); return () => events.delete(fn); },
  };
}
