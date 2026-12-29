/* The states a reader can reach that a check cannot see.
 *
 * WHAT THIS IS FOR. Every browser check in scripts/ loads a page, waits for it
 * to settle, and measures what is there. That is the whole of what they see,
 * and for every page but one it is the whole of what the page is. The
 * exception is `prototype/dispatch-cockpit.html`, which renders its entire
 * interesting surface from JavaScript in response to a press, so the checks
 * would measure an opening screen and call that the page. From 2026-10-27
 * to 2026-10-29 `prototype/rebalance-cockpit.html` was a second, the same
 * interface on a saved reading of a live feed, with seven states here; its
 * address forwards to the dispatch cockpit now. Until 2026-10-23
 * `prototype/deploy-console.html` was a second, of the same shape, with
 * fourteen states here; it left the site, and its states with it. From #401
 * the lab index was another, a smaller one, while it kept its three pieces
 * hidden until pressed; it is a plain list again, and measured on one load.
 *
 * Twelve things were never measured once. `.ck-why-form` and its radios, the
 * stored-reason note, the "assigned" tag, the moved-rank arrows, an open row
 * detail, the close-call comparison, the refused button and its caution status
 * line, the compact fleet, the assigned recommendation
 * card -- none of them exist in the DOM when the page finishes loading, so a
 * querySelector run by any of those scripts returned nothing and the scripts
 * said "✓" in good conscience. The page really did pass. It passed on a sixth
 * of itself.
 *
 * WHY A REGISTRY AND NOT A HOOK IN THE PAGE. The alternative is the page
 * exposing its own states -- a `window.__states` the checks call. That ships
 * test scaffolding to every reader to serve a script, and it puts the list of
 * what-gets-measured inside the thing being measured, which is the arrangement
 * where a state quietly stops being covered the same commit it stops working.
 * This file is curated by hand, and deliberately, exactly as the registries in
 * counts.mjs and tokens.mjs are: it is a claim about what the page can do,
 * kept somewhere a change to the page cannot silently edit.
 *
 * WHAT A STATE IS. A name, and the presses that get there from a fresh load.
 * The presses are selectors, clicked in order; the page is reloaded before
 * each state so no state inherits another's leftovers. `el.click()` rather
 * than a real mouse click, because several of these targets sit below the fold
 * of a 1000px viewport and a trusted click would scroll to find them -- which
 * is a thing this page's own behaviour is sensitive to, and not something a
 * colour check should be provoking.
 *
 * KEEP THE PRESSES SHALLOW. Every selector here is a promise that the markup
 * still has that hook. When one goes stale the state silently stops being
 * reached, which is the failure this file exists to prevent -- so `reach`
 * throws on a selector it cannot find rather than pressing on, and the check
 * that called it reports the page as unmeasurable rather than as passing.
 *
 * A STATE THAT IS A MOMENT SAYS SO. No page registers one now: the three
 * there were belonged to the deploy console, and the machinery below stays
 * for the next. Two of the console's states were a press in flight, a first
 * deploy and a rollback, and the page ended each of them itself a couple
 * of seconds later, whatever was measuring. Reaching one is
 * not the same as measuring it: states.mjs walks every rule the state gained
 * at 60ms or more an element, and by the time it got to the in-flight
 * button's hover rule the button had been replaced by the finished state's,
 * which it then measured under the moment's name. "Rolling back..." was
 * measured in 0 runs of 7. So a state like that names, in `holds`, a
 * selector that matches only while the moment lasts, and every check asks
 * `held` when it has finished measuring the state: does it still match,
 * and is it still the element that matched when the measuring began. If
 * not, the check measured something else, and it reports the page as
 * unmeasurable, exactly as it does for a press `reach` cannot find.
 *
 * HOW A MOMENT IS HELD. From this side, not the page's, for the reason a
 * registry beats a hook. The page ends the moment with setTimeout, one beat
 * per step, so a held state is measured on a page whose clock this file
 * can stop: `stage` gives it a context of its own with Playwright's clock
 * installed before the load, and `reach` stops that clock just before the
 * last press. The press renders the moment; the beat it schedules never
 * comes. A state that lands a few beats later, like the first deploy's far
 * side, is reached by running the stopped clock forward until `holds`
 * matches, and stopping it there. CSS transitions and animations are not on that clock, so the
 * press's own arrivals still finish, and so does anything a check forces.
 * It is the same moment every run, which a race could not promise: the
 * other checks were reaching the first deploy 460 to 580ms after the press,
 * either side of its first 500ms beat, so some runs measured its first step
 * under way and some its second.
 *
 * Two consequences. A held page cannot wait on its own setTimeout, so every
 * wait in here and in states.mjs's measuring pass is timed from Node. And a
 * context of its own, because installing a clock is for the life of a
 * context and pausing one carries into every page it loads after; sharing
 * would leave the next page's clock stopped before it had loaded.
 *
 * resting.mjs measures with reduced motion, and under it the console lands
 * every press at once: there is no flight to hold, and resting.mjs was
 * measuring the landed state under both in-flight names, every run. So the
 * last press of a held state is made with motion allowed, and the page goes
 * back to stillness before anything is measured.
 */

