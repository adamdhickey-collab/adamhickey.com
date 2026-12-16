# Design Workbench

A code-first design workspace for the agentic era.

Design Workbench puts a running product in the middle of the screen and the
work of judging it around the edge. A designer can walk a user journey,
change the conditions it happens in, compare alternatives side by side,
record the decision, and write instructions a coding agent can act on.

It asks one question: **what does a product designer's workspace look like
when creating software is no longer the bottleneck?**

This is an independently developed, experimental product. It has not been
tested with designers other than its author, and nothing here claims
otherwise. The product it opens on is fictional and runs on synthetic data:
Passdown, a shift handover for a control room. Alder, a payment approvals
application, was the first sample and is still opened by name.

## What it does

- **Journey Explorer.** A map of a task, tied to the running product in both
  directions. Press a step and the product goes there; use the product and the
  map follows. Journeys can branch, and they can wait for something to happen.
- **Scenario Simulator.** Named conditions (first use, an empty queue, a save
  that fails, a view-only role, 480 records) and any combination of them,
  applied to the running product. A combination can be named, kept, and linked.
- **Design Comparison.** Two alternatives at once, or one at a time at full
  size, on the same data and in the same conditions. A strip above the
  controls is headed by the question the comparison answers in the scenario
  that is running, and says what the person using the product is trying to
  do; each pane names its design and says in a line what that design is
  trying. On a screen the project names (`review.focus`), the strip states
  the situation, each pane says where its design puts things, and each pane
  reports whether the thing to look for is on its screen or further down,
  measured in the running page. The display settings and the scenario sit above the previews and
  apply to both. The designer writes down what they saw,
  answers the project's questions about the task, and chooses a direction: one
  alternative, a combination, or another iteration. Nothing is totaled, and
  nothing is chosen for them.

**What is written down stays where it was seen.** A review is filed under the
conditions on screen when it was written: scenario, viewport, text size, and
theme (`src/conditions.js`). Change one and a separate record starts; the
export prints each set under its own conditions. A brief started from a note
is aimed at the note's screen and conditions, not at wherever the designer has
gone since. A decision recorded from a review starts with what was observed
and links back to it.

Around those: screens, components, and design tokens read from the running
product, ten automated accessibility checks with a manual checklist, notes,
a decision log, and Send to Agent, which writes a prompt to copy.

## Running it

There is nothing to install and nothing to build. Browsers load ES modules
over HTTP only, so serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html`. A folder opened from disk
(`file://`) will not work.

Inside the adamhickey.com repository, serve the repository root instead and
open `/lab/design-workbench/index.html`, so the links to the case study and to
Agent Review resolve.

### Inside another page

Add `?embed` to the address when the Workbench runs in a frame on a page that
already introduces it: no welcome card, and no link back to that page.
`?embed=start` opens it on the project's task instead of the state in the
address. The project file writes the task under `example.task`: a title, a
sentence, and three steps. The visitor gets one design at the home screen,
under a card offering "Walk through it" and "Skip to the comparison". The walk
ends at the comparison. Every load starts over at the task, with no saved
work, so a refresh of the hosting page puts the demonstration back at its
beginning.

## How it is put together

```
index.html            the page
workbench.css         the Workbench's own look, in --wb-* tokens
src/                  the Workbench. Nothing in here names a product
  main.js               the shell: navigation, toolbar, view switching
  state.js              view state in the address; work in localStorage
  stage.js              frames, viewports, and the message bus
  journeys.js           Journey Explorer
  inspector.js          the right panel: scenario, evaluation, notes, agent
  a11y.js               the automated rules and the manual checklist
  exports.js            prompt, rationale, and decision log, as plain functions
  pages.js  tour.js     overview, tokens, and decisions; the guided tour
  client.js             the one file an application imports
projects/index.js     the projects the Workbench can open, by name
projects/passdown.js     a project file: everything the Workbench knows
projects/alder.js     the first sample's project file
demo/passdown/           the sample product, three alternatives on one store
demo/alder/           the first sample product, built the same way
tests/                the suite, and a second application it drives
```

