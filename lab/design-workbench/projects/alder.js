/* alder.js -- the project file. This is everything Design Workbench knows
   about the application it is showing: where it loads from, which screens,
   journeys, scenarios, and alternatives it has, how it should be judged,
   and what a coding agent must respect when changing it.

   To put your own application in the Workbench, write a file like this one
   and import it in src/main.js. Nothing in src/ names Alder.

   Paths are relative to the Workbench's index.html. */

export default {
  id: 'alder',
  name: 'Alder approvals',
  kind: 'Sample project',
  summary: 'Alder is a made-up payment approvals product for a made-up manufacturer. Every vendor, person, and amount is synthetic.',

  /* How the application gets into a frame. `document` builds a page around
     a module and its stylesheets, which suits an application that lives
     beside the Workbench. An application that is already served somewhere
     uses `url: 'http://localhost:5173/'` instead. */
  app: {
    document: { title: 'Alder', lang: 'en', styles: ['demo/alder/alder.css'], module: 'demo/alder/app.js' },
    tokenPrefix: '--al-',
  },
  home: '/',

  screens: [
    { id: 'home', name: 'Home', route: '/', about: 'Where a reviewer lands. Each alternative answers “what is waiting for me?” differently.', source: 'demo/alder/views/' },
    { id: 'list', name: 'Payment list', route: '/payments', about: 'Every payment, filtered by what state it is in.', source: 'demo/alder/ui.js → table()' },
    { id: 'detail', name: 'Payment details', route: '/payments/PAY-2041', about: 'One payment, with the exceptions on it and the three decisions.', source: 'demo/alder/views/' },
    { id: 'approve', name: 'Approve', route: '/payments/PAY-2041/approve', about: 'Approval of a payment whose bank details changed, which needs a confirmation first.', source: 'demo/alder/ui.js → decisionForm()' },
    { id: 'changes', name: 'Request changes', route: '/payments/PAY-2046/request-changes', about: 'Sending a payment back to its submitter with a note.', source: 'demo/alder/ui.js → decisionForm()' },
    { id: 'reject', name: 'Reject', route: '/payments/PAY-2042/reject', about: 'Rejecting a possible duplicate, with a reason.', source: 'demo/alder/ui.js → decisionForm()' },
    { id: 'escalate', name: 'Over the limit', route: '/payments/PAY-2043/approve', about: 'A payment above the reviewer’s limit. Approving it sends it to the controller.', source: 'demo/alder/store.js → can()' },
    { id: 'decided', name: 'Already decided', route: '/payments/PAY-2036', about: 'A payment with a decision on it: status, who, when, and the note.', source: 'demo/alder/ui.js → outcome()' },
  ],

  /* An alternative keeps its letter for reference. `name` says the design
     strategy in plain words, `summary` is the one line over its preview, and
     `hypothesis` is what it believes about the person using it. */
  alternatives: [
    {
      id: 'classic', letter: 'A', name: 'Payment details first',
      summary: 'A conventional record-based layout that gives the reviewer a complete view of the payment.',
      hypothesis: 'A reviewer trusts a payment they can see all of. Every field has a place, the list is a table, and a decision is a dialog over the full record.',
      watch: 'How long it takes to notice the bank details changed, and what the dialog hides while it is open.',
      source: 'demo/alder/views/classic.js',
    },
    {
      id: 'focus', letter: 'B', name: 'Review queue',
      summary: 'A queue the reviewer works through. Payments open one at a time, with only what the decision needs, and the next one opens after each decision.',
      hypothesis: 'Approving is a queue. One payment at a time, the decisions in the same place every time, a routine approval in one press, and the next payment arrives by itself.',
      watch: 'Whether one-press approval is too easy on a payment that deserved a second look.',
      source: 'demo/alder/views/focus.js',
    },
    {
      id: 'signal', letter: 'C', name: 'Issues to review first',
      summary: 'An exception-focused layout that brings potential concerns forward before the reviewer makes a decision.',
      hypothesis: 'Most payments are routine and a few are not. The product sorts first: exceptions lead with the reason and the evidence, and the clean ones can be approved together.',
      watch: 'Whether “ready to approve” earns more trust than the product can back.',
      source: 'demo/alder/views/signal.js',
    },
  ],

  /* A scenario is a set of parameters. `dimensions` says which parameters
     the application understands; the Workbench draws a control for each and
     passes the values through without reading them. `presets` are named
     combinations. A preset may also ask for a viewport, a text size, or a
     route where it is best seen, and may say what a comparison should
     `evaluate` in it; without that, the review's own question stands. A
     preset whose task differs from the review's (nothing waiting, say)
     brings its own `task`, `goal`, and `questions` in place of the
     review's. */
  scenarios: {
    dimensions: {
      user: { label: 'Person', options: { returning: 'Returning', 'first-time': 'First-time', restricted: 'View-only' } },
      data: { label: 'Data', options: { default: 'A typical week', returning: 'With a resubmission', empty: 'Nothing waiting', large: '480 payments', long: 'Very long content' } },
      network: { label: 'Network', options: { ok: 'Working', slow: 'Slow', hold: 'Never finishes', fail: 'Failing', drop: 'Drops when saving' } },
      validation: { label: 'Form errors', options: { off: 'After submitting', eager: 'Shown on open' } },
    },
    presets: [
      { id: 'default', name: 'Typical week', about: 'A returning approver, a typical week, a working network.' },
      { id: 'first-time', name: 'First-time user', about: 'Someone who has never approved here. Each alternative introduces itself.', evaluate: 'Which approach explains itself to someone who has never approved a payment here?', params: { user: 'first-time' }, route: '/' },
      { id: 'returning', name: 'Returning user', about: 'A payment this person sent back has been resubmitted with a reply.', evaluate: 'Which approach brings the submitter’s reply forward, so you decide with it in view?', params: { data: 'returning' }, route: '/payments/PAY-2031' },
      { id: 'empty', name: 'Empty state', about: 'Nothing is waiting for a decision.', evaluate: 'Which approach makes it clear that nothing is waiting, and what to do next?', params: { data: 'empty' }, route: '/',
        /* With no payment on screen, questions about a bank change ask
           about something that is not there. The empty queue has its own. */
        task: 'See that no payment is waiting, and know what to do next',
        goal: 'Confirm there is nothing to decide, and find earlier decisions if needed.',
        questions: [
          { id: 'none-waiting', ask: 'Is it clear that no payment is waiting for a decision?' },
          { id: 'next', ask: 'Is it clear what happens next, or what to do now?' },
          { id: 'past', ask: 'Can the reviewer find payments that were already decided?' },
        ] },
      { id: 'loading', name: 'Loading state', about: 'The request never finishes, so the loading state can be looked at.', evaluate: 'Which approach tells you what is loading while you wait?', params: { network: 'hold' }, route: '/payments' },
      { id: 'network-failure', name: 'Network failure', about: 'Every request fails. Lists cannot load and decisions cannot save.', evaluate: 'Which approach makes it clear what failed, that nothing was lost, and how to try again?', params: { network: 'fail' }, route: '/payments' },
      { id: 'save-failure', name: 'Failed save', about: 'Payments load, then the connection drops when a decision is sent.', evaluate: 'Which approach keeps what you typed and makes it clear that nothing was saved?', params: { network: 'drop' }, route: '/payments/PAY-2046/request-changes' },
      { id: 'validation', name: 'Validation errors', about: 'Forms open showing what an empty submit would say.', evaluate: 'Which approach makes it clear what is missing and how to fix it?', params: { validation: 'eager' }, route: '/payments/PAY-2042/reject' },
      { id: 'restricted', name: 'Restricted permissions', about: 'A view-only role. Decisions are explained instead of offered.', evaluate: 'Which approach explains why you cannot decide, and still lets you read the payment?', params: { user: 'restricted' }, route: '/payments/PAY-2041' },
      { id: 'long-content', name: 'Unusually long content', about: 'The longest vendor name, invoice number, amount, and memo a ledger produces.', evaluate: 'Which approach stays readable when names, numbers, and memos run long?', params: { data: 'long' }, route: '/payments/PAY-2041' },
      { id: 'large-data', name: 'Large dataset', about: '480 payments waiting, instead of 9.', evaluate: 'Which approach helps you find the payments that need care among 480?', params: { data: 'large' }, route: '/payments' },
      { id: 'small-viewport', name: 'Small viewport', about: 'A 320-pixel-wide screen, the narrowest WCAG reflow asks for.', evaluate: 'Which approach keeps the bank-account change and the decision in reach on a 320-pixel screen?', viewport: 'small' },
      { id: 'large-text', name: 'Increased text size', about: 'Text at 200 percent.', evaluate: 'Which approach keeps the bank-account change and the decision in reach with text at 200 percent?', textScale: 2 },
    ],
  },

  /* A journey is an ordered list of steps. A step has a route to go to; a
     step with `branches` is a fork, and each branch names the event that
     completes it. A step with `after: 'branch'` is reached by finishing one. */
  journeys: [
    {
      id: 'flagged', name: 'Decide on a flagged payment',
      about: 'From the home screen to a decision on a payment whose bank details changed three days before it was submitted.',
      steps: [
        { id: 'land', name: 'Land', route: '/', about: 'What is waiting, and does anything stand out?' },
        { id: 'find', name: 'Find it', route: '/payments?filter=flagged', about: 'Can the reviewer tell which payments need care?' },
        { id: 'read', name: 'Read it', route: '/payments/PAY-2041', about: 'Is the bank change noticed before the amount is approved?' },
        {
          id: 'decide', name: 'Decide', about: 'Three ways out. Each is a different conversation with the submitter.',
          branches: [
            { id: 'approve', name: 'Approve', route: '/payments/PAY-2041/approve', done: 'payment.approved', outcome: 'Approved, after confirming the new bank account by phone.' },
            { id: 'changes', name: 'Request changes', route: '/payments/PAY-2041/request-changes', done: 'payment.changes_requested', outcome: 'Sent back to the submitter with a note.' },
            { id: 'reject', name: 'Reject', route: '/payments/PAY-2041/reject', done: 'payment.rejected', outcome: 'Rejected, with a reason.' },
          ],
        },
        { id: 'confirm', name: 'Confirmation', after: 'branch', about: 'Does the product say what happened, and can it be undone?' },
      ],
    },
    {
      id: 'over-limit', name: 'Approve above the limit',
      about: 'A $48,900 payment and a $25,000 limit. The approval is real, and it is not the last one.',
      steps: [
        { id: 'read', name: 'Read it', route: '/payments/PAY-2043', about: 'Is it clear before deciding that someone else decides after?' },
        {
          id: 'decide', name: 'Decide', about: 'Approving sends it on. The other two end it here.',
          branches: [
            { id: 'escalate', name: 'Approve and send on', route: '/payments/PAY-2043/approve', done: 'payment.escalated', outcome: 'Approved and sent to the controller.' },
            { id: 'reject', name: 'Reject', route: '/payments/PAY-2043/reject', done: 'payment.rejected', outcome: 'Rejected, with a reason.' },
          ],
        },
        { id: 'confirm', name: 'Confirmation', after: 'branch', about: 'Does the status say who has it now?' },
      ],
    },
    {
      id: 'recover', name: 'Recover from a failed save',
      about: 'The network drops while a reviewer is sending a payment back. What happens to what they typed?',
      scenario: 'save-failure',
      steps: [
        { id: 'write', name: 'Write the note', route: '/payments/PAY-2046/request-changes', about: 'Type a note and send it. The network is failing.' },
        { id: 'fail', name: 'The save fails', after: 'event', done: 'submit.failed', about: 'Is the note still there? Does the message say nothing was saved?' },
        { id: 'restore', name: 'Network returns', scenario: 'default', keepState: true, about: 'Switch the network back on without touching the form.' },
        { id: 'retry', name: 'Send again', after: 'event', done: 'payment.changes_requested', about: 'One press, without retyping.' },
      ],
    },
  ],

  /* What a comparison is judged on. The Workbench records the designer's
     reading of each and never adds them up. */
  criteria: [
    { id: 'clarity', name: 'Clarity', ask: 'Can the reviewer tell what they are looking at and what state it is in?' },
    { id: 'usability', name: 'Usability', ask: 'Can they complete the task without help or backtracking?' },
    { id: 'accessibility', name: 'Accessibility', ask: 'Does it work by keyboard, by screen reader, at 200 percent text, and at 320 pixels?' },
    { id: 'consistency', name: 'Consistency', ask: 'Does it use the system’s components and behave the way the rest of the product does?' },
    { id: 'efficiency', name: 'Efficiency', ask: 'How many presses and how much reading does a routine decision take?' },
    { id: 'recovery', name: 'Error recovery', ask: 'After a failed save or a wrong decision, how hard is it to get back?' },
    { id: 'fit', name: 'Fit for the person', ask: 'Does it suit an accounts payable manager deciding on dozens of payments a day?' },
  ],

  /* What a comparison is asked first: questions about this task, answered
     from what the designer saw, for each alternative. They come before the
     criteria above because a specific answer supports a decision and a
     general rating rarely does. Leave `review` out and the Workbench asks
     only for observations. */
  review: {
    task: 'Decide on a payment whose bank details changed',
    /* What a comparison says before anyone uses it: what every alternative
       has in common, what the person in the product is trying to do, and
       what to look for. None of it names a winner. */
    same: 'The same payment, the same information, and the same decision, presented through different design patterns.',
    goal: 'Review a payment and decide whether to approve it, request changes, or reject it.',
    evaluate: 'Which approach helps you notice the bank-account change, understand its significance, and make an informed decision?',
    /* A screen worth comparing on, and what to say about it there. On this
       `route` (and in the data `when` names) the strip states the
       `situation`, each pane says in a line where its design puts things
       (`differs`, by alternative) in place of its general summary, and each
       pane reports whether the thing to `find` is on screen or further down.
       The Workbench measures that last part in the running page; the rest is
       written here, because it does not read the designs. */
    focus: [{
      route: '/payments/PAY-2041',
      when: { data: 'default' },
      situation: 'Kessler Fastener Supply’s bank account changed 3 days before this $18,450 payment was submitted.',
      find: { name: 'Bank change', selector: '.al-exception' },
      differs: {
        classic: 'Decision buttons first, then the full record. The bank change is in the third section, below the line items.',
        focus: 'Invoice facts first, then the bank change. The decision buttons come after both.',
        signal: 'The bank change first, with both accounts. The decision buttons follow it, and the full record opens below them.',
      },
    }],
    questions: [
      { id: 'meets', ask: 'Does the reviewer meet the bank change before they can approve?' },
      { id: 'what', ask: 'Can they tell what changed, from which account to which?' },
      { id: 'check', ask: 'Is it clear what to confirm before approving?' },
      { id: 'rest', ask: 'Is the rest of the payment still easy to find?' },
      { id: 'kept', ask: 'After a failed save, is what they typed still there?' },
    ],
  },

  /* What a coding agent is told about this product every time. These lines
     go into every generated prompt, so they are written as instructions. */
  guidelines: {
    designSystem: [
      'Use only the --al-* custom properties declared in demo/alder/alder.css for color, type size, spacing, and radius. Do not add a literal value.',
      'Build from the components in demo/alder/ui.js (button, status, flag, exception, decisionForm, notice). Do not restyle one in place; add a variant if one is missing.',
      'Sizes are in rem so the product scales with the root font size. Do not introduce px for text or spacing.',
      'A status or a flag is an icon and words before it is a color.',
    ],
    accessibility: [
      'Every control is reachable and operable by keyboard, with a visible focus indicator.',
      'Text contrast is at least 4.5:1 (3:1 for text 24px and larger), in light and in dark.',
      'An error names the field, says how to fix it, and is tied to the field with aria-describedby.',
      'A status change is announced through the existing role="status" region without moving focus.',
      'Nothing scrolls sideways at 320px wide or at 200 percent text size.',
    ],
    unchanged: [
      'Business rules in demo/alder/store.js (who may decide, the approval limit, the bank-change confirmation, validation).',
      'The other design alternatives in demo/alder/views/.',
      'The route addresses and the events the store emits, which the Workbench’s journeys depend on.',
    ],
  },

  /* What the guided tour shows. Written as a designer would write it. */
  example: {
    route: '/payments/PAY-2041', compare: ['classic', 'signal'], viewport: 'mobile',
    welcome: 'Behind this card is a working payment approval product, built three ways: A, B, and C. The Workbench compares two of them at a time. The tour follows one question through A and C: can a reviewer notice a changed bank account before they approve the payment?',
    steps: [
      'This payment’s bank account changed three days before it was submitted. This is design A, Payment details first. Scroll the payment and find where it says so. Approve is at the top.',
      'The same payment, with the same data and rules, in design C, Issues to review first. The change now sits above the decision, with both account numbers. Use either one and the other follows. Design B, Review queue, is in the menu on each design’s name.',
      'Now both are on a 390-pixel screen. The conditions above the previews apply to both designs, so the only difference left is the design.',
      'What was seen and where, what was chosen, and why. This one is an example, and it goes away when the tour ends unless you edit it.',
      'The decision becomes a change request for Claude Code, aimed at the screen and conditions it was observed in. Copy it from here. Nothing is sent.',
    ],
    /* The task a visitor can try before the comparison, when the Workbench
       opens inside another page with ?embed=start. Three steps: find the
       payment, read it, then meet the second design. */
    task: {
      title: 'Try the task first.',
      text: 'This is Alder, a made-up payment approvals product. A vendor’s bank account changed 3 days before one of these payments was submitted. Find that payment and decide whether to approve it.',
      steps: [
        { title: 'Find the payment', text: 'This is design A, Payment details first. Open Flagged for review, then the payment to Kessler Fastener Supply.' },
        { title: 'Read it before you decide', text: 'Approve is at the top. Scroll the payment and find where it says the bank account changed. Would a reviewer in a hurry get that far?' },
        { title: 'Now compare another design', text: 'The same payment in design C, Issues to review first, beside design A. The bank change now sits above the decision. Use either one and the other follows. Design B, Review queue, is in the menu on each design’s name.' },
      ],
    },
    decision: {
      title: 'Example: lead with the exception',
      problem: 'A changed bank account sits in the third section of the payment record, under the line items. A reviewer can open the approval dialog without having seen it.',
      alternatives: 'A, Payment details first: every field in fixed sections\nC, Issues to review first: exceptions first, with the evidence',
      evidence: 'In Typical week · Pane width · 100% text, A, Payment details first: the bank change is in the third section, below the line items. Approve is above it.\nIn Typical week · Mobile, 390 px · 100% text, A, Payment details first: Approve is on the first screen and the change is not. It is about 830 pixels further down.\nIn Typical week · Mobile, 390 px · 100% text, C, Issues to review first: the change and both account numbers come before the decision.',
      review: { link: '#view=compare&vs=classic%2Csignal&vp=mobile&route=%2Fpayments%2FPAY-2041', conditions: ['Typical week · Pane width · 100% text', 'Typical week · Mobile, 390 px · 100% text'] },
      direction: 'Show every exception, with the two values that differ, above the payment record and above the decision.',
      reasoning: 'The exception is the reason a person is reviewing at all. Placed after the record, it depends on the reviewer scrolling.',
      constraints: 'The bank-change confirmation stays required before approval',
      questions: 'Does leading with exceptions make a clean payment look safer than it is?',
      criteria: 'On a 390-pixel screen, the exception is visible without scrolling',
      status: 'accepted',
    },
    prompt: {
      title: 'Move exceptions above the payment record',
      problem: 'On a payment with changed bank details, the exception is in the third section, below the line items. A reviewer can reach the approval dialog without having seen it.',
      outcome: 'The reviewer sees what is unusual about a payment, and the two values that differ, before the rest of the record.',
      criteria: 'The Exceptions section is the first section under the payment heading\nA payment with no exceptions does not show an empty section there\nOn a 390-pixel-wide screen the first exception is visible without scrolling',
    },
  },
};
