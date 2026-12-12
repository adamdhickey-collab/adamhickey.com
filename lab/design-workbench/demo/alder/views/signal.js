/* signal.js -- Alternative C, "Issues to review first": the
   decision-focused layout.

   HYPOTHESIS. Most payments are routine and a few are not, and a
   reviewer's attention belongs on the few. So the product sorts first:
   payments with an exception lead, each saying in words what is unusual
   and showing the two things that differ; the clean ones are grouped and
   can be approved together. On a payment, the reason it needs a person
   comes before the record.

   What to watch for when comparing: whether "ready to approve" earns more
   trust than the product can back, and whether a batch approval makes a
   mistake cheaper to make than to notice. */

import { esc, icon, header, h1, notice, loading, loadFailed, emptyQueue, emptyFilter, firstTime, restricted, rowsFor, total, paged, pager, table, facts, lines, exception, evidence, decisionBar, decisionForm, outcome, button, money, day, dueIn, FLAGS, FILTERS, VERB } from '../ui.js';

const INTRO = 'Alder sorts what was submitted to you. Payments with something unusual come first, with the reason. The rest are grouped under <strong>Ready to approve</strong>.';

function triage(ctx) {
  const { state, store, ui } = ctx;
  const open = rowsFor(state);
  if (!open.length) return h1('Triage') + emptyQueue();
  const flagged = rowsFor(state, 'flagged');
  const ready = store.batchable();
  const viewer = ctx.user.role !== 'approver';
  const card = (p) => `<li class="al-case"><div class="al-case-head"><h3><a class="al-link" href="#/payments/${p.id}" data-fk="case-${p.id}">${esc(p.vendor)}</a></h3><p class="al-num">${money(p.amount)}</p></div><p class="al-quiet">${p.id} &middot; ${dueIn(p.due).text.toLowerCase()}</p>${p.flags.map((f) => `<div class="al-case-flag">${icon('alert')}<div><p class="al-exception-title">${esc(FLAGS[f].label)}</p>${evidence(p, f) || `<p>${esc(FLAGS[f].why)}</p>`}</div></div>`).join('')}</li>`;
  const batchError = state.error && state.error.id === 'batch' ? `<div class="al-alert" role="alert">${icon('alert')}<div><p class="al-alert-title">Nothing was approved</p><p>${esc(state.error.message)}</p></div></div>` : '';
  let batch = '';
  if (viewer) batch = restricted('Your role can view payments but not decide on them. Ask an accounts payable manager.');
  else if (ready.length && ui.confirmBatch) batch = `<div class="al-confirm" role="group" aria-label="Confirm approval"><p>Approve <strong>${ready.length} payments</strong> totaling <strong>${money(total(ready))}</strong>? None has an exception and each is within your limit.</p>${button({ label: 'Approve ' + ready.length + ' payments', variant: 'primary', act: 'batch-approve', busy: state.busy === 'batch', fk: 'batch-go' })}${button({ label: 'Cancel', variant: 'quiet', act: 'batch-cancel', fk: 'batch-cancel' })}</div>`;
  else if (ready.length) batch = button({ label: 'Approve all ' + ready.length + '…', variant: 'secondary', act: 'batch-ask', fk: 'batch-ask' });
  return `${h1('Triage', `<p class="al-sub">${open.length.toLocaleString('en-US')} waiting: ${flagged.length} ${flagged.length === 1 ? 'needs' : 'need'} your judgment, ${ready.length} ${ready.length === 1 ? 'is' : 'are'} ready to approve.</p>`)}
    ${state.config.user === 'first-time' && !ui.introDismissed ? firstTime(INTRO) : ''}
    <section class="al-section" aria-labelledby="judg"><h2 id="judg">Needs your judgment <span class="al-quiet">${flagged.length}</span></h2>
      ${flagged.length ? `<ul class="al-cases">${flagged.slice(0, 8).map(card).join('')}</ul>${flagged.length > 8 ? `<p><a class="al-link" href="#/payments?filter=flagged">See all ${flagged.length} flagged payments</a></p>` : ''}` : '<p class="al-quiet">Nothing unusual in this batch.</p>'}
    </section>
    <section class="al-section" aria-labelledby="rdy"><div class="al-section-head"><h2 id="rdy">Ready to approve <span class="al-quiet">${ready.length}</span></h2>${ui.confirmBatch ? '' : batch}</div>
      ${batchError}${ui.confirmBatch ? batch : ''}
      ${ready.length ? `<p class="al-quiet">No exceptions, invoice matches the purchase order, within your limit. ${money(total(ready))} in total.</p><ul class="al-ready">${ready.slice(0, 8).map((p) => `<li><a class="al-link al-clip" href="#/payments/${p.id}" data-fk="rdy-${p.id}">${esc(p.vendor)}</a><span class="al-quiet">${day(p.due)}</span><span class="al-num">${money(p.amount)}</span></li>`).join('')}</ul>${ready.length > 8 ? `<p><a class="al-link" href="#/payments">See all ${ready.length.toLocaleString('en-US')}</a></p>` : ''}` : '<p class="al-quiet">No routine payments are waiting.</p>'}
    </section>`;
}

