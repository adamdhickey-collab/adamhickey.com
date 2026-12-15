/* checklist.js -- Alternative A, "The checklist": the fixed form.

   HYPOTHESIS. An operator trusts a handover that looks the same every
   shift. So the fourteen fields are always there, in the same order,
   whether or not anything was written in them; a reader learns where each
   thing lives; and the sign-off is at the bottom, after all of it.

   SAME INFORMATION AS THE OTHER TWO. Every entry, what changed and what it
   was, the outgoing operator's note, and the same three ways out under the
   same rule. The note is here too, where a form puts what it has no field
   for: field 14, "Other".

   What to watch for when comparing: what happens to something that has no
   field, and how much of the form a reader in a hurry really reads. */

import { header, notice, loading, loadFailed, home, missing, head, outcome, sections, decision } from '../ui.js';

const INTRO = 'Every handover has the same fourteen fields, in the same order. Read down the form, then accept at the bottom. A line marked with a triangle changed since you were last here.';

function detail(ctx) {
  const h = ctx.store.byId(ctx.route.id);
  if (!h) return missing(ctx.route.id);
  return `${head(ctx, h)}${outcome(h)}
    ${sections(ctx, h)}
    <section class="lr-section lr-signoff" aria-labelledby="signoff"><h2 id="signoff">Sign-off</h2>${decision(ctx, h)}</section>`;
}

export function render(ctx) {
  const { state, route } = ctx;
  let body;
  if (state.load === 'failed') body = '<div class="lr-head"><h1 tabindex="-1" data-main>Shift log</h1></div>' + loadFailed();
  else if (state.load !== 'ready') body = '<div class="lr-head"><h1 tabindex="-1" data-main>Shift log</h1></div>' + loading(7);
  else body = route.name === 'home' ? home(ctx, { title: 'Shift log', intro: INTRO, teaser: () => 'Fourteen fields, the same as every shift.' }) : detail(ctx);
  return `<div class="lr-app lr-checklist">${header(ctx)}<main class="lr-main">${body}</main>${notice(state)}</div>`;
}