import { setTimeout as sleep } from 'node:timers/promises';

export const REACHABLE = {
  /* The handover question on the feature (2026-12-29): two nights beside the
     one the page opens on. The words that answer each are display: none
     until their radio is checked. */
  'writing/built-because-i-was-curious.html': [
    { name: 'the short note', press: ['#night-brief'] },
    { name: 'eleven days away', press: ['#night-away'] },
  ],
  /* The Agent Review write-up opens on a question since 2026-10-26: "Would
     you ship this?", three answers, and what each leads to. At rest the
     consequences and what happened are hidden until a press, so a check
     that only loads the page measures the question and never the answer.
     One state: a press shows that answer's consequence and the payoff,
     marks the pressed tile in the sage, and for this answer puts the
     review's mark beside the screen's Archive button, which no other state has. */
  'lab/agent-review.html': [
    /* The opener's question, three answers pressed in a picker, was three
       states here from 2026-10-27 until 2026-11-22, when the three fixes
       became three still screens in the story, all in the DOM at rest. */
    /* Since 2026-11-07 the decision's last screen has two batches. */
    { name: 'the decision, on a routine cleanup',
      press: ['[data-batch="routine"]'] },
    /* Evaluate was six steps beside one stepped screen from 2026-11-02,
       five of them states here; since 2026-11-03 it is two still
       screens side by side, both in the DOM at rest. */
  ],


  /* Design Workbench, since 2026-12-11: an application, drawn entirely by
     script. At rest it is the journey, the scenario controls, and the welcome
     card. What runs inside its preview is an iframe these checks do not enter;
     lab/design-workbench/tests/ measures that with axe-core. */
  'lab/design-workbench/index.html': [
    { name: 'two alternatives compared, under shared conditions',
      press: ['[data-nav="compare"]'] },
    { name: 'the evaluation form, with its broader criteria open',
      press: ['[data-nav="compare"]', '[data-cond="record"]', '.wb-more summary'] },
    { name: 'the prompt for a coding agent',
      press: ['[data-nav="screens"]', '#wb-tab-agent'] },
    { name: 'accessibility findings and the manual checklist',
      press: ['[data-nav="accessibility"]'] },
    { name: 'the overview', press: ['[data-nav="overview"]'] },
    { name: 'design tokens', press: ['[data-nav="tokens"]'] },
    { name: 'the decision log', press: ['[data-nav="decisions"]'] },
    { name: 'the tour under way', press: ['#wb-tour-btn'] },
  ],

  'prototype/dispatch-cockpit.html': [
    /* Switching situations at all: the comparison table, and the arrows saying
       which trucks changed rank, which only appear across a genuine switch. */
    { name: 'the close call, compared, with ranks marked as moved',
      press: ['[data-scenario="tie"]'] },

    /* The override question, open: the form, its radios, the "assigned" tag in
       the rank cell and the assigned treatment on the recommendation card. */
    { name: 'the override question, open',
      press: ['[data-scenario="override"]'] },

    /* And its far side: the form replaced by the note saying the reason is
       stored. It also used to reach the first ticked step in the situation's
       checklist, which went with that panel on 2026-09-21; the presses are
       the form's own, so the state still lands where it always did. */
    { name: 'a reason stored',
      press: ['[data-scenario="override"]', '.ck-why-form input[name="reason"]', '.ck-why-form [type="submit"]'] },

    /* A rule refusing an assignment: the only place the caution ground is
       spent, and the only disabled-looking control in the cockpit. */
    { name: 'a rule refusing an assignment',
      press: ['[data-scenario="rule"]', '[data-assign="T-114"]'] },

    /* A row opened to every figure it has. */
    { name: 'a truck opened to every figure',
      press: ['[data-scenario="confident"]', '.ck-table [data-more]'] },

    /* The dense end, which is the one a dispatch floor would actually run. */
    { name: 'the fleet at compact density',
      press: ['[data-density="compact"]'] },

    /* THE FAR SIDE OF THE PRIMARY ACTION. Not one of the six above ever
       presses Assign, so for all the states this file added, the assigned
       button itself -- "Assigned / Undo", the loudest control on the card --
       was still in no DOM any check had seen. It rendered charcoal on the
       sage fill at 2.64:1 and every run said "✓". One state, not three: the
       comparison and the open row carry the same button with the same
       classes, and a filled pill's contrast is answered by its own fill
       rather than by the ground it sits on, so measuring it once on the card
       measures the rule. What the card does not cover is the assigned tag in
       the rank cell and the row's own terse Undo, which this reaches too. */
    { name: 'the recommendation assigned, and the card offering Undo',
      press: ['.ck-card-act [data-assign]'] },
  ],

  /* The Shortlist, one page since 2026-10-29: the service map and, in the
     hero, the prototype, which had a page of its own (prototype/aisle.html,
     a forwarding note now) and brought its fourteen states here with it.

     The service map shows its Today lane at rest, once its script has run,
     so the Connected lane, the thread carried to the end and a moment
     opened are each in no DOM a plain load measures
     (lab/inspiration-to-aisle.js). Since 2026-11-01 a moment's name opens
     it from 64rem, the map stepped to that moment with the others folded
     and the bar under it, and under 64rem lights its card as it always
     did; the same press reaches both, at each check's own width. The
     second state opens the last moment on Connected, where the bar's Next
     says "See it all" and the open column carries Connected's inks.

     The prototype draws every screen after the first from JavaScript in
     response to a press (lab/aisle.js), so without these the checks would
     measure the photo and call that the app. One state per screen, plus the
     things a screen can carry that its plain load does not: the preference
     asked under the photo, a match's reasons open, a lamp hidden with its
     Undo line, the comparison data table with the preferred row first, the
     two kinds of missing lamp, the sharing choice, and the request with
     somebody free and with nobody. The presses are the app's data-* hooks,
     the same ones scripts/aisle-shots.mjs and scripts/aisle-test.mjs use,
     and none of them matches anything in the map. */
  /* After Send, since 2026-11-06: the buyer's payments list is the page at
     rest, and every screen after it is drawn by lab/wren.js on a press:
     the record while the supplier has not processed, the supplier's
     notice before and after Process, the record with the match
     proposed, confirmed, and declined, the activity opened, and the same
     payment in the expired scenario with its replacement options open.
     The presses are the demo's data-* hooks, the same ones
     scripts/wren-test.mjs and scripts/wren-shots.mjs use. The search box
     and the status filter are typed and selected, not pressed, so the
     narrowed list is wren-test.mjs's to read; its rows are the resting
     list's rows. */
  'lab/after-send.html': [
    { name: 'a payment record, waiting for the supplier',
      press: ['[data-open="hillside-20483"]'] },
    { name: 'the record, the notice sent again',
      press: ['[data-open="hillside-20483"]', '[data-resend]'] },
    { name: 'a match that disagrees',
      press: ['[data-open="northshore-30077"]', '[data-review]'] },
    { name: 'the record, its activity opened',
      press: ['[data-open="hillside-20483"]', '.wr-activity-row'] },
    { name: 'the supplier’s notice',
      press: ['[data-open="hillside-20483"]', '[data-role="supplier"]'] },
    { name: 'the notice, processed',
      press: ['[data-open="hillside-20483"]', '[data-role="supplier"]', '[data-process]'] },
    { name: 'the record, processed, with the match proposed',
      press: ['[data-open="hillside-20483"]', '[data-role="supplier"]', '[data-process]', '[data-role="buyer"]', '[data-review]'] },
    { name: 'the record, matched in the demo',
      press: ['[data-open="hillside-20483"]', '[data-role="supplier"]', '[data-process]', '[data-role="buyer"]', '[data-review]', '[data-confirm-match]'] },
    { name: 'the record, the match declined',
      press: ['[data-open="hillside-20483"]', '[data-role="supplier"]', '[data-process]', '[data-role="buyer"]', '[data-review]', '[data-decline-match]'] },
    /* The exception is the story's last chapter, so it is reached through it. */
    { name: 'the expired scenario’s record',
      press: ['[data-open="hillside-20483"]', '[data-role="supplier"]', '[data-process]', '[data-role="buyer"]', '[data-review]', '[data-confirm-match]', '[data-scenario="expired"]'] },
    { name: 'the expired record, replacement options open',
      press: ['[data-open="hillside-20483"]', '[data-role="supplier"]', '[data-process]', '[data-role="buyer"]', '[data-review]', '[data-confirm-match]', '[data-scenario="expired"]', '[data-replace]'] },
    /* Not the prototype: the two records under "Status first", whose answers
       wait for a press since 2026-11-06. One state for the pair. */
    { name: 'the two records, answered',
      press: ['.as-wire [data-show-answers]', '.as-wire--proposed [data-show-answers]'] },
    /* Not the prototype either: the story's third decision, the record's words
       switched to the notice's, in the held figure or the beat's own copy. */
    { name: 'the story, as the supplier sees it',
      press: ['[data-as-view]'] },
  ],

  'lab/inspiration-to-aisle.html': [
    { name: 'the service map, connected',
      press: ['.ia-view [data-view="connected"]'] },
    { name: 'the service map, one moment opened',
      press: ['.ia-moment-pick[data-moment="5"]'] },
    { name: 'the service map, connected, the last moment opened',
      press: ['.ia-view [data-view="connected"]', '.ia-moment-pick[data-moment="6"]'] },
    { name: 'what the shopper liked, picked',
      press: ['[data-pref="legs"]'] },
    { name: 'the four matches, one opened to its reasons',
      press: ['[data-go="results"]', '[data-why="hollis"]'] },
    { name: 'the matches, checked on what the shopper liked',
      press: ['[data-pref="legs"]', '[data-go="results"]'] },
    { name: 'a match hidden, with its Undo line',
      press: ['[data-go="results"]', '[data-reject="rowan"]'] },
    { name: 'two lamps saved',
      press: ['[data-go="results"]', '[data-save="hollis"]', '[data-save="bexley"]'] },
    { name: 'the trip planned, with a stale count',
      press: ['[data-go="results"]', '[data-save="hollis"]', '[data-save="bexley"]', '[data-go="plan"]'] },
    { name: 'in the store, compared, what the shopper liked first',
      press: ['[data-pref="legs"]', '[data-go="results"]', '[data-save="hollis"]', '[data-save="bexley"]', '[data-go="plan"]', '[data-go="store"]', '[data-go="compare"]'] },
    { name: 'four lamps across three aisles, compared',
      press: ['[data-go="results"]', '[data-save="hollis"]', '[data-save="bexley"]', '[data-save="rowan"]', '[data-save="linden"]', '[data-go="plan"]', '[data-go="store"]', '[data-go="compare"]'] },
    { name: 'a lamp not on the shelf',
      press: ['[data-pref="legs"]', '[data-go="results"]', '[data-save="hollis"]', '[data-save="bexley"]', '[data-go="plan"]', '[data-go="store"]', '[data-missing="bexley"]'] },
    { name: 'a lamp not found that the count says is there',
      press: ['[data-go="results"]', '[data-save="hollis"]', '[data-go="plan"]', '[data-go="store"]', '[data-missing="hollis"]'] },
    { name: 'asking for help, choosing what to share',
      press: ['[data-go="results"]', '[data-save="hollis"]', '[data-save="bexley"]', '[data-go="plan"]', '[data-go="store"]', '[data-missing="bexley"]', '[data-go="help"]'] },
    { name: 'a person joins',
      press: ['[data-go="results"]', '[data-save="hollis"]', '[data-save="bexley"]', '[data-go="plan"]', '[data-go="store"]', '[data-go="help"]', '[data-send]'] },
    { name: 'nobody free, the request kept open',
      press: ['[data-go="results"]', '[data-save="hollis"]', '[data-go="plan"]', '[data-go="store"]', '[data-go="help"]', '[data-send]', '[data-staff]'] },
    { name: 'the trip, done',
      press: ['[data-go="results"]', '[data-save="hollis"]', '[data-go="plan"]', '[data-go="store"]', '[data-go="help"]', '[data-send]', '[data-outcome="helped"]'] },
  ],
};

