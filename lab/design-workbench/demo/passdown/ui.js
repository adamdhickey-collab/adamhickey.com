/* ui.js -- Passdown's shared components. Every design alternative composes
   these, so an entry, the note, or the acceptance form is the same
   component in all three and only the arrangement differs. Each returns an
   HTML string; app.js renders and wires them by data-act.

   THE SAME WORDS IN EVERY DESIGN. An entry says what it says, and when it
   is a change for this reader it says when it changed and what it was,
   wherever a design puts it. That is what keeps a comparison about
   placement: no design knows something the others do not.

   No meaning in color alone: a status and a change are an icon and words
   before they are a color. */

import { FIELDS, SECTIONS, RAISE_REASONS, SUPERVISOR, day, when, daysSince } from './data.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const PATHS = {
  check: '<path d="M4 12.5 9.5 18 20 6.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  alert: '<path d="M12 3.5 21.5 20h-19L12 3.5Z"/><path d="M12 10v4.5"/><path d="M12 17.2v.3"/>',
  ask: '<path d="M4.5 5.5h15V16h-8L7 19.5V16H4.5Z"/><path d="M9.8 9.2a2.2 2.2 0 1 1 3.2 2c-.7.4-1 .8-1 1.5"/><path d="M12 14.7v.2"/>',
  up: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  right: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  undo: '<path d="M8 8 4 12l4 4"/><path d="M4 12h11a5 5 0 0 1 0 10h-2"/>',
  retry: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.6v.3"/>',
  delta: '<path d="M12 4.5 20 19H4L12 4.5Z"/>',
};
export const icon = (name) => `<svg class="pd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${PATHS[name] || ''}</svg>`;

const STATUS = {
  waiting: ['clock', 'Waiting for you'],
  accepted: ['check', 'Accepted'],
  asked: ['ask', 'Question sent'],
  raised: ['up', 'With the shift supervisor'],
};
export const status = (s) => `<span class="pd-status" data-status="${s}">${icon(STATUS[s][0])}<span>${STATUS[s][1]}</span></span>`;

/* props: variant primary | secondary | quiet; busy; disabled; act and data
   are the wiring. A busy button keeps its width and says so. */