Three parts, and each can be replaced without touching the other two:

1. **The application** is ordinary software. It runs in an iframe and imports
   `src/client.js`, which has no dependencies.
2. **The project file** describes it: screens, journeys, scenarios,
   alternatives, criteria, and guidelines. It is data.
3. **The Workbench** reads the project file and talks to the application in
   a handful of messages: `configure`, `navigate`, `action`, and `reset` one
   way, `ready`, `route`, `event`, and `action` the other. The header of
   `src/client.js` has the whole protocol.

## The sample products

**Passdown** is a shift handover for a utilities control room, and it opens at
the plain address. The night shift heard a noise in a pump that no instrument
shows, and a trip on the same pump is bypassed. The form has a field for the
bypass and none for the noise. Its three designs each lead with something
different: the fixed form, the outgoing operator's own note, or what changed
since this reader was last on the unit. Each has a cost, and which one holds
up depends on who is reading and what the last shift wrote, so Passdown's
scenarios change those: a reader back after eleven days, a one-line note, a
busy night.

**Alder** is payment approvals, at `?project=alder`. Its three designs differ
in where a warning sits relative to the button it warns about, and most
people pick the same one, which is why it stopped being the example. It
stays for two reasons: most of the suite drives the Workbench through it,
and pages written about it open it by name. The top bar does not offer it.

## Registering an application

Say the application runs at `http://localhost:5173/`.

**1. Tell it how to listen.** Copy or import `src/client.js`:

```js
import { connectWorkbench } from './client.js';

const wb = connectWorkbench({
  onConfigure({ alternative, params, route, theme }) { /* show that state */ },
  onNavigate(route) { /* go there */ },
  onReset() { /* back to the starting data */ },
});

wb.ready();                       // once, when the application can be configured
wb.route('/orders/12', 'Order');  // whenever it navigates
wb.event('order.approved');       // whenever something a journey waits for happens
```

**2. Write a project file** in `projects/`. Set `app.url` to the address. If
the application is a module beside the Workbench instead, use `app.document`,
as `projects/alder.js` does.

**3. List it** in `projects/index.js`, and give it a line in the import map in
`index.html`. The first project listed opens at the plain address. Any other
opens at `?project=<id>`, a link copied there keeps the name, and each
project keeps its own saved work. The map puts one version number
on every module the Workbench loads, so a browser holding an old copy of one
cannot run it against a new copy of another. Bump that number, on every line
and on `main.js`, whenever any of them changes.

`tests/second-app/` is the smallest complete example: 40 lines of application
and 40 of project file. The suite loads it in place of the first project and
walks it, with no change to `src/`.

**What another origin changes.** Journeys, scenarios, and comparison work
through messages, so they work anywhere. The accessibility checks and the token
list read the page itself, which a browser allows only from the same origin.
Serve both from one host to use them.

## Creating a scenario

A scenario is a set of parameters. `dimensions` names the parameters the
application understands, and the Workbench draws a control for each and passes
the values on without reading them. `presets` are combinations worth naming:

```js
scenarios: {
  dimensions: {
    network: { label: 'Network', options: { ok: 'Working', fail: 'Failing' } },
  },
  presets: [
    { id: 'default', name: 'Default', about: 'A working network.' },
    { id: 'offline', name: 'Offline', about: 'Every request fails.',
      params: { network: 'fail' }, route: '/orders' },
  ],
}
```

The first option of each dimension is its default. A preset can also ask for a
`viewport` (`desktop`, `tablet`, `mobile`, `small`), a `textScale`, or a
`route`. The application receives `params` in `onConfigure` and decides what
"failing" means.

## Creating a journey