/* The page to measure a state on. Most states are measured on the page the
 * check shares across every load. A state that holds a moment gets a page of
 * its own, in a context of its own made by the check's own recipe, so it
 * measures under the same conditions as the rest, with the clock installed
 * before anything loads. `held` lets it go. */
/* UX TRAINING (2026-12-02). Each of the twelve lessons keeps four closed
   disclosures: Go deeper, the exercise's worked example, and the two
   Check yourself answers. Closed, their text is in no box a check can
   measure, so each lesson registers one state with all four opened, from
   their own summaries, the press a reader makes. The selectors are the
   lesson template's own classes; a lesson that loses one fails the run
   rather than quietly measuring less. */
const UXT_LESSONS = [
  'decide-whether-ai-belongs', 'use-ai-in-research', 'map-work-before-automating',
  'make-knowledge-usable-for-people-and-ai', 'put-control-where-consequences-happen', 'explain-uncertainty-and-failure-clearly',
  'test-ai-and-experience', 'measure-the-whole-job', 'make-a-tradeoff-you-can-defend',
  'give-ai-the-design-context-it-needs', 'prototype-the-next-question', 'design-for-after-launch',
];
for (const slug of UXT_LESSONS) {
  REACHABLE[`writing/ux-training/${slug}.html`] = [
    { name: 'every disclosure open',
      press: ['.uxt-deeper > summary', '.uxt-example > summary',
        '.shift-check > details:nth-of-type(1) > summary', '.shift-check > details:nth-of-type(2) > summary'] },
  ];
}

