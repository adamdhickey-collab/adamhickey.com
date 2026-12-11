/* ui.js -- Alder's shared components. Every design alternative composes
   these, so a button, a status, or a decision form is the same component in
   all three and only the arrangement differs. Each returns an HTML string;
   app.js renders and wires them by data-act.

   No meaning in color alone: a status and a flag are an icon and words
   before they are a color. */

import { FLAGS, REJECT_REASONS, CONTROLLER, money, day, dueIn } from './data.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PATHS = {
  check: '<path d="M4 12.5 9.5 18 20 6.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  alert: '<path d="M12 3.5 21.5 20h-19L12 3.5Z"/><path d="M12 10v4.5"/><path d="M12 17.2v.3"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  reply: '<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 6 6v1"/>',
  up: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  right: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  left: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  undo: '<path d="M8 8 4 12l4 4"/><path d="M4 12h11a5 5 0 0 1 0 10h-2"/>',
  retry: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.6v.3"/>',
};
export const icon = (name) => `<svg class="al-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[name] || ''}</svg>`;

const STATUS = {
  pending: ['clock', 'Awaiting approval'],
  approved: ['check', 'Approved'],
  escalated: ['up', 'With the controller'],
  changes_requested: ['reply', 'Changes requested'],
  rejected: ['x', 'Rejected'],
};
export const status = (s) => `<span class="al-status" data-status="${s}">${icon(STATUS[s][0])}<span>${STATUS[s][1]}</span></span>`;
export const statusWord = (s) => STATUS[s][1];

export const flag = (f) => `<span class="al-flag">${icon('alert')}<span>${esc(FLAGS[f].short)}</span></span>`;
export const flags = (p) => p.flags.map(flag).join('');

/* props: variant primary | secondary | danger | quiet; busy; disabled; act
   and data are the wiring. A busy button keeps its width and says so. */
