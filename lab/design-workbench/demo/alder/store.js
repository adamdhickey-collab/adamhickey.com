/* store.js -- Alder's state and business rules. The three design
   alternatives render from this one store, so a comparison between them is
   a comparison of design and never of data or rules.

   THE RULES, in one place:
   - Only an approver may decide, and only on a pending payment.
   - Approving above the approver's limit escalates to the controller.
   - A payment whose bank details changed cannot be approved until the
     approver confirms the change was verified by phone.
   - Requesting changes needs a note of at least 10 characters.
   - Rejecting needs a reason, and a note when the reason is "Something else".
   - The last decision can be undone until the next one.

   THE NETWORK IS SIMULATED. Nothing leaves the page: load() and decide()
   wait on a timer, and the scenario decides whether they succeed, stall, or
   fail. `hold` stalls forever so a loading state can be looked at. */

import { dataset, USERS } from './data.js';

const LATENCY = { ok: 280, slow: 2600 };

export function createStore(initial = {}) {
  const listeners = new Set();
  const events = new Set();
  let token = 0;

  const state = {
    config: { user: 'returning', data: 'default', network: 'ok', validation: 'off', ...initial },
    load: 'idle',          // idle | loading | ready | failed
    payments: [],
    busy: null,            // id of the payment being submitted
    error: null,           // { id, message } after a failed submit
    last: null,            // { ids, prev, verb } for undo
    notice: null,          // { text, undo } confirmation after a decision
    verified: {},          // id -> true once a bank change is confirmed
  };

  const notify = () => listeners.forEach((fn) => fn(state));
  const emit = (name, detail = {}) => events.forEach((fn) => fn({ name, ...detail }));

  const user = () => (state.config.user === 'restricted' ? USERS.viewer : USERS.approver);
  const byId = (id) => state.payments.find((p) => p.id === id);
  const pending = () => state.payments.filter((p) => p.status === 'pending');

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
    state.load = 'loading'; state.error = null; state.notice = null; state.last = null; state.busy = null; state.verified = {};
    notify();
    try {
      await wait();
      if (mine !== token) return;
      state.payments = dataset(state.config.data);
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

  /* What the current user may do with a payment, and why not. Views ask
     this instead of deciding for themselves. */
  function can(id) {
    const p = byId(id);
    const u = user();
    if (!p) return { decide: false, reason: 'This payment is not in the list.' };
    if (u.role !== 'approver') return { decide: false, reason: 'Your role can view payments but not decide on them. Ask an accounts payable manager.' };
    if (p.status !== 'pending') return { decide: false, reason: 'This payment has already been decided.' };
    return { decide: true, escalates: p.amount > u.limit, needsVerify: p.flags.includes('bank_changed') && !state.verified[id] };
  }

  /* Returns a map of field -> message. Empty means valid. */
  function validate(verb, id, form = {}) {
    const errors = {};
    const p = byId(id);
    if (verb === 'approve' && p && p.flags.includes('bank_changed') && !form.verified) {
      errors.verified = 'Confirm that you verified the new bank account before approving.';
    }
    if (verb === 'request_changes') {
      const note = (form.note || '').trim();
      if (!note) errors.note = 'Say what needs to change so the submitter can fix it.';
      else if (note.length < 10) errors.note = 'Add a little more detail, at least 10 characters.';
    }
    if (verb === 'reject') {
      if (!form.reason) errors.reason = 'Choose a reason for rejecting.';
      if (form.reason === 'other' && !(form.note || '').trim()) errors.note = 'Describe the reason.';
    }
    return errors;
  }

  const OUTCOME = { approve: 'approved', request_changes: 'changes_requested', reject: 'rejected' };
  const SAID = { approved: 'Approved', escalated: 'Sent to the controller', changes_requested: 'Changes requested on', rejected: 'Rejected' };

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
      state.error = { id, verb, message: 'Alder could not reach the server, so nothing was saved. Your entries are still here.' };
      emit('submit.failed', { id, verb });
      notify();
      return { ok: false, failed: true };
    }
    const p = byId(id);
    const prev = { status: p.status, note: p.note, decidedAt: p.decidedAt, decidedBy: p.decidedBy };
    let status = OUTCOME[verb];
    if (verb === 'approve' && allowed.escalates) status = 'escalated';
    if (form.verified) state.verified[id] = true;
    Object.assign(p, { status, note: form.note || undefined, reason: form.reason, decidedAt: '2026-12-08', decidedBy: user().name });
    state.busy = null;
    state.last = { ids: [id], prev: [prev] };
    state.notice = { text: SAID[status] + ' ' + id + '.', undo: true };
    emit('payment.' + status, { id, verb });
    notify();
    return { ok: true, status };
  }

  /* The clean ones: pending, unflagged, within the limit. */
  function batchable() {
    const u = user();
    if (u.role !== 'approver') return [];
    return pending().filter((p) => !p.flags.length && p.amount <= u.limit);
  }

  async function approveMany(ids) {
    const rows = ids.map(byId).filter((p) => p && can(p.id).decide && !p.flags.length);
    if (!rows.length) return { ok: false };
    state.busy = 'batch'; state.error = null; notify();
    try { await wait(true); } catch {
      state.busy = null;
      state.error = { id: 'batch', verb: 'approve', message: 'Alder could not reach the server, so none of these were approved.' };
      emit('submit.failed', { id: 'batch', verb: 'approve' });
      notify();
      return { ok: false, failed: true };
    }
    state.last = { ids: rows.map((p) => p.id), prev: rows.map((p) => ({ status: p.status })) };
    rows.forEach((p) => Object.assign(p, { status: 'approved', decidedAt: '2026-12-08', decidedBy: user().name }));
    state.busy = null;
    state.notice = { text: 'Approved ' + rows.length + ' payments.', undo: true };
    emit('batch.approved', { ids: state.last.ids });
    notify();
    return { ok: true };
  }

  function undo() {
    if (!state.last) return;
    state.last.ids.forEach((id, i) => {
      const p = byId(id);
      Object.assign(p, { note: undefined, reason: undefined, decidedAt: undefined, decidedBy: undefined }, state.last.prev[i]);
    });
    const ids = state.last.ids;
    state.last = null;
    state.notice = { text: 'Undone. ' + (ids.length === 1 ? ids[0] + ' is' : ids.length + ' payments are') + ' waiting again.' };
    emit('payment.undo', { ids });
    notify();
  }

  function dismiss() { state.notice = null; state.error = null; notify(); }

  /* The next pending payment after `id`, in list order; the task-focused
     alternative moves there after a decision. */
  function nextPending(id) {
    const rows = pending();
    const all = state.payments;
    const from = all.findIndex((p) => p.id === id);
    return all.slice(from + 1).find((p) => p.status === 'pending') || rows.find((p) => p.id !== id) || null;
  }

  return {
    state, user, byId, pending, can, validate, decide, batchable, approveMany, undo, dismiss, nextPending, load, configure,
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    onEvent: (fn) => { events.add(fn); return () => events.delete(fn); },
  };
}