const clocked = new WeakSet();
const moment = new WeakMap();
const STEP = 100;      /* ms of the page's time per step toward a held state */
const LIMIT = 30000;   /* and how far it may run before the state counts as unreached */
export async function stage(shared, state, context) {
  if (!state || !state.holds) return shared;
  const ctx = await context();
  await ctx.clock.install();
  const page = await ctx.newPage();
  clocked.add(page);
  return page;
}

/* The states registered for a page, or an empty list. Separators normalised
   because the callers hand this whatever pages() gave them, which carries the
   platform's -- and a key that silently fails to match is this file quietly
   doing nothing, which is the failure it exists to prevent. */
export const reachableFor = (file) => REACHABLE[String(file).split('\\').join('/')] || [];

/* Drive a settled page into one registered state.
 *
 * Returns nothing and throws on a selector that is not there, because a state
 * that cannot be reached must not read as a state with nothing wrong in it. */
export async function reach(page, state) {
  /* A held state pressed on a page with no clock would pause the clock of
     the context every other page shares (pauseAt installs one if there is
     none), and every page after it would load stopped. */
  if (state.holds && !clocked.has(page)) {
    throw new Error(`reaching "${state.name}": it holds a moment, and only a page from stage() can hold one`);
  }
  const last = state.press.length - 1;
  for (const [i, sel] of state.press.entries()) {
    /* THE CLOCK STOPS BEFORE THE PRESS THAT OPENS THE MOMENT, not after it.
       Stopped after, what is held is wherever the beats had got to by the
       time this returned, which is a different step on a slower machine.
       pauseAt() wants a time that is not in the page's past, and the
       page's clock was installed from this machine's, so a second ahead is
       always ahead: whatever the page already had due in that second
       fires on the way, as it would have during the settle anyway. */
    let still = false;
    if (state.holds && i === last) {
      await page.clock.pauseAt(Date.now() + 1000);
      still = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (still) await page.emulateMedia({ reducedMotion: 'no-preference' });
    }
    const found = await page.evaluate((s) => {
      const el = document.querySelector(s);
      if (!el) return false;
      el.click();
      return true;
    }, sel);
    /* Tagged, because the caller prints different advice for the two ways this
       throws. A selector that matches nothing is the registry going stale and
       wants a human. Anything else out of page.evaluate -- a closed context, a
       browser that died -- is the run failing, and telling someone to go fix a
       selector over it sends them after a bug that is not there. */
    if (!found) {
      const e = new Error(`reaching "${state.name}": nothing matches ${sel}`);
      e.unreached = true;
      throw e;
    }
    /* A HELD STATE IS THE FIRST MOMENT, AT OR AFTER THE LAST PRESS, IN WHICH
       `holds` MATCHES. The in-flight states are there the instant the press
       renders, so this runs no time at all for them. The landed first deploy
       is four beats later, so the stopped clock is run forward a step at a
       time until it matches, and stops again there. It is the page's time
       being run, not this machine's: the same step every run, and no real
       second spent waiting. A step is small next to any beat the page
       keeps, so it cannot carry the page past one moment into the next. */
    if (state.holds && i === last) {
      for (let t = 0; !(await page.evaluate((s) => !!document.querySelector(s), state.holds)); t += STEP) {
        if (t >= LIMIT) {
          const e = new Error(`reaching "${state.name}": nothing matches ${state.holds} within ${LIMIT / 1000}s of the page's time after the last press`);
          e.unreached = true;
          throw e;
        }
        await page.clock.runFor(STEP);
      }
    }
    await settle(page);
    if (still) await page.emulateMedia({ reducedMotion: 'reduce' });
  }
  /* What the moment is as the measuring begins: the element itself, not
     the selector, so held() can tell a moment that lasted from one the page
     rebuilt halfway through and that only matches again. */
  if (state.holds) moment.set(page, await page.$(state.holds));
}

