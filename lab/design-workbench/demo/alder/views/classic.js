/* classic.js -- Alternative A, "Payment details first": the traditional
   enterprise layout.

   HYPOTHESIS. A reviewer trusts a payment they can see all of. So every
   field has a place, the list is a sortable-looking table, the detail page
   is the whole record in fixed sections, and a decision is a dialog over
   it. Exceptions are one section among the others: present, not promoted.

   SAME INFORMATION AS THE OTHER TWO. An exception here carries what it
   carries in B and C: what changed, the two values that differ, and what to
   confirm before deciding. Until 2026-12-11 this view left the last of
   those out, which made it lose a comparison on what it withheld rather
   than on where it put things. The difference under test is placement.

   What to watch for when comparing: how long it takes to notice that a
   payment's bank details changed, and what the dialog hides while it is
   open. */

import { esc, header, h1, notice, loading, loadFailed, emptyQueue, emptyFilter, firstTime, rowsFor, total, paged, pager, table, facts, lines, exception, decisionBar, decisionForm, outcome, status, money, day, FILTERS, VERB } from '../ui.js';

const INTRO = 'Payments submitted to you wait under <strong>Payments</strong>. Open one to see the full record, then approve it, send it back with a note, or reject it. A decision can be undone until you make the next one.';

function dashboard(ctx) {
  const { state } = ctx;
  const open = rowsFor(state), flagged = rowsFor(state, 'flagged'), due = rowsFor(state, 'due'), decided = rowsFor(state, 'decided');
  const tile = (href, n, label, sub, fk) => `<li><a class="al-tile" href="${href}" data-fk="${fk}"><span class="al-tile-n">${n.toLocaleString('en-US')}</span><span class="al-tile-label">${label}</span><span class="al-quiet">${sub}</span></a></li>`;
  return `${h1('Dashboard')}
    ${state.config.user === 'first-time' && !ctx.ui.introDismissed ? firstTime(INTRO) : ''}
    ${open.length ? '' : emptyQueue()}
    <ul class="al-tiles"${open.length ? '' : ' hidden'}>
      ${tile('#/payments', open.length, 'Awaiting your approval', money(total(open)), 't-open')}
      ${tile('#/payments?filter=flagged', flagged.length, 'Flagged for review', 'Bank changes, duplicates, limits', 't-flag')}
      ${tile('#/payments?filter=due', due.length, 'Due within 3 days', money(total(due)), 't-due')}
    </ul>
    <section class="al-section" aria-labelledby="recent"><h2 id="recent">Recently decided</h2>
      ${decided.length ? table(decided.slice(0, 6), { caption: 'Recently decided payments', columns: ['payment', 'vendor', 'amount', 'status'] }) : '<p class="al-quiet">No decisions yet.</p>'}
    </section>`;
}

function list(ctx) {
  const { state, route } = ctx;
  const filter = FILTERS[route.query.filter] ? route.query.filter : 'pending';
  const page = Number(route.query.page) || 1;
  const rows = rowsFor(state, filter);
  const tabs = `<nav class="al-filters" aria-label="Filter payments">${Object.entries(FILTERS).map(([key, label]) => `<a href="#/payments?filter=${key}"${key === filter ? ' aria-current="true"' : ''} data-fk="flt-${key}">${label} <span class="al-quiet">${rowsFor(state, key).length.toLocaleString('en-US')}</span></a>`).join('')}</nav>`;
  let body;
  if (!rows.length) body = filter === 'pending' ? emptyQueue() : emptyFilter(filter);
  else body = table(paged(rows, page).slice, { caption: FILTERS[filter] + ' payments' }) + pager(rows, page, (n) => `#/payments?filter=${filter}&page=${n}`);
  return `${h1('Payments')}${tabs}${body}`;
}

function detail(ctx) {
  const { state, route, store } = ctx;
  const p = store.byId(route.id);
  if (!p) return `${h1('Payment not found')}<p>There is no payment ${esc(route.id)} in this list. <a class="al-link" href="#/payments">Back to payments</a></p>`;
  const verb = VERB[route.verb];
  const back = '#/payments/' + p.id;
  const dialog = verb && store.can(p.id).decide ? `<dialog class="al-dialog" data-modal data-back="${back}" aria-labelledby="form-title">${decisionForm(ctx, verb, p, { cancelHref: back })}</dialog>` : '';
  return `<p class="al-crumb"><a class="al-link" href="#/payments" data-fk="crumb">Payments</a> <span aria-hidden="true">/</span> ${p.id}</p>
    <div class="al-record-head">${h1(esc(p.vendor), `<p class="al-sub">${p.id} &middot; ${money(p.amount)} ${status(p.status)}</p>`)}${decisionBar(ctx, p, { primaryFirst: false })}</div>
    ${outcome(p)}
    <section class="al-section" aria-labelledby="s-details"><h2 id="s-details">Payment details</h2>${facts(p, ['vendor', 'amount', 'invoice', 'due', 'po', 'submitted', 'memo', 'decided'])}</section>
    <section class="al-section" aria-labelledby="s-lines"><h2 id="s-lines">Line items</h2>${lines(p)}</section>
    <section class="al-section" aria-labelledby="s-exc"><h2 id="s-exc">Exceptions</h2>${p.flags.length ? `<ul class="al-exceptions">${p.flags.map((f) => exception(p, f)).join('')}</ul>` : '<p class="al-quiet">None.</p>'}</section>
    <section class="al-section" aria-labelledby="s-hist"><h2 id="s-hist">History</h2><ol class="al-history"><li>${day(p.submittedAt)}: submitted by ${esc(p.submittedBy)}</li>${p.decidedAt ? `<li>${day(p.decidedAt)}: ${status(p.status)} by ${esc(p.decidedBy)}</li>` : ''}</ol></section>
    ${dialog}`;
}

export function render(ctx) {
  const { state, route } = ctx;
  let body;
  if (state.load === 'failed') body = h1(route.name === 'home' ? 'Dashboard' : 'Payments') + loadFailed();
  else if (state.load !== 'ready') body = h1(route.name === 'home' ? 'Dashboard' : 'Payments') + loading(6);
  else body = route.name === 'home' ? dashboard(ctx) : route.name === 'list' ? list(ctx) : detail(ctx);
  return `<div class="al-app al-classic">${header(ctx, [['#/', 'Dashboard', route.name === 'home'], ['#/payments', 'Payments', route.name !== 'home']])}<main class="al-main">${body}</main>${notice(state)}</div>`;
}