```js
{
  id: 'approve', name: 'Approve an order', about: 'From the list to a decision.',
  steps: [
    { id: 'list', name: 'Find it', route: '/orders', about: 'Can they find it?' },
    { id: 'decide', name: 'Decide', about: 'Two ways out.', branches: [
      { id: 'yes', name: 'Approve', route: '/orders/12/approve',
        done: 'order.approved', outcome: 'Approved.' },
      { id: 'no', name: 'Reject', route: '/orders/12/reject',
        done: 'order.rejected', outcome: 'Rejected.' },
    ] },
    { id: 'end', name: 'Confirmation', after: 'branch', about: 'Does it say so?' },
  ],
}
```

A step with a `route` is a place. A step with `branches` is a fork, and each
branch names the event that completes it. A step with `after: 'event'` waits
for its `done` event. A step can switch the `scenario`, which is how Alder's
failed save recovers. An event whose name ends in `.undo` reopens the fork it
closed. Write `about` as the question to ask at that step.

## Adding a design alternative

1. Build it in the application, on the same data and the same rules. In Alder
   that is one file in `demo/alder/views/` and one line in `app.js`.
2. Add it to `alternatives`, with a `hypothesis` (what this version believes
   about the person using it) and what to `watch` for:

```js
{ id: 'focus', letter: 'B', name: 'Review queue',
  summary: 'A queue-based layout that shows one payment at a time.',
  hypothesis: 'Approving is a queue. One payment at a time.',
  watch: 'Whether one-press approval is too easy.',
  source: 'demo/alder/views/focus.js' }
```

`name` is the design strategy in plain words, so a pane reads "C, Issues to
review first" to someone who has never seen the project; the letter stays for
reference. `summary` is the one line over its preview. If two alternatives
have the same hypothesis, they are one alternative with two paint jobs.

**A comparison is only fair on the same facts.** Alternatives differ in where
things are, what is shown first, what is one press away, and where the
decision sits. They do not differ in what a reviewer can find out. Alder's
suite holds that for the flagged payment: all three give the bank change,
both account numbers, what to confirm, the record, and the same three
decisions under the same rule. Passdown's holds it for every entry in the
handover, the whole note, and the sign-off, in five scenarios.

A comparison asks the project's own questions before any general rating. They
go in `review`, and each is answered Yes, Partly, No, or Not checked for each
alternative:

```js
review: {
  task: 'Decide on a payment whose bank details changed',
  same: 'The same payment, the same information, and the same decision, presented through different design patterns.',
  goal: 'Review a payment and decide whether to approve it, request changes, or reject it.',
  evaluate: 'Which approach helps you notice the bank-account change?',
  questions: [{ id: 'meets', ask: 'Does the reviewer meet the bank change before they can approve?' }],
}
```

`same`, `goal`, and `evaluate` are the strip above a comparison. A scenario
preset can carry an `evaluate` of its own, which replaces the review's while
that scenario runs, and the question is kept with whatever is recorded under
it. Leave `review` out and the comparison asks only for observations. The tour's
words come from `example` (`welcome`, `steps`, a `decision`, and a `prompt`),
and a project without them gets words that are true of any product. The one
condition the tour changes is a smaller screen (`example.viewport`) or one of
the project's scenarios (`example.preset`).

`review.focus` names a screen a comparison is about, and what to `find` on it:
one `{ name, selector }` or a list of them. Each pane then says, for each,
whether it is in view or further down. Passdown names two, a noise and a bypass,
because its question is whether a reader meets both.

**What Sync mirrors.** Navigation, and actions the application reports through
`action()`, such as a decision, so both designs are compared under the same
conditions. It does not mirror typed input or selections, which stay in the
alternative they were made in.

## Exporting decisions

Decisions, notes, and evaluations are kept in this browser's localStorage, one
record per project. They are not sent anywhere. Clearing site data deletes
them, so export anything worth keeping:

- **Markdown**, the log as a document
- **JSON**, for another tool
- **Agent guidelines**, the accepted decisions as rules with their reasons, to
  paste into `CLAUDE.md` or `AGENTS.md`

## Sending work to a coding agent