export function button({ label, variant = 'secondary', act, data = {}, busy = false, disabled = false, type = 'button', icon: ic, fk }) {
  const attrs = Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<button type="${type}" class="al-btn al-btn--${variant}"${act ? ` data-act="${act}"` : ''}${attrs}${fk ? ` data-fk="${esc(fk)}"` : ''}${disabled || busy ? ' disabled' : ''}${busy ? ' aria-busy="true"' : ''}>${ic ? icon(ic) : ''}<span>${busy ? 'Saving…' : esc(label)}</span></button>`;
}
export const link = (href, label, cls = 'al-link', fk) => `<a class="${cls}" href="${href}"${fk ? ` data-fk="${esc(fk)}"` : ''}>${label}</a>`;

/* The confirmation after a decision. role=status, so it is announced
   without taking focus. */
export function notice(state) {
  const n = state.notice;
  return `<div class="al-live" role="status" aria-live="polite">${n ? `<div class="al-notice">${icon('check')}<p>${esc(n.text)}</p>${n.undo && state.last ? button({ label: 'Undo', variant: 'quiet', act: 'undo', icon: 'undo', fk: 'undo' }) : ''}${button({ label: 'Dismiss', variant: 'quiet', act: 'dismiss', fk: 'dismiss' })}</div>` : ''}</div>`;
}

export const submitError = (state, id) => (state.error && state.error.id === id
  ? `<div class="al-alert" role="alert">${icon('alert')}<div><p class="al-alert-title">Nothing was saved</p><p>${esc(state.error.message)}</p></div></div>` : '');

export const loadFailed = () => `<div class="al-state" role="alert">${icon('alert')}<h2>Payments could not load</h2><p>Alder could not reach the server. Nothing has changed, and nothing you decided earlier was lost.</p>${button({ label: 'Try again', variant: 'primary', act: 'retry', icon: 'retry', fk: 'retry' })}</div>`;

export const loading = (rows = 5) => `<div class="al-skeleton" role="status" aria-label="Loading payments"><span class="al-visually-hidden">Loading payments</span>${'<div class="al-skeleton-row"><i></i><i></i><i></i></div>'.repeat(rows)}</div>`;

export const emptyQueue = () => `<div class="al-state">${icon('check')}<h2>Nothing is waiting for you</h2><p>Every payment sent to you has a decision. New ones show up here as they are submitted.</p><a class="al-btn al-btn--secondary" href="#/payments?filter=decided"><span>See what you decided</span></a></div>`;

export const restricted = (reason) => `<div class="al-lock">${icon('lock')}<p><strong>View only.</strong> ${esc(reason)}</p></div>`;

export const firstTime = (text) => `<aside class="al-intro" aria-label="Getting started">${icon('info')}<div><p class="al-intro-title">New to approvals?</p><p>${text}</p></div>${button({ label: 'Got it', variant: 'quiet', act: 'dismiss-intro', fk: 'intro' })}</aside>`;

export function facts(p, keys = ['invoice', 'due', 'po', 'submitted', 'memo']) {
  const due = dueIn(p.due);
  const rows = {
    invoice: ['Invoice', esc(p.invoice)],
    due: ['Due', `${day(p.due)} <span class="al-quiet">(${due.text.toLowerCase()})</span>`],
    po: ['Purchase order', `${esc(p.po)}, ${money(p.poAmount)}`],
    submitted: ['Submitted by', `${esc(p.submittedBy)} on ${day(p.submittedAt)}`],
    memo: ['Memo', esc(p.memo)],
    status: ['Status', status(p.status)],
    amount: ['Amount', money(p.amount)],
    vendor: ['Vendor', esc(p.vendor)],
    decided: p.decidedAt ? ['Decided', `${esc(p.decidedBy)} on ${day(p.decidedAt)}${p.note ? `<br><span class="al-quiet">“${esc(p.note)}”</span>` : ''}` ] : null,
  };
  return `<dl class="al-facts">${keys.map((k) => rows[k]).filter(Boolean).map(([dt, dd]) => `<div><dt>${dt}</dt><dd>${dd}</dd></div>`).join('')}</dl>`;
}

export const lines = (p) => `<table class="al-lines"><caption class="al-visually-hidden">Line items</caption><thead><tr><th scope="col">Item</th><th scope="col" class="al-num">Amount</th></tr></thead><tbody>${p.lines.map(([name, amt]) => `<tr><td>${esc(name)}</td><td class="al-num">${money(amt)}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Total</th><td class="al-num">${money(p.amount)}</td></tr></tfoot></table>`;

/* What is actually different, for one flag on one payment: the two bank
   accounts, the two invoices, the two totals. */
export function evidence(p, f) {
  if (f === 'bank_changed' && p.bank) return `<dl class="al-compare"><div><dt>Was</dt><dd>${esc(p.bank.from)}</dd></div><div><dt>Now</dt><dd>${esc(p.bank.to)}</dd></div></dl><p class="al-quiet">Changed ${day(p.bank.changedOn)} through the ${esc(p.bank.via)}.</p>`;
  if (f === 'duplicate' && p.duplicateOf) return `<dl class="al-compare"><div><dt>${esc(p.duplicateOf.id)}, paid ${day(p.duplicateOf.paidOn)}</dt><dd>${esc(p.duplicateOf.invoice)}, ${money(p.duplicateOf.amount)}</dd></div><div><dt>${esc(p.id)}, this payment</dt><dd>${esc(p.invoice)}, ${money(p.amount)}</dd></div></dl>`;
  if (f === 'amount_mismatch') return `<dl class="al-compare"><div><dt>Purchase order ${esc(p.po)}</dt><dd>${money(p.poAmount)}</dd></div><div><dt>Invoice ${esc(p.invoice)}</dt><dd>${money(p.amount)} <span class="al-quiet">(${money(p.amount - p.poAmount)} over)</span></dd></div></dl>`;
  if (f === 'over_limit') return `<p class="al-quiet">Your limit is $25,000.00. This payment is ${money(p.amount)}. After you approve, it goes to ${esc(CONTROLLER)}.</p>`;
  if (f === 'resubmitted' && p.reply) return `<blockquote class="al-reply"><p>${esc(p.reply)}</p><footer>${esc(p.submittedBy)}, ${day(p.submittedAt)}</footer></blockquote>`;
  return '';
}

export const exception = (p, f, { check = true } = {}) => `<li class="al-exception">${icon('alert')}<div><p class="al-exception-title">${esc(FLAGS[f].label)}</p><p>${esc(FLAGS[f].why)}</p>${evidence(p, f)}${check ? `<p class="al-check"><strong>Before you decide:</strong> ${esc(FLAGS[f].check)}</p>` : ''}</div></li>`;

const fieldError = (errors, name) => (errors[name] ? `<p class="al-error" id="err-${name}">${icon('alert')}<span>${esc(errors[name])}</span></p>` : '');
const described = (errors, name) => (errors[name] ? ` aria-invalid="true" aria-describedby="err-${name}"` : '');

/* One form for the three decisions. The rules live in store.js; this only
   shows the fields a verb needs, what failed, and a way out. `draft` is
   app.js's memory of what was typed, so a failed save loses nothing. */
export function decisionForm(ctx, verb, p, { cancelHref, heading = true } = {}) {
  const { state, draft } = ctx;
  const allowed = ctx.store.can(p.id);
  const errors = draft.errors || {};
  const busy = state.busy === p.id;
  const title = { approve: allowed.escalates ? 'Approve and send to the controller' : 'Approve this payment', request_changes: 'Request changes', reject: 'Reject this payment' }[verb];
  const submit = { approve: allowed.escalates ? 'Approve and send on' : 'Approve ' + money(p.amount), request_changes: 'Send request', reject: 'Reject payment' }[verb];
  let fields = '';
  if (verb === 'approve') {
    fields += `<p class="al-form-lede">${esc(p.vendor)}, ${money(p.amount)}, ${dueIn(p.due).text.toLowerCase()}.${allowed.escalates ? ` It is over your limit, so ${esc(CONTROLLER)} decides after you.` : ''}</p>`;
    if (p.flags.includes('bank_changed')) {
      fields += `<div class="al-field"><label class="al-checkbox"><input type="checkbox" name="verified" data-fk="f-verified"${draft.verified ? ' checked' : ''}${described(errors, 'verified')}><span>I confirmed the new bank account with the vendor by phone.</span></label>${fieldError(errors, 'verified')}</div>`;
    }
  }
  if (verb === 'reject') {
    fields += `<fieldset class="al-field"${errors.reason ? ' aria-describedby="err-reason"' : ''}><legend>Why are you rejecting it?</legend>${REJECT_REASONS.map(([value, label], i) => `<label class="al-radio"><input type="radio" name="reason" value="${value}" data-fk="f-reason-${i}"${draft.reason === value ? ' checked' : ''}><span>${label}</span></label>`).join('')}${fieldError(errors, 'reason')}</fieldset>`;
  }
  if (verb !== 'approve') {
    const label = verb === 'reject' ? 'Note for the submitter <span class="al-quiet">(optional unless “Something else”)</span>' : 'What needs to change?';
    fields += `<div class="al-field"><label for="f-note">${label}</label><textarea id="f-note" name="note" rows="3" data-fk="f-note"${described(errors, 'note')}>${esc(draft.note || '')}</textarea>${verb === 'request_changes' ? `<p class="al-hint">${esc(p.submittedBy)} gets this note and the payment goes back to them.</p>` : ''}${fieldError(errors, 'note')}</div>`;
  }
  const summary = Object.keys(errors).length ? `<p class="al-visually-hidden" role="alert">${Object.keys(errors).length} ${Object.keys(errors).length === 1 ? 'field needs' : 'fields need'} attention.</p>` : '';
  return `<form class="al-form" data-form="${verb}" data-id="${p.id}" novalidate aria-labelledby="form-title">
    ${heading ? `<h2 id="form-title" class="al-form-title">${title}</h2>` : `<h2 id="form-title" class="al-visually-hidden">${title}</h2>`}
    ${submitError(state, p.id)}${summary}${fields}
    <div class="al-form-actions">${button({ label: submit, variant: verb === 'reject' ? 'danger' : 'primary', type: 'submit', busy, fk: 'f-submit' })}<a class="al-btn al-btn--quiet" href="${cancelHref}" data-fk="f-cancel"><span>Cancel</span></a></div>
  </form>`;
}

/* The three decisions, as links to the form's own address, so a decision in
   progress can be deep-linked. Disabled with a reason when the role or the
   status does not allow it. */
export function decisionBar(ctx, p, { primaryFirst = true } = {}) {
  const allowed = ctx.store.can(p.id);
  if (!allowed.decide) return p.status === 'pending' ? restricted(allowed.reason) : '';
  const base = '#/payments/' + p.id;
  const approve = `<a class="al-btn al-btn--primary" href="${base}/approve" data-fk="d-approve">${icon('check')}<span>${allowed.escalates ? 'Approve and send on' : 'Approve'}</span></a>`;
  const rest = `<a class="al-btn al-btn--secondary" href="${base}/request-changes" data-fk="d-changes">${icon('reply')}<span>Request changes</span></a><a class="al-btn al-btn--secondary" href="${base}/reject" data-fk="d-reject">${icon('x')}<span>Reject</span></a>`;
  return `<div class="al-decide" role="group" aria-label="Decide on ${esc(p.id)}">${primaryFirst ? approve + rest : rest + approve}</div>`;
}

export const outcome = (p) => (p.status === 'pending' ? '' : `<div class="al-outcome" data-status="${p.status}">${status(p.status)}<p>${p.decidedBy ? esc(p.decidedBy) + ', ' + day(p.decidedAt) : ''}${p.status === 'escalated' ? `. ${esc(CONTROLLER)} decides next.` : ''}${p.note ? ` “${esc(p.note)}”` : ''}</p></div>`);

export const VERB = { approve: 'approve', 'request-changes': 'request_changes', reject: 'reject' };
export { money, day, dueIn, FLAGS };

/* ---------- Lists, shared by the three alternatives ---------- */

export const FILTERS = { pending: 'Awaiting approval', flagged: 'Flagged', due: 'Due within 3 days', decided: 'Decided', all: 'All' };

export function rowsFor(state, filter = 'pending') {
  const all = state.payments;
  if (filter === 'all') return all;
  if (filter === 'decided') return all.filter((p) => p.status !== 'pending');
  const open = all.filter((p) => p.status === 'pending');
  if (filter === 'flagged') return open.filter((p) => p.flags.length);
  if (filter === 'due') return open.filter((p) => dueIn(p.due).n <= 3);
  return open;
}

export const total = (rows) => rows.reduce((sum, p) => sum + p.amount, 0);

const PER_PAGE = 25;
export function paged(rows, page = 1) {
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const at = Math.min(Math.max(1, page), pages);
  return { at, pages, from: (at - 1) * PER_PAGE, slice: rows.slice((at - 1) * PER_PAGE, at * PER_PAGE) };
}

export function pager(rows, page, href) {
  const p = paged(rows, page);
  if (p.pages === 1) return `<p class="al-count">${rows.length} ${rows.length === 1 ? 'payment' : 'payments'}</p>`;
  const to = (n, label, fk) => (n < 1 || n > p.pages ? `<span class="al-btn al-btn--quiet" aria-disabled="true"><span>${label}</span></span>` : `<a class="al-btn al-btn--quiet" href="${href(n)}" data-fk="${fk}"><span>${label}</span></a>`);
  return `<nav class="al-pager" aria-label="Pages"><p class="al-count">${p.from + 1} to ${p.from + p.slice.length} of ${rows.length.toLocaleString('en-US')} payments</p>${to(p.at - 1, 'Previous', 'pg-prev')}${to(p.at + 1, 'Next', 'pg-next')}</nav>`;
}

export function table(rows, { caption, columns = ['payment', 'vendor', 'invoice', 'amount', 'due', 'flags', 'status'] } = {}) {
  const head = { payment: 'Payment', vendor: 'Vendor', invoice: 'Invoice', amount: 'Amount', due: 'Due', flags: 'Flags', status: 'Status' };
  const cell = (p, c) => ({
    payment: `<th scope="row"><a class="al-link" href="#/payments/${p.id}" data-fk="row-${p.id}">${p.id}</a></th>`,
    vendor: `<td data-label="Vendor"><span class="al-clip">${esc(p.vendor)}</span></td>`,
    invoice: `<td data-label="Invoice" class="al-wide-only"><span class="al-clip">${esc(p.invoice)}</span></td>`,
    amount: `<td data-label="Amount" class="al-num">${money(p.amount)}</td>`,
    due: `<td data-label="Due">${day(p.due)}</td>`,
    flags: `<td data-label="Flags">${p.flags.length ? flags(p) : '<span class="al-quiet">None</span>'}</td>`,
    status: `<td data-label="Status">${status(p.status)}</td>`,
  }[c]);
  return `<div class="al-table-wrap"><table class="al-table"><caption class="al-visually-hidden">${esc(caption)}</caption><thead><tr>${columns.map((c) => `<th scope="col"${c === 'amount' ? ' class="al-num"' : c === 'invoice' ? ' class="al-wide-only"' : ''}>${head[c]}</th>`).join('')}</tr></thead><tbody>${rows.map((p) => `<tr>${columns.map((c) => cell(p, c)).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export const emptyFilter = (filter) => `<div class="al-state"><h2>No payments match “${FILTERS[filter]}”</h2><p>Try another filter, or see every payment.</p><a class="al-btn al-btn--secondary" href="#/payments?filter=all"><span>Show all payments</span></a></div>`;

export const header = (ctx, links, extra = '') => `<header class="al-top"><a class="al-brand" href="#/" data-fk="brand"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3 21 20H3L12 3Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.5 15h7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>Alder</span></a><nav class="al-nav" aria-label="Alder">${links.map(([href, label, on]) => `<a href="${href}"${on ? ' aria-current="page"' : ''} data-fk="nav-${label}">${label}</a>`).join('')}</nav>${extra}<p class="al-user"><span>${esc(ctx.user.name)}</span><span class="al-quiet">${esc(ctx.user.title)}</span></p></header>`;

export const h1 = (text, sub = '') => `<div class="al-head"><h1 tabindex="-1" data-main>${text}</h1>${sub}</div>`;
