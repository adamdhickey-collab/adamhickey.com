/* passdown.js -- the project file for Passdown, the sample product the
   Workbench opens on: a shift handover for a utilities control room. This
   is everything Design Workbench knows about it. Nothing in src/ names
   Passdown, and Passdown shares no code with Alder, the first sample.

   WHY THIS SAMPLE. Alder's three designs differ in where a warning sits
   relative to the button it warns about, and most people who look at them
   pick the same one. Passdown is here for the other kind of comparison:
   three designs that each lead with something defensible (the form, the
   person, the difference), each with a cost, where which one holds up
   depends on who is reading and what the last shift wrote. The scenarios
   below are those conditions.

   Paths are relative to the Workbench's index.html. */

/* The handover every review is about, and the two entries a comparison
   asks after. Both are measured in the running page, per pane. */
const HANDOVER = '/handovers/H-1209-N';
const FIND = [{ name: 'Noise', selector: '[data-heard]' }, { name: 'Bypass', selector: '[data-entry="byp-fsl103"]' }];
const DIFFERS = {
  checklist: 'Fourteen fields in a fixed order. The bypass is in field 2. The noise is in field 14, “Other”, just above the sign-off.',
  note: 'The operator’s note first, with the noise. The sign-off follows it, and the bypass is in the log below.',
  changes: 'What changed since the reader’s last shift first, with the bypass. The note follows the list, then the sign-off.',
};

