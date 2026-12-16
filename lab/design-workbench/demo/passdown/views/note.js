/* note.js -- Alternative B, "The note": the outgoing operator's words.

   HYPOTHESIS. The person who ran the shift knows what matters about it. So
   what they chose to write leads, in their words and at reading size; the
   sign-off follows it; and the form's other thirteen fields are the log
   underneath, for whoever wants to check.

   SAME INFORMATION AS THE OTHER TWO. The note, every entry, what changed
   and what it was, and the same three ways out under the same rule.

   What to watch for when comparing: what the note leaves out, and what
   leads the page on a night when the note is one line. */

import { esc, header, notice, loading, loadFailed, home, missing, head, outcome, note, sections, decision } from '../ui.js';

const INTRO = 'The outgoing operator’s note comes first, in their own words. The shift log is under it, in the form’s usual order. A line marked with a triangle changed since you were last here.';

function detail(ctx) {
  const h = ctx.store.byId(ctx.route.id);
  if (!h) return missing(ctx.route.id);
  return `${head(ctx, h)}${outcome(h)}
    <section class="pd-section" aria-labelledby="said"><h2 id="said">From ${esc(h.from)}</h2>${note(h)}</section>
    ${decision(ctx, h)}
    <div class="pd-log"><h2 class="pd-log-title">The shift log</h2>${sections(ctx, h, { pick: (f) => f.id !== 'other' })}</div>`;
}

/* The first sentence of the note, for the card on Home. */
const opening = (h) => { const text = h.note[0]?.text || ''; const end = text.search(/[.:!?](\s|$)/); return end > 0 ? text.slice(0, end + 1).replace(/:$/, '.') : text; };

export function render(ctx) {
  const { state, route } = ctx;
  let body;
  if (state.load === 'failed') body = '<div class="pd-head"><h1 tabindex="-1" data-main>Start of shift</h1></div>' + loadFailed();
  else if (state.load !== 'ready') body = '<div class="pd-head"><h1 tabindex="-1" data-main>Start of shift</h1></div>' + loading(4);
  else body = route.name === 'home' ? home(ctx, { title: 'Start of shift', intro: INTRO, teaser: (h) => `“${esc(opening(h))}”` }) : detail(ctx);
  return `<div class="pd-app pd-notefirst">${header(ctx)}<main class="pd-main">${body}</main>${notice(state)}</div>`;
}
