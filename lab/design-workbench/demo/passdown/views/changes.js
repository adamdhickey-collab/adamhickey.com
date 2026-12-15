/* changes.js -- Alternative C, "What changed": the difference.

   HYPOTHESIS. A reader already knows the unit as they left it, so their
   attention belongs on what is different. The product compares the unit
   now with how it was on this reader's last shift and leads with that
   list; the note follows it, then the sign-off; and everything that stayed
   the same is one press away.

   SAME INFORMATION AS THE OTHER TWO. Every entry, what changed and what it
   was, the note, and the same three ways out under the same rule. Nothing
   is left out, only folded: the unchanged entries open below the sign-off.

   What to watch for when comparing: a list of differences can only hold
   what was recorded, so where does something nobody measured go? And what
   does "unchanged" hide from someone who has been away, or who never knew
   the unit as it was? */

import { esc, header, notice, loading, loadFailed, home, missing, head, outcome, note, change, sections, decision, day } from '../ui.js';

const INTRO = 'Passdown compares the unit now with how it was on your last shift and lists what is different, in the form’s usual order. Everything that stayed the same is under the sign-off.';

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function detail(ctx) {
  const { store } = ctx;
  const h = store.byId(ctx.route.id);
  if (!h) return missing(ctx.route.id);
  const changes = store.changed(h), same = store.settled(h);
  const quiet = (f) => !h.entries.some((e) => e.field === f.id);
  return `${head(ctx, h)}${outcome(h)}
    <section class="pd-section" aria-labelledby="chg"><h2 id="chg">Changed since your last shift <span class="pd-quiet">${changes.length}</span></h2>
      ${changes.length ? `<ol class="pd-changes">${changes.map((e) => change(ctx, e)).join('')}</ol>` : '<p class="pd-none">Nothing in the log has changed since your last shift.</p>'}
    </section>
    <section class="pd-section" aria-labelledby="said"><h2 id="said">Note from ${esc(h.from)}</h2>${note(h)}</section>
    ${decision(ctx, h)}
    <details class="pd-more" data-keep="same"${ctx.ui.open.same ? ' open' : ''}><summary data-fk="more">Unchanged since ${day(store.lastSeen())} <span class="pd-quiet">${count(same.length, 'entry', 'entries')}</span></summary>
      ${sections(ctx, h, { pick: (f) => f.id !== 'other' && (quiet(f) || same.some((e) => e.field === f.id)), rowsFor: (f) => same.filter((e) => e.field === f.id) })}
    </details>`;
}

export function render(ctx) {
  const { state, route, store } = ctx;
  let body;
  if (state.load === 'failed') body = '<div class="pd-head"><h1 tabindex="-1" data-main>Since your last shift</h1></div>' + loadFailed();
  else if (state.load !== 'ready') body = '<div class="pd-head"><h1 tabindex="-1" data-main>Since your last shift</h1></div>' + loading(5);
  else body = route.name === 'home' ? home(ctx, { title: 'Since your last shift', intro: INTRO, teaser: (h) => `${count(store.changed(h).length, 'change', 'changes')} since your last shift, ${day(store.lastSeen())}.` }) : detail(ctx);
  return `<div class="pd-app pd-changesfirst">${header(ctx)}<main class="pd-main">${body}</main>${notice(state)}</div>`;
}