/* Is the moment still there now that the measuring is done, and is it the
 * same one? Two ways to lose it, both seen on the console: the page ends it
 * (the rollback's buttons became Undo), or the page rebuilds it, which
 * render() does on every beat, so the element a rule was measuring is
 * detached halfway and its replacement matches the selector as if nothing
 * happened. Asked only of a state that names `holds`, and tagged like
 * reach()'s throw, because the advice differs: an unreached state wants its
 * selector fixed, an ended one wants its moment held. Either way it closes
 * the page stage() opened. */
export async function held(page, state) {
  if (!state || !state.holds) return;
  try {
    const now = await page.evaluate(([was, s]) => ({
      matches: !!document.querySelector(s),
      same: !!was && was.isConnected && was.matches(s),
    }), [moment.get(page) || null, state.holds]);
    if (now.same) return;
    const e = new Error(now.matches
      ? `measuring "${state.name}": the page rebuilt the moment while it was being measured, so ${state.holds} matches an element that was not there when the measuring began`
      : `measuring "${state.name}": the moment ended before the measuring did, and nothing matches ${state.holds}`);
    e.ended = true;
    throw e;
  } finally {
    if (clocked.has(page)) await page.context().close();
  }
}

/* What to tell a person when a state could not be measured, by the way it
 * failed. Six checks print it, so it is said once, here. */