function all(ctx) {
  const { state, route } = ctx;
  const filter = FILTERS[route.query.filter] ? route.query.filter : 'pending';
  const page = Number(route.query.page) || 1;
  const rows = rowsFor(state, filter);
  const tabs = `<nav class="al-filters" aria-label="Filter payments">${Object.entries(FILTERS).map(([key, label]) => `<a href="#/payments?filter=${key}"${key === filter ? ' aria-current="true"' : ''} data-fk="flt-${key}">${label} <span class="al-quiet">${rowsFor(state, key).length.toLocaleString('en-US')}</span></a>`).join('')}</nav>`;
  return `${h1('All payments')}${tabs}${rows.length ? table(paged(rows, page).slice, { caption: FILTERS[filter] + ' payments', columns: ['payment', 'vendor', 'amount', 'due', 'flags', 'status'] }) + pager(rows, page, (n) => `#/payments?filter=${filter}&page=${n}`) : filter === 'pending' ? emptyQueue() : emptyFilter(filter)}`;
}

function detail(ctx) {
  const { route, store } = ctx;
  const p = store.byId(route.id);
  if (!p) return `${h1('Payment not found')}<p><a class="al-link" href="#/">Back to triage</a></p>`;
  const verb = VERB[route.verb];
  const back = '#/payments/' + p.id;
  const deciding = verb && store.can(p.id).decide;
  const why = p.flags.length
    ? `<section class="al-why" aria-labelledby="why"><h2 id="why">Why this needs you</h2><ul class="al-exceptions">${p.flags.map((f) => exception(p, f)).join('')}</ul></section>`
    : `<section class="al-why al-why--clear" aria-labelledby="why"><h2 id="why">Nothing unusual</h2><p>No exceptions. The invoice matches purchase order ${esc(p.po)}, and the vendor’s bank details have not changed.</p></section>`;
  return `<p class="al-crumb"><a class="al-link" href="#/" data-fk="crumb">Triage</a> <span aria-hidden="true">/</span> ${p.id}</p>
    ${h1(esc(p.vendor), `<p class="al-amount">${money(p.amount)} <span class="al-quiet">${dueIn(p.due).text.toLowerCase()}, ${day(p.due)}</span></p>`)}
    ${outcome(p)}${why}
    <div class="al-decision">${deciding ? decisionForm(ctx, verb, p, { cancelHref: back }) : decisionBar(ctx, p)}</div>
    <details class="al-more"${p.flags.length ? '' : ' open'}><summary data-fk="more">The full record</summary>${facts(p, ['invoice', 'po', 'submitted', 'memo', 'decided'])}${lines(p)}</details>`;
}

export function render(ctx) {
  const { state, route } = ctx;
  const title = route.name === 'list' ? 'All payments' : 'Triage';
  let body;
  if (state.load === 'failed') body = h1(title) + loadFailed();
  else if (state.load !== 'ready') body = h1(title) + loading(5);
  else body = route.name === 'home' ? triage(ctx) : route.name === 'list' ? all(ctx) : detail(ctx);
  return `<div class="al-app al-signal">${header(ctx, [['#/', 'Triage', route.name !== 'list'], ['#/payments', 'All payments', route.name === 'list']])}<main class="al-main">${body}</main>${notice(state)}</div>`;
}