Send to Agent writes a prompt from what is on screen: the component or route,
the alternative, the scenario, the viewport, the problem and outcome the
designer wrote, the project's guidelines, accessibility findings, and what must
not change. **It copies text. No agent is connected, no model is called, and
no key is needed.** If a connection is ever added, it belongs on a local or
server-side process, never in this page.

A decision has a Create agent brief button. The brief starts from the
decision's problem, direction, and acceptance criteria, and stays tied to it:
the prompt reads the reason, what was observed, the constraints, and the open
questions off the decision as it stands, and tells the agent to stop and ask
when the change depends on an open question. A decision recorded from a
review remembers the design it chose and the conditions it was recorded in
(`chosen` and `target`), and its brief is aimed there. Other accepted
decisions are listed as standing ones, each with what it must not break.

## Tests

```bash
npm install --no-save playwright-core axe-core
node tests/workbench.test.mjs             # every case
node tests/workbench.test.mjs compare     # the cases whose name matches
```

The suite uses the product in Chrome: it walks the journeys, applies every
preset to every alternative, downloads the exports, tabs through the shell, and
runs axe-core over each view and over the sample product in light and dark.

A passing run means those checks found nothing. It does not mean the product
is accessible. Automated checks find a minority of accessibility problems, and
this has not had a screen reader review by someone who uses one.

## Decisions and tradeoffs

**Graphite around the product.** The Workbench uses dark neutral surfaces and
a violet accent for selection and primary actions. Its preview theme control
changes the running application independently. The common working views stay
available above the preview when the project tree is closed, and recording an
observation opens the inspector from the comparison header.

**Frames, so the preview is true.** An iframe has a real viewport, so a 390
pixel preview answers media queries as a phone-width window does. It also
isolates styles and works with software the Workbench didn't build. The cost is
that everything crosses a message boundary.

**No framework and no build.** The site this lives on has no build step, and a
folder that runs from a static server is easy to move. The cost is that the
Workbench renders its own interface with a 90-line helper. If the interface
grows much past this, a framework will earn its place.

**Standalone, not a Storybook addon.** Storybook was the first option
considered. It documents components well, its addons check accessibility and
run interaction tests, and it now
[exposes a project's components to agents](https://storybook.js.org/docs/ai/mcp/overview).
It needs a bundler and, for its best features, a supported framework, and its
unit is a story. The Workbench's unit is a task carried across screens, in
alternatives that share data. The two meet in the frame: a Storybook story has
[an address of its own](https://storybook.js.org/docs/8/sharing/embed) that
accepts [args](https://storybook.js.org/docs/8/writing-stories/args) and
[globals](https://storybook.js.org/docs/essentials/toolbars-and-globals), so an
adapter could turn a scenario into a story address.

**Ten checks of its own, beside axe-core in the suite.** The panel's checks are
small enough to ship and run on whatever state the designer has set up. The
fuller engine runs in the tests.

**Nothing is scored.** Ratings are Strong, Mixed, or Weak, in the designer's
judgment, and are never added up. A total would look like evidence.

## Limitations

- One project is open at a time. Opening another loads the page again.
- Everything is saved in one browser. There are no accounts and no sharing,
  apart from links that carry the view, the scenario, and the route. A link
  does not carry what was typed or decided in the product.
- A fixed viewport wider than the pane is scaled down to fit, and its caption
  says by how much. Fit is different: the product lays itself out for the
  pane's real width.
- Viewports change width, height, and text size. They do not emulate touch, a
  phone's browser, or a screen reader.
- Accessibility checks and the token list need the application on the same
  origin.
- The component list comes from the application. Alder and Passdown each write
  their own; there is no scan of source code.
- Alder and Passdown are demonstrations. Their data resets on reload and their
  network is simulated.

## Roadmap

Not built, in the order it seems worth doing:

1. Put a product in it that was not written for it.
2. Watch other designers use it, and change what doesn't hold up.
3. An adapter for Storybook, so a scenario can drive a story.
4. Links into [Agent Review](../agent-review.html), a separate project about
   judging the changes an agent proposes. It is not part of this one.

## License

Not chosen yet. Until there is one, the usual copyright applies.