export function advice(e) {
  if (e.unreached) return [
    'A state in scripts/lib/reachable.mjs no longer reaches anything.',
    'Fix the selector or retire the state; do not leave it unreached.',
  ];
  if (e.ended) return [
    'A state in scripts/lib/reachable.mjs is a moment, and it did not hold while',
    'this check measured it, so what got measured was something else. Moments',
    'are held by stopping the page\'s clock (stage() and reach() in that file);',
    'one that still ends is ended by something that clock does not stop.',
  ];
  return [];
}

/* Wait out whatever the press started. The same question resting.mjs asks of a
 * whole page after load, asked again after each press: a colour measured on
 * its way to the answer is not the answer, and which one gets recorded would
 * otherwise depend on how fast the machine is.
 *
 * Capped from here rather than by a timer in the page, because on a held
 * page that timer would never fire, and an animation that never finishes
 * would then hold the run forever. A wait the cap abandons is rejected
 * when the page navigates away; nothing is listening for it by then. */
export async function settle(page) {
  const finished = page.evaluate(async () => {
    const timing = (a) => (a.effect && a.effect.getTiming ? a.effect.getTiming() : null);
    const endless = (a) => { const t = timing(a); return !t || t.iterations === Infinity; };
    /* A floor of 100ms and two frames before asking. A press is often
       answered a beat later rather than at once: a press that scrolls the
       page hands the move to an IntersectionObserver, whose callback runs in
       a later frame, and After Send's live region empties and refills 30ms
       after a press (lab/wren.js, announce()). Asked at once, the page has
       nothing animating yet and the wait returns before the page has
       answered, so a slip and five announcements came and went across runs
       of the same tree. On a held page neither fires; the cap below ends it. */
    await new Promise((r) => setTimeout(r, 100));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await Promise.allSettled(document.getAnimations().filter((a) => !endless(a)).map((a) => a.finished));
  });
  finished.catch(() => {});
  await Promise.race([finished, sleep(1200)]);
}