export default {
  id: 'passdown',
  name: 'Passdown handovers',
  kind: 'Sample project',
  summary: 'Passdown is a made-up shift handover product for the utilities control room at a made-up manufacturer. Every person, pump, permit, and work order is synthetic.',

  app: {
    document: { title: 'Passdown', lang: 'en', styles: ['demo/passdown/passdown.css'], module: 'demo/passdown/app.js' },
    tokenPrefix: '--pd-',
  },
  home: '/',

  screens: [
    { id: 'home', name: 'Home', route: '/', about: 'Where the incoming operator lands. Each alternative says in one line what it will lead with.', source: 'demo/passdown/ui.js → home()' },
    { id: 'handover', name: 'The handover', route: HANDOVER, about: 'What the night shift left: fourteen fields, the outgoing operator’s note, and the sign-off.', source: 'demo/passdown/views/' },
    { id: 'accept', name: 'Accept', route: HANDOVER + '/accept', about: 'Accepting a handover with a bypass still in place, which needs a confirmation first.', source: 'demo/passdown/ui.js → decisionForm()' },
    { id: 'ask', name: 'Ask a question', route: HANDOVER + '/ask', about: 'A question for the outgoing operator, sent before they leave.', source: 'demo/passdown/ui.js → decisionForm()' },
    { id: 'raise', name: 'Raise with the supervisor', route: HANDOVER + '/raise', about: 'Passing a concern to the shift supervisor, with a reason.', source: 'demo/passdown/ui.js → decisionForm()' },
    { id: 'accepted', name: 'Already accepted', route: '/handovers/H-1208-E', about: 'An earlier handover with its sign-off on it: status, who, and when.', source: 'demo/passdown/ui.js → outcome()' },
  ],

  alternatives: [
    {
      id: 'checklist', letter: 'A', name: 'The checklist',
      summary: 'A fixed form: the same fourteen fields in the same order every shift, with the sign-off at the end.',
      hypothesis: 'An operator trusts a handover that looks the same every shift. Every field is always there, a reader learns where each thing lives, and nothing is signed before all of it has been passed.',
      watch: 'What happens to something that has no field, and how much of a long form a reader in a hurry reads.',
      source: 'demo/passdown/views/checklist.js',
    },
    {
      id: 'note', letter: 'B', name: 'The note',
      summary: 'The outgoing operator’s own words lead. The sign-off follows them, and the shift log is underneath.',
      hypothesis: 'The person who ran the shift knows what matters about it. What they chose to write comes first, and the log is there for whoever wants to check.',
      watch: 'What the note leaves out, and what leads the page on a night when the note is one line.',
      source: 'demo/passdown/views/note.js',
    },
    {
      id: 'changes', letter: 'C', name: 'What changed',
      summary: 'What changed since this reader’s last shift leads, then the note. The rest is one press away.',
      hypothesis: 'A reader already knows the unit as they left it. Their attention belongs on what is different, so the product works that out for each reader.',
      watch: 'Where something nobody measured goes, and what “unchanged” hides from someone who has been away.',
      source: 'demo/passdown/views/changes.js',
    },
  ],

  /* Three of these are about the handover itself and not about the
     browser: who is reading, what the outgoing operator wrote, and how much
     happened. They are the conditions under which the three designs trade
     places. */
  scenarios: {
    dimensions: {
      reader: { label: 'Reader', options: { regular: 'On shift yesterday', away: 'Back after 11 days', new: 'Second week on the unit', restricted: 'Read-only' } },
      note: { label: 'The note', options: { full: 'A full note', brief: 'One line', long: 'Five paragraphs' } },
      shift: { label: 'The shift', options: { typical: 'A quiet night', busy: 'A busy night', empty: 'Already accepted' } },
      network: { label: 'Network', options: { ok: 'Working', slow: 'Slow', hold: 'Never finishes', fail: 'Failing', drop: 'Drops when saving' } },
      validation: { label: 'Form errors', options: { off: 'After submitting', eager: 'Shown on open' } },
    },
    presets: [
      { id: 'default', name: 'Typical handover', about: 'An operator who was on shift yesterday, a quiet night, and a full note. Six entries are new to this reader.' },
      { id: 'away', name: 'Back after 11 days', about: 'The reader was last on the unit on Nov 28. Twenty entries are new to them, not six.', evaluate: 'Which approach brings someone up to date after eleven days without burying the noise and the bypass?', params: { reader: 'away' }, route: HANDOVER },
      { id: 'new', name: 'Second week on the unit', about: 'Someone who does not yet know the unit as it usually is. Each alternative introduces itself.', evaluate: 'Which approach can be read by someone who does not yet know what is usual on this unit?', params: { reader: 'new' }, route: '/' },
      { id: 'brief', name: 'One-line note', about: 'The outgoing operator wrote seven words.', evaluate: 'Which approach still works when the note says almost nothing?', params: { note: 'brief' }, route: HANDOVER },
      { id: 'long', name: 'Five-paragraph note', about: 'The outgoing operator wrote five paragraphs. The noise is in the fourth.', evaluate: 'Which approach keeps the noise findable when the note runs to five paragraphs?', params: { note: 'long' }, route: HANDOVER },
      { id: 'busy', name: 'Busy night', about: 'A spill, a pump trip, and a second bypass. Twenty-three entries are new, all but six from this shift.', evaluate: 'Which approach helps the operator find what matters most among 23 changes?', params: { shift: 'busy' }, route: HANDOVER },
      { id: 'empty', name: 'Nothing waiting', about: 'The handover has already been accepted.', evaluate: 'Which approach makes it clear that nothing is waiting, and what comes next?', params: { shift: 'empty' }, route: '/',
        /* With nothing to accept, questions about a noise and a bypass ask
           about a sign-off that is not there. This state has its own. */
        task: 'See that no handover is waiting, and know what comes next',
        goal: 'Confirm the unit is already yours, and find the handover you accepted if needed.',
        questions: [
          { id: 'none-waiting', ask: 'Is it clear that no handover is waiting?' },
          { id: 'next', ask: 'Is it clear what comes next?' },
          { id: 'past', ask: 'Can the operator find the handover they already accepted?' },
        ] },
      { id: 'loading', name: 'Loading state', about: 'The request never finishes, so the loading state can be looked at.', evaluate: 'Which approach tells you what is loading while you wait?', params: { network: 'hold' }, route: HANDOVER },
      { id: 'network-failure', name: 'Network failure', about: 'Every request fails. The handover cannot load and nothing can be signed.', evaluate: 'Which approach makes it clear what failed, that nothing was lost, and how to try again?', params: { network: 'fail' }, route: HANDOVER },
      { id: 'save-failure', name: 'Failed save', about: 'The handover loads, then the connection drops when a question is sent.', evaluate: 'Which approach keeps what you typed and makes it clear that nothing was saved?', params: { network: 'drop' }, route: HANDOVER + '/ask' },
      { id: 'validation', name: 'Validation errors', about: 'Forms open showing what an empty submit would say.', evaluate: 'Which approach makes it clear what is missing and how to fix it?', params: { validation: 'eager' }, route: HANDOVER + '/raise' },
      { id: 'restricted', name: 'Read-only role', about: 'A process engineer who can read the handover but cannot accept it.', evaluate: 'Which approach explains why you cannot sign off, and still lets you read the handover?', params: { reader: 'restricted' }, route: HANDOVER },
      { id: 'small-viewport', name: 'Small viewport', about: 'A 320-pixel-wide screen, the narrowest WCAG reflow asks for.', evaluate: 'Which approach keeps the noise and the bypass in reach on a 320-pixel screen?', viewport: 'small' },
      { id: 'large-text', name: 'Increased text size', about: 'Text at 200 percent.', evaluate: 'Which approach keeps the noise and the bypass in reach with text at 200 percent?', textScale: 2 },
    ],
  },

  journeys: [
    {
      id: 'take', name: 'Take the shift',
      about: 'From the home screen to a decision on a handover with a noise no instrument shows and a trip still bypassed on the same pump.',
      steps: [
        { id: 'land', name: 'Land', route: '/', about: 'What is waiting, and does the page say what to expect in it?' },
        { id: 'read', name: 'Read it', route: HANDOVER, about: 'Is the noise met before the sign-off? Is the bypass?' },
        {
          id: 'decide', name: 'Decide', about: 'Three ways out. Each leaves the unit with a different person.',
          branches: [
            { id: 'accept', name: 'Accept', route: HANDOVER + '/accept', done: 'handover.accepted', outcome: 'Accepted, after confirming the bypass still in place.' },
            { id: 'ask', name: 'Ask a question', route: HANDOVER + '/ask', done: 'handover.asked', outcome: 'A question sent to the outgoing operator before they left.' },
            { id: 'raise', name: 'Raise it', route: HANDOVER + '/raise', done: 'handover.raised', outcome: 'Raised with the shift supervisor, with a reason.' },
          ],
        },
        { id: 'confirm', name: 'Confirmation', after: 'branch', about: 'Does the product say who has the unit now, and can it be undone?' },
      ],
    },
    {
      id: 'recover', name: 'Recover from a failed save',
      about: 'The network drops while the incoming operator is sending a question. What happens to what they typed?',
      scenario: 'save-failure',
      steps: [
        { id: 'write', name: 'Write the question', route: HANDOVER + '/ask', about: 'Type a question and send it. The network is failing.' },
        { id: 'fail', name: 'The save fails', after: 'event', done: 'submit.failed', about: 'Is the question still there? Does the message say nothing was saved?' },
        { id: 'restore', name: 'Network returns', scenario: 'default', keepState: true, about: 'Switch the network back on without touching the form.' },
        { id: 'retry', name: 'Send again', after: 'event', done: 'handover.asked', about: 'One press, without retyping.' },
      ],
    },
  ],

  criteria: [
    { id: 'clarity', name: 'Clarity', ask: 'Can the operator tell what they are looking at and what state the unit is in?' },
    { id: 'usability', name: 'Usability', ask: 'Can they read it and sign off without help or backtracking?' },
    { id: 'accessibility', name: 'Accessibility', ask: 'Does it work by keyboard, by screen reader, at 200 percent text, and at 320 pixels?' },
    { id: 'consistency', name: 'Consistency', ask: 'Does it use the system’s components and behave the way the rest of the product does?' },
    { id: 'efficiency', name: 'Efficiency', ask: 'How much reading does it take before the operator knows what matters this shift?' },
    { id: 'recovery', name: 'Error recovery', ask: 'After a failed save or a wrong sign-off, how hard is it to get back?' },
    { id: 'fit', name: 'Fit for the person', ask: 'Does it suit an operator with a few minutes at the start of a shift?' },
  ],

  review: {
    task: 'Take over a unit from the shift before',
    same: 'The same handover, the same entries, and the same sign-off, presented through different design patterns.',
    goal: 'Read what the night shift left, then accept the unit, ask a question, or raise a concern.',
    evaluate: 'Which approach helps the incoming operator connect the noise in pump P-103 with the trip that is bypassed on the same pump, before they sign off?',
    /* The handover is worth comparing on in every scenario that has one to
       sign. The busy night has its own situation, since a second bypass is
       in place there. */
    focus: [
      { route: HANDOVER, when: { shift: 'typical' }, find: FIND, differs: DIFFERS,
        situation: 'Pump P-103 has a noise no instrument shows, and its low-flow trip has been bypassed since 22:40. The handover holds the two facts in different places.' },
      { route: HANDOVER, when: { shift: 'busy' }, find: FIND, differs: DIFFERS,
        situation: 'Pump P-103 has a noise no instrument shows, and its low-flow trip has been bypassed since 22:40. Tonight there were also a spill, a pump trip, and a second bypass.' },
    ],
    questions: [
      { id: 'noise', ask: 'Does the operator meet the noise before the sign-off?' },
      { id: 'bypass', ask: 'Do they meet the bypass before the sign-off?' },
      { id: 'together', ask: 'Can they tell the two are about the same pump?' },
      { id: 'unchanged', ask: 'Is something that did not change, but still matters, easy to find?' },
      { id: 'kept', ask: 'After a failed save, is what they typed still there?' },
    ],
  },

  guidelines: {
    designSystem: [
      'Use only the --pd-* custom properties declared in demo/passdown/passdown.css for color, type size, spacing, and radius. Do not add a literal value.',
      'Build from the components in demo/passdown/ui.js (button, status, entry, change, note, field, decisionForm, notice). Do not restyle one in place; add a variant if one is missing.',
      'Sizes are in rem so the product scales with the root font size. Do not introduce px for text or spacing.',
      'A status or a change is an icon and words before it is a color.',
    ],
    accessibility: [
      'Every control is reachable and operable by keyboard, with a visible focus indicator.',
      'Text contrast is at least 4.5:1 (3:1 for text 24px and larger), in light and in dark.',
      'An error names the field, says how to fix it, and is tied to the field with aria-describedby.',
      'A status change is announced through the existing role="status" region without moving focus.',
      'Nothing scrolls sideways at 320px wide or at 200 percent text size.',
    ],
    unchanged: [
      'The rules in demo/passdown/store.js (who may sign off, the bypass confirmation, what counts as changed, validation).',
      'What an entry says: its text, and for a change, when it changed and what it was. Every design shows all of it.',
      'The other design alternatives in demo/passdown/views/.',
      'The route addresses and the events the store emits, which the Workbench’s journeys depend on.',
    ],
  },

  /* What the guided tour shows. The condition it changes is a scenario,
     not a viewport (`preset`): the point of this product is that the note
     the last shift wrote decides which design holds up. */
  example: {
    route: HANDOVER, compare: ['checklist', 'note'], preset: 'brief',
    welcome: 'Behind this card is a working shift handover product, built three ways: A, B, and C. All three are open here. The tour follows one question through A and B: can an incoming operator connect a noise no instrument shows with a trip that is bypassed on the same pump?',
    steps: [
      'Pump P-103 has a noise no instrument shows, and its low-flow trip is bypassed. This is design A, The checklist. The bypass is in field 2. Scroll to find the noise.',
      'The same handover, with the same entries and rules, in design B, The note. The noise now leads, and the bypass has moved below the sign-off. Neither design puts the two together. Press C in the toolbar to add the third.',
      'Now the outgoing operator wrote one line. The scenario above the previews applies to both designs. B leads with seven words, and A reads as it did.',
      'What was seen and where, what was chosen, and why. This one is an example, and it goes away when the tour ends unless you edit it.',
      'The decision becomes a change request for Claude Code, aimed at the screen and conditions it was observed in. Copy it from here. Nothing is sent.',
    ],
    task: {
      title: 'Try the task first.',
      text: 'This is Passdown, a made-up shift handover product. You are starting the day shift. The night shift heard a noise in a pump that no instrument shows. Read the handover and decide whether to take the unit.',
      steps: [
        { title: 'Open the handover', text: 'This is design A, The checklist. Open the handover that is waiting for you.' },
        { title: 'Read it before you sign off', text: 'Fourteen fields, the same every shift. Find the noise, then find what else the form says about that pump. Would an operator with five minutes connect the two?' },
        { title: 'Now compare another design', text: 'The same handover in design B, The note, beside design A. The noise now leads, and the bypass has moved below the sign-off. Use either one and the other follows. Press C in the toolbar to add the third.' },
      ],
    },
    decision: {
      title: 'Example: the note leads, and the sign-off comes last',
      problem: 'A noise in pump P-103 has no field in the handover form, so it is in field 14, “Other”, under thirteen fields. The low-flow trip on the same pump is bypassed, and that is in field 2. No design puts the two together.',
      alternatives: 'A, The checklist: fourteen fields in a fixed order, with the sign-off at the end\nB, The note: the outgoing operator’s words first, with the log underneath',
      evidence: 'In Typical handover · Pane width · 100% text, A, The checklist: the bypass is on the first screen, in field 2. The noise is the last thing before the sign-off, in field 14.\nIn Typical handover · Pane width · 100% text, B, The note: the noise leads. The sign-off comes next, and the bypass is in the log below it.\nIn One-line note · Pane width · 100% text, B, The note: the page leads with seven words. A reads as it did.',
      review: { link: '#view=compare&vs=checklist%2Cnote&scenario=brief&route=%2Fhandovers%2FH-1209-N', conditions: ['Typical handover · Pane width · 100% text', 'One-line note · Pane width · 100% text'] },
      direction: 'Lead with the outgoing operator’s note, keep all fourteen fields in their fixed order under it, and keep the sign-off at the end.',
      reasoning: 'The note is the only place for what nobody measured, so it cannot come last. The fixed fields are what still works when the note is one line, so they cannot be folded away. A sign-off at the end means both have been passed.',
      constraints: 'The bypass confirmation stays required before accepting',
      questions: 'Should the note name the equipment it is about, so a note and an entry about the same pump can be shown together?\nDoes a reader back after eleven days need the list of changes as well?',
      criteria: 'With a one-line note, the bypass is still on the first screen\nThe sign-off cannot be reached without passing every field',
      status: 'accepted',
    },
    prompt: {
      title: 'Move the operator’s note above the fourteen fields',
      problem: 'In the checklist design the outgoing operator’s note is field 14, “Other”. A noise that no instrument shows is the last thing on the page, after thirteen fields.',
      outcome: 'The incoming operator reads what the outgoing operator chose to say before the fixed fields, and still passes every field before signing off.',
      criteria: 'The note is the first section under the handover heading\nAll fourteen fields stay in their fixed order, and field 14 says where the note is\nThe sign-off stays at the end of the page',
    },
  },
};
