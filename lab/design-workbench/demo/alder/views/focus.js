/* focus.js -- Alternative B, "One payment at a time": the task-focused
   review.

   HYPOTHESIS. Approving is a queue, not a database. So the reviewer sees
   one payment at a time with only what a decision needs, the three
   decisions stay in the same place on every payment, a routine approval is
   one press with Undo as the safety net, and the next payment arrives by
   itself. The forms open in place instead of over the page.

   What to watch for when comparing: whether one-press approval is too easy
   on a payment that deserved a second look, and what a reviewer loses by
   not seeing the whole list. */

import { esc, icon, header, h1, notice, loading, loadFailed, emptyQueue, firstTime, rowsFor, total, facts, lines, exception, decisionForm, outcome, restricted, flags, money, day, dueIn, FLAGS, VERB } from '../ui.js';

const INTRO = 'Payments come to you one at a time. Read what is on the screen, decide, and the next one opens. <strong>Undo</strong> takes back your last decision.';

function progress(state) {
  const open = rowsFor(state).length;
  const done = state.payments.filter((p) => p.decidedAt === '2026-12-08').length;
  const all = open + done;
  return `<p class="al-progress"><span>${done} of ${all.toLocaleString('en-US')} reviewed</span><progress max="${all || 1}" value="${done}" aria-label="Reviewed today"></progress></p>`;
}

function queueList(state, currentId, limit = 40) {
  const open = rowsFor(state);
  const shown = open.slice(0, limit);
  return `<ol class="al-queue">${shown.map((p) => `<li><a href="#/payments/${p.id}"${p.id === currentId ? ' aria-current="true"' : ''} data-fk="q-${p.id}"><span class="al-queue-vendor al-clip">${esc(p.vendor)}</span><span class="al-num">${money(p.amount)}</span>${p.flags.length ? `<span class="al-queue-flag">${icon('alert')}<span class="al-visually-hidden">Flagged: ${p.flags.map((f) => esc(FLAGS[f].short)).join(', ')}</span></span>` : ''}</a></li>`).join('')}</ol>${open.length > limit ? `<p class="al-quiet al-queue-more">and ${(open.length - limit).toLocaleString('en-US')} more</p>` : ''}`;
}

function start(ctx) {
  const { state } = ctx;
  const open = rowsFor(state);
  if (!open.length) {
    const done = state.payments.filter((p) => p.decidedAt === '2026-12-08');
    return done.length ? `${h1('Queue complete')}<div class="al-state">${icon('check')}<h2>You reviewed ${done.length} ${done.length === 1 ? 'payment' : 'payments'}</h2><p>Nothing else is waiting. New payments show up here as they are submitted.</p></div>` : h1('Review queue') + emptyQueue();
  }
  return `${h1(open.length.toLocaleString('en-US') + (open.length === 1 ? ' payment' : ' payments') + ' to review', `<p class="al-sub">${money(total(open))} in total. ${rowsFor(state, 'flagged').length} flagged, ${rowsFor(state, 'due').length} due within 3 days.</p>`)}
    ${state.config.user === 'first-time' && !ctx.ui.introDismissed ? firstTime(INTRO) : ''}
    <p><a class="al-btn al-btn--primary al-btn--large" href="#/payments/${open[0].id}" data-fk="start"><span>Start reviewing</span>${icon('right')}</a></p>
    <section class="al-section" aria-labelledby="inq"><h2 id="inq">In this queue</h2>${queueList(state, null, 12)}</section>`;
}

function review(ctx) {
  const { state, route, store } = ctx;
  const p = store.byId(route.id);
  if (!p) return `${h1('Payment not found')}<p><a class="al-link" href="#/">Back to the queue</a></p>`;
  const open = rowsFor(state);
  const at = open.findIndex((x) => x.id === p.id);
  const verb = VERB[route.verb];
  const allowed = store.can(p.id);
  const back = '#/payments/' + p.id;
  const next = store.nextPending(p.id);
  let decide;
  if (p.status !== 'pending') decide = outcome(p) + (next ? `<p><a class="al-btn al-btn--primary" href="#/payments/${next.id}" data-fk="next"><span>Next payment</span>${icon('right')}</a></p>` : `<p><a class="al-btn al-btn--secondary" href="#/" data-fk="next"><span>Back to the queue</span></a></p>`);
  else if (!allowed.decide) decide = restricted(allowed.reason) + (next ? `<p><a class="al-btn al-btn--secondary" href="#/payments/${next.id}" data-fk="next"><span>Next payment</span>${icon('right')}</a></p>` : '');
  else if (verb) decide = decisionForm(ctx, verb, p, { cancelHref: back });
  else {
    const quick = !allowed.escalates && !allowed.needsVerify;
    const approve = quick
      ? `<button type="button" class="al-btn al-btn--primary al-btn--large" data-act="quick-approve" data-id="${p.id}" data-fk="d-approve"${state.busy === p.id ? ' disabled aria-busy="true"' : ''}>${icon('check')}<span>${state.busy === p.id ? 'Saving…' : 'Approve ' + money(p.amount)}</span></button>`
      : `<a class="al-btn al-btn--primary al-btn--large" href="${back}/approve" data-fk="d-approve">${icon('check')}<span>${allowed.escalates ? 'Approve and send on' : 'Approve'}…</span></a>`;
    decide = `${state.error && state.error.id === p.id ? `<div class="al-alert" role="alert">${icon('alert')}<div><p class="al-alert-title">Nothing was saved</p><p>${esc(state.error.message)}</p></div></div>` : ''}<div class="al-decide al-decide--stack" role="group" aria-label="Decide on ${p.id}">${approve}<a class="al-btn al-btn--secondary al-btn--large" href="${back}/request-changes" data-fk="d-changes">${icon('reply')}<span>Request changes</span></a><a class="al-btn al-btn--secondary al-btn--large" href="${back}/reject" data-fk="d-reject">${icon('x')}<span>Reject</span></a></div>`;
  }
  return `<div class="al-focus-grid">
    <aside class="al-rail" aria-label="Review queue"><h2 class="al-rail-title">Queue</h2>${queueList(state, p.id)}</aside>
    <div class="al-focus-main">
      <p class="al-kicker">${at >= 0 ? `Payment ${at + 1} of ${open.length.toLocaleString('en-US')}` : p.id}</p>
      ${h1(esc(p.vendor))}
      <p class="al-amount">${money(p.amount)} <span class="al-quiet">${dueIn(p.due).text.toLowerCase()}, ${day(p.due)}</span></p>
      ${facts(p, ['invoice', 'po', 'submitted'])}
      ${p.flags.length ? `<section class="al-section" aria-labelledby="chk"><h2 id="chk">Check before you decide</h2><ul class="al-exceptions">${p.flags.map((f) => exception(p, f)).join('')}</ul></section>` : ''}
      <details class="al-more"><summary data-fk="more">Line items and memo</summary>${lines(p)}<p>${esc(p.memo)}</p></details>
      <div class="al-decision">${decide}</div>
    </div>
  </div>`;
}

export function render(ctx) {
  const { state, route } = ctx;
  let body;
  if (state.load === 'failed') body = h1('Review queue') + loadFailed();
  else if (state.load !== 'ready') body = h1('Review queue') + loading(4);
  else body = route.name === 'detail' ? review(ctx) : start(ctx);
  return `<div class="al-app al-focus">${header(ctx, [['#/', 'Review queue', true]], state.load === 'ready' ? progress(state) : '')}${notice(state)}<main class="al-main">${body}</main></div>`;
}