export function button({ label, variant = 'secondary', act, data = {}, busy = false, disabled = false, type = 'button', icon: ic, fk }) {
  const attrs = Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<button type="${type}" class="pd-btn pd-btn--${variant}"${act ? ` data-act="${act}"` : ''}${attrs}${fk ? ` data-fk="${esc(fk)}"` : ''}${disabled || busy ? ' disabled' : ''}${busy ? ' aria-busy="true"' : ''}>${ic ? icon(ic) : ''}<span>${busy ? 'Saving…' : esc(label)}</span></button>`;
}

/* The confirmation after an action. role=status, so it is announced
   without taking focus. */
export function notice(state) {
  const n = state.notice;
  return `<div class="pd-live" role="status" aria-live="polite">${n ? `<div class="pd-notice">${icon('check')}<p>${esc(n.text)}</p>${n.undo && state.last ? button({ label: 'Undo', variant: 'quiet', act: 'undo', icon: 'undo', fk: 'undo' }) : ''}${button({ label: 'Dismiss', variant: 'quiet', act: 'dismiss', fk: 'dismiss' })}</div>` : ''}</div>`;
}

export const submitError = (state, id) => (state.error && state.error.id === id
  ? `<div class="pd-alert" role="alert">${icon('alert')}<div><p class="pd-alert-title">Nothing was saved</p><p>${esc(state.error.message)}</p></div></div>` : '');

export const loadFailed = () => `<div class="pd-state" role="alert">${icon('alert')}<h2>The handover could not load</h2><p>Passdown could not reach the server. Nothing has changed, and nothing you did earlier was lost.</p>${button({ label: 'Try again', variant: 'primary', act: 'retry', icon: 'retry', fk: 'retry' })}</div>`;

export const loading = (rows = 5) => `<div class="pd-skeleton" role="status" aria-label="Loading the handover"><span class="pd-visually-hidden">Loading the handover</span>${'<div class="pd-skeleton-row"><i></i><i></i></div>'.repeat(rows)}</div>`;

export const emptyHome = () => `<div class="pd-state">${icon('check')}<h2>Nothing is waiting for you</h2><p>You accepted the night shift’s handover at 05:58. The next handover is yours to write, by 13:45.</p></div>`;

export const restricted = (reason) => `<div class="pd-lock">${icon('lock')}<p><strong>Read only.</strong> ${esc(reason)}</p></div>`;

export const firstTime = (text) => `<aside class="pd-intro" aria-label="Getting started">${icon('info')}<div><p class="pd-intro-title">New to this unit?</p><p>${text}</p></div>${button({ label: 'Got it', variant: 'quiet', act: 'dismiss-intro', fk: 'intro' })}</aside>`;

/* ---------- The record ---------- */

/* What an entry says, in every design: its text, and for a change, when
   it changed and what was true before. */
function entryBody(ctx, e) {
  const change = ctx.store.isChange(e)
    ? `<p class="pd-was">${icon('delta')}<span>${e.was ? `Changed ${when(e.since)}. Was: ${esc(e.was)}.` : `New, ${when(e.since)}.`}</span></p>` : '';
  return `<p>${esc(e.text)}</p>${change}`;
}
/* Each entry carries its id, so the Workbench can be told which one a
   comparison is about (the project file's `find`). */
const mark = (e) => ` data-entry="${esc(e.id)}"`;

export const entry = (ctx, e) => `<li class="pd-entry"${mark(e)}>${entryBody(ctx, e)}</li>`;

const LABEL = Object.fromEntries(FIELDS.map((f) => [f.id, f.label]));
/* The same entry, lifted out of its field, so it says which field it is from. */
export const change = (ctx, e) => `<li class="pd-change"${mark(e)}><p class="pd-change-field">${esc(LABEL[e.field])}</p>${entryBody(ctx, e)}</li>`;

/* The outgoing operator's own words. `plain` sets them like any other
   entry, for a design that files them in a field. */
export function note(h, { plain = false } = {}) {
  return `<blockquote class="pd-note${plain ? ' pd-note--plain' : ''}" data-note>${h.note.map((p) => `<p${p.heard ? ' data-heard' : ''}>${esc(p.text)}</p>`).join('')}<footer>${esc(h.from)}, ${esc(h.shift.toLowerCase())} shift. Written ${when(h.sentAt)}.</footer></blockquote>`;
}

/* One field of the form: its number, its name, and what was written in it.
   `rows` narrows it to some of its entries; a field with none says so in
   its own words. */
export function field(ctx, h, f, { rows } = {}) {
  const n = FIELDS.indexOf(f) + 1;
  const list = rows || ctx.store.changed(h).concat(ctx.store.settled(h)).filter((e) => e.field === f.id);
  const body = f.id === 'other' ? note(h, { plain: true })
    : list.length ? `<ul class="pd-entries">${list.map((e) => entry(ctx, e)).join('')}</ul>` : `<p class="pd-none">${esc(f.none)}</p>`;
  return `<div class="pd-field" data-field="${f.id}"><h3 class="pd-field-label"><span class="pd-field-n">${n}</span><span>${esc(f.label)}</span></h3><div class="pd-field-body">${body}</div></div>`;
}

/* The form's sections, each with the fields `pick` keeps. `rowsFor` lets a
   design show only some of a field's entries. */
export function sections(ctx, h, { pick = () => true, rowsFor } = {}) {
  return SECTIONS.map(([id, name]) => {
    const fields = FIELDS.filter((f) => f.section === id && pick(f));
    return fields.length ? `<section class="pd-section" aria-labelledby="sec-${id}"><h2 id="sec-${id}">${name}</h2><div class="pd-fields">${fields.map((f) => field(ctx, h, f, { rows: rowsFor ? rowsFor(f) : undefined })).join('')}</div></section>` : '';
  }).join('');
}

/* Who it is from, where it stands, and what "changed" is measured from. */
export function head(ctx, h) {
  const seen = ctx.store.lastSeen();
  const away = daysSince(seen);
  return `<p class="pd-crumb"><a class="pd-link" href="#/" data-fk="crumb">Handovers</a> <span aria-hidden="true">/</span> ${h.id}</p>
    <div class="pd-head"><h1 tabindex="-1" data-main>${esc(h.shift)} shift handover</h1><p class="pd-sub">${esc(h.unit)} &middot; From ${esc(h.from)}, sent ${when(h.sentAt)} ${status(h.status)}</p></div>
    <p class="pd-since">Changes are marked since your last shift on this unit, ${day(seen)}${away > 2 ? `, ${away} days ago` : ''}.</p>`;
}

export const outcome = (h) => (h.status === 'waiting' ? '' : `<div class="pd-outcome" data-status="${h.status}">${status(h.status)}<p>${h.decidedBy ? esc(h.decidedBy) + ', ' + when(h.decidedAt) : ''}${h.status === 'asked' ? `. ${esc(h.from)} answers before leaving.` : h.status === 'raised' ? `. ${esc(SUPERVISOR)} has it now.` : '.'}${h.said ? ` “${esc(h.said)}”` : ''}</p></div>`);

/* ---------- Acting on a handover ---------- */

export const VERB = { accept: 'accept', ask: 'ask', raise: 'raise' };

const fieldError = (errors, name) => (errors[name] ? `<p class="pd-error" id="err-${name}">${icon('alert')}<span>${esc(errors[name])}</span></p>` : '');
const described = (errors, name) => (errors[name] ? ` aria-invalid="true" aria-describedby="err-${name}"` : '');

/* The three ways out, as links to the form's own address, so an action in
   progress can be deep-linked. Explained instead of offered when the role
   or the status does not allow it. */
export function decisionBar(ctx, h) {
  const allowed = ctx.store.can(h.id);
  if (!allowed.decide) return h.status === 'waiting' ? restricted(allowed.reason) : '';
  const base = '#/handovers/' + h.id;
  return `<div class="pd-decide" role="group" aria-label="Act on ${esc(h.id)}"><a class="pd-btn pd-btn--primary" href="${base}/accept" data-fk="d-accept">${icon('check')}<span>Accept the handover</span></a><a class="pd-btn pd-btn--secondary" href="${base}/ask" data-fk="d-ask">${icon('ask')}<span>Ask a question</span></a><a class="pd-btn pd-btn--secondary" href="${base}/raise" data-fk="d-raise">${icon('up')}<span>Raise with the supervisor</span></a></div>`;
}

/* One form for the three. The rules live in store.js; this only shows the
   fields a verb needs, what failed, and a way out. `draft` is app.js's
   memory of what was typed, so a failed save loses nothing. */
export function decisionForm(ctx, verb, h, { cancelHref }) {
  const { state, draft } = ctx;
  const allowed = ctx.store.can(h.id);
  const errors = draft.errors || {};
  const busy = state.busy === h.id;
  const title = { accept: 'Accept this handover', ask: `Ask ${h.from} a question`, raise: 'Raise this with the shift supervisor' }[verb];
  const submit = { accept: 'Accept and take the unit', ask: 'Send question', raise: 'Raise it' }[verb];
  let fields = '';
  if (verb === 'accept') {
    const open = allowed.bypasses || [];
    fields += `<p class="pd-form-lede">${esc(h.unit)}, from ${esc(h.from)}. Accepting says you have read it and the unit is yours.</p>`;
    if (open.length) {
      fields += `<div class="pd-field-set"><label class="pd-checkbox"><input type="checkbox" name="ack" data-fk="f-ack"${draft.ack ? ' checked' : ''}${described(errors, 'ack')}><span>${open.length === 1 ? `I have read the bypass still in place: ${esc(open[0].bypass)}.` : `I have read the ${open.length} bypasses still in place: ${open.map((e) => esc(e.bypass)).join(', ')}.`}</span></label>${fieldError(errors, 'ack')}</div>`;
    }
  }
  if (verb === 'raise') {
    fields += `<fieldset class="pd-field-set"${errors.reason ? ' aria-describedby="err-reason"' : ''}><legend>What are you raising?</legend>${RAISE_REASONS.map(([value, label], i) => `<label class="pd-radio"><input type="radio" name="reason" value="${value}" data-fk="f-reason-${i}"${draft.reason === value ? ' checked' : ''}><span>${label}</span></label>`).join('')}${fieldError(errors, 'reason')}</fieldset>`;
  }
  if (verb !== 'accept') {
    const label = verb === 'raise' ? 'Note for the supervisor <span class="pd-quiet">(optional unless “Something else”)</span>' : 'Your question';
    fields += `<div class="pd-field-set"><label for="f-note">${label}</label><textarea id="f-note" name="note" rows="3" data-fk="f-note"${described(errors, 'note')}>${esc(draft.note || '')}</textarea>${verb === 'ask' ? `<p class="pd-hint">${esc(h.from)} gets this before leaving. The handover stays open until it is answered.</p>` : ''}${fieldError(errors, 'note')}</div>`;
  }
  const count = Object.keys(errors).length;
  const summary = count ? `<p class="pd-visually-hidden" role="alert">${count} ${count === 1 ? 'field needs' : 'fields need'} attention.</p>` : '';
  return `<form class="pd-form" data-form="${verb}" data-id="${h.id}" novalidate aria-labelledby="form-title">
    <h2 id="form-title" class="pd-form-title" tabindex="-1" data-form-title>${esc(title)}</h2>
    ${submitError(state, h.id)}${summary}${fields}
    <div class="pd-form-actions">${button({ label: submit, variant: 'primary', type: 'submit', busy, fk: 'f-submit' })}<a class="pd-btn pd-btn--quiet" href="${cancelHref}" data-fk="f-cancel"><span>Cancel</span></a></div>
  </form>`;
}

/* The decision, wherever a design puts it: the form when one is open, the
   three ways out otherwise. */
export function decision(ctx, h) {
  const verb = VERB[ctx.route.verb];
  return `<div class="pd-decision">${verb && ctx.store.can(h.id).decide ? decisionForm(ctx, verb, h, { cancelHref: '#/handovers/' + h.id }) : decisionBar(ctx, h)}</div>`;
}

/* ---------- Home, shared by the three alternatives ---------- */

/* The handover waiting for this reader. Each design says in one line what
   it will lead with (`teaser`). */
export function waitingCard(ctx, h, teaser) {
  return `<article class="pd-card" aria-labelledby="w-${h.id}"><div class="pd-card-head"><h2 id="w-${h.id}">${esc(h.unit)}, ${esc(h.shift.toLowerCase())} shift</h2>${status(h.status)}</div><p class="pd-quiet">From ${esc(h.from)}, sent ${when(h.sentAt)}.</p><p>${teaser}</p><p><a class="pd-btn pd-btn--primary" href="#/handovers/${h.id}" data-fk="open-${h.id}"><span>Read the handover</span>${icon('right')}</a></p></article>`;
}

export function log(rows) {
  return `<div class="pd-table-wrap"><table class="pd-table"><caption class="pd-visually-hidden">Earlier handovers</caption><thead><tr><th scope="col">Handover</th><th scope="col">Shift</th><th scope="col">From</th><th scope="col">Status</th></tr></thead><tbody>${rows.map((h) => `<tr><th scope="row"><a class="pd-link" href="#/handovers/${h.id}" data-fk="row-${h.id}">${h.id}</a></th><td data-label="Shift">${esc(h.shift)}, ${day(h.sentAt)}</td><td data-label="From">${esc(h.from)}</td><td data-label="Status">${status(h.status)}</td></tr>`).join('')}</tbody></table></div>`;
}

/* Home is the same in every design but for its name and that one line. */
export function home(ctx, { title, intro, teaser }) {
  const { state, store } = ctx;
  const waiting = store.waiting();
  const rest = state.handovers.filter((h) => h.status !== 'waiting');
  return `<div class="pd-head"><h1 tabindex="-1" data-main>${title}</h1></div>
    ${state.config.reader === 'new' && !ctx.ui.introDismissed ? firstTime(intro) : ''}
    ${waiting.length ? waiting.map((h) => waitingCard(ctx, h, teaser(h))).join('') : emptyHome()}
    <section class="pd-section" aria-labelledby="earlier"><h2 id="earlier">Earlier handovers</h2>${log(rest)}</section>`;
}

export const missing = (id) => `<div class="pd-head"><h1 tabindex="-1" data-main>Handover not found</h1></div><p>There is no handover ${esc(id)} in the log. <a class="pd-link" href="#/">Back to handovers</a></p>`;

/* The mark is two shifts overlapping, with the overlap filled in. It was an
   arrow under a bar, which read as a download button (Adam, 2026-12-15): a
   mark here never borrows the shape of a control. */
export const header = (ctx) => `<header class="pd-top"><a class="pd-brand" href="#/" data-fk="brand"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="8.7" cy="12" r="6.2"/><circle cx="15.3" cy="12" r="6.2"/></g><path d="M12 6.75a6.2 6.2 0 0 1 0 10.5a6.2 6.2 0 0 1 0-10.5z" fill="currentColor"/></svg><span>Passdown</span></a><nav class="pd-nav" aria-label="Passdown"><a href="#/"${ctx.route.name === 'home' ? ' aria-current="page"' : ''} data-fk="nav-home">Handovers</a></nav><p class="pd-user"><span>${esc(ctx.user.name)}</span><span class="pd-quiet">${esc(ctx.user.title)}</span></p></header>`;

export { day, when, FIELDS };
