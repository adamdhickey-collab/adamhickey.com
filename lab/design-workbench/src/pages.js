/* pages.js -- the views that are documents instead of a live frame: the
   project overview, the design tokens, the decision log, and the note on
   Agent Review. Each returns the nodes for the center panel. */

import { h, clear, icon, field, select, copy, download, announce } from './dom.js';
import { decisionsMarkdown, decisionsJson, guidelines } from './exports.js';

const today = () => new Date().toISOString().slice(0, 10);

export function createPages(store, stage, bus, actions, host) {
  const { state, project } = store;
  const el = h('div', { class: 'wb-page', tabindex: '0', role: 'region', 'aria-label': 'Document' });
  let selected = null;

  /* ---------- Overview ---------- */
  function overview() {
    const n = stage.primary?.manifest?.components?.length;
    const go = (label, fn) => h('button', { type: 'button', class: 'wb-linkbtn', onClick: fn }, label);
    const flow = [
      ['Inspect a working experience', 'Walk a journey through the real screens.', go('Open a journey', () => actions.setView('journeys'))],
      ['Identify a problem', 'Write down what you saw, with its context.', go('Open notes', () => actions.openTab('notes'))],
      ['Explore alternatives', 'Use other designs for the same task, in the same conditions.', go('Compare alternatives', () => actions.setView('compare'))],
      ['Instruct a coding agent', 'Turn the problem into a prompt with the system’s constraints.', go('Write a prompt', () => actions.openTab('agent'))],
      ['Evaluate the result', 'Run the change through the scenarios and the checks.', go('Open scenarios', () => actions.setView('scenarios'))],
      ['Record the decision', 'What was chosen, what was not, and why.', go('Open decisions', () => actions.setView('decisions'))],
      ['Add it to the guidelines', 'Export accepted decisions as rules the next agent reads.', go('Open decisions', () => actions.setView('decisions'))],
    ];
    return [
      h('p', { class: 'wb-kicker' }, project.kind),
      h('h2', { class: 'wb-title' }, project.name),
      h('p', { class: 'wb-lede wb-lede--page' }, project.summary + ' It is here so the Workbench has something real to show: every screen in the frame works.'),
      h('dl', { class: 'wb-counts' }, [[project.journeys.length, 'journeys'], [project.screens.length, 'screens'], [project.scenarios.presets.length, 'scenarios'], [project.alternatives.length, 'design alternatives'], [n ?? '…', 'components']].map(([v, k]) => h('div', {}, h('dt', {}, k), h('dd', {}, String(v))))),
      h('h3', { class: 'wb-h2' }, 'The workflow'),
      h('ol', { class: 'wb-flow' }, flow.map(([name, about, link], i) => h('li', {}, h('span', { class: 'wb-flow-n' }, String(i + 1)), h('div', {}, h('p', { class: 'wb-flow-name' }, name), h('p', { class: 'wb-hint' }, about)), link))),
      h('h3', { class: 'wb-h2' }, project.alternatives.length === 3 ? 'Three approaches to the same problem' : 'Approaches to the same problem'),
      h('ul', { class: 'wb-alts' }, project.alternatives.map((a) => h('li', {}, h('p', { class: 'wb-alt-name' }, h('b', {}, a.letter), ' ', a.name), a.summary ? h('p', { class: 'wb-quiet' }, a.summary) : null, h('p', {}, a.hypothesis), h('p', { class: 'wb-hint' }, h('code', {}, a.source))))),
      h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: () => actions.tour() }, icon('play'), 'Take the one-minute tour')),
    ];
  }

  /* ---------- Tokens ---------- */
  function tokens() {
    const list = stage.primary?.manifest?.tokens || [];
    const kind = (t) => (/^#|^rgb|^hsl/.test(t.light || '') ? 'Color' : /text|font/.test(t.name) ? 'Type' : /space|measure|control/.test(t.name) ? 'Space and size' : 'Shape');
    const groups = {};
    list.forEach((t) => (groups[kind(t)] = groups[kind(t)] || []).push(t));
    const value = (v, color) => h('span', { class: 'wb-token-value' }, color && v ? h('span', { class: 'wb-swatch', style: `background:${v}` }) : null, h('code', {}, v || '—'));
    if (!list.length) return [h('h2', { class: 'wb-title' }, 'Design tokens'), h('p', { class: 'wb-lede wb-lede--page' }, 'The application has not reported any tokens. It lists them when it loads.')];
    return [
      h('h2', { class: 'wb-title' }, 'Design tokens'),
      h('p', { class: 'wb-lede wb-lede--page' }, `${list.length} custom properties, read from the stylesheet the application is running (`, h('code', {}, project.app.document?.styles?.[0] || project.app.url), '). This is the source, not a copy of it.'),
      ...Object.entries(groups).map(([name, items]) => h('section', { class: 'wb-tokens', 'aria-label': name }, h('h3', { class: 'wb-h2' }, name),
        h('div', { class: 'wb-tablewrap' }, h('table', { class: 'wb-table' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Token'), h('th', { scope: 'col' }, name === 'Color' ? 'Light' : 'Value'), name === 'Color' ? h('th', { scope: 'col' }, 'Dark') : null)),
          h('tbody', {}, items.map((t) => h('tr', {}, h('th', { scope: 'row' }, h('code', {}, t.name)), h('td', {}, value(t.light, name === 'Color')), name === 'Color' ? h('td', {}, value(t.dark || t.light, true)) : null))))))),
    ];
  }

  /* ---------- Decisions ---------- */
  const FIELDS = [
    ['problem', 'The problem', 3, 'What needed deciding, and who it affects.'],
    ['alternatives', 'Alternatives considered', 3, 'One a line.'],
    ['evidence', 'What was observed', 4, 'One a line, each saying where it was seen. A decision recorded from a review starts with what you wrote there.'],
    ['direction', 'The decision', 2, 'Written as an instruction, so it can stand alone.'],
    ['reasoning', 'Why', 3, 'The reason someone would need in order to apply it to a new case.'],
    ['constraints', 'Constraints', 2, 'One a line. What it must not break.'],
    ['questions', 'Open questions', 2, 'One a line. What you still do not know.'],
    ['criteria', 'Acceptance criteria', 2, 'One a line. How to tell it was followed.'],
  ];

  function blank(seed = {}) {
    return { id: 'd' + Date.now(), title: '', status: 'proposed', date: today(), problem: '', alternatives: '', evidence: '', direction: '', reasoning: '', constraints: '', questions: '', criteria: '', ...seed };
  }

  function decisions() {
    const all = store.work().decisions;
    if (!all.some((d) => d.id === selected)) selected = all[0]?.id || null;
    const d = all.find((x) => x.id === selected);
    const patch = (key, v) => store.update((w) => { const x = w.decisions.find((y) => y.id === selected); if (x) x[key] = v; });
    const add = (seed) => { const n = blank(seed); store.update((w) => { w.decisions.unshift(n); }); selected = n.id; render(); el.querySelector('#wb-d-title')?.focus(); };
    const exported = h('div', { class: 'wb-export', hidden: true });
    const show = (label, text, file, type) => {
      exported.hidden = false;
      clear(exported).append(h('h3', { class: 'wb-h2' }, label), h('textarea', { class: 'wb-input wb-prompt', rows: '12', readOnly: true, value: text, 'aria-label': label }),
        h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: async () => announce((await copy(text)) ? 'Copied.' : 'Copy failed.') }, icon('copy'), 'Copy'),
          h('button', { type: 'button', class: 'wb-btn', onClick: () => download(file, text, type) }, icon('down'), 'Download ' + file),
          h('button', { type: 'button', class: 'wb-btn', onClick: () => { exported.hidden = true; } }, 'Close')));
      exported.querySelector('textarea').focus();
    };
    const head = [
      h('h2', { class: 'wb-title' }, 'Design decisions'),
      h('p', { class: 'wb-lede wb-lede--page' }, 'What was decided, what was not chosen, and why. Saved in this browser, and exported in a form a repository and a coding agent can keep.'),
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'wb-btn wb-btn--primary', id: 'wb-new-decision', onClick: () => add() }, 'New decision'),
        all.length ? h('button', { type: 'button', class: 'wb-btn', onClick: () => show('Decision log, Markdown', decisionsMarkdown(project, all), 'design-decisions.md', 'text/markdown') }, 'Export Markdown') : null,
        all.length ? h('button', { type: 'button', class: 'wb-btn', onClick: () => show('Decision log, JSON', decisionsJson(project, all), 'design-decisions.json', 'application/json') }, 'Export JSON') : null,
        all.length ? h('button', { type: 'button', class: 'wb-btn', onClick: () => show('Rules for an agent instruction file', guidelines(project, all), 'design-guidelines.md', 'text/markdown') }, 'Export agent guidelines') : null),
      exported,
    ];
    if (!d) return [...head, h('div', { class: 'wb-empty wb-empty--page' }, h('p', {}, h('strong', {}, 'No decisions recorded yet.')), h('p', {}, 'Compare the alternatives, choose a direction, and record it from the Evaluate tab. Or start one here.'), h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-btn', onClick: () => actions.setView('compare') }, 'Compare alternatives'),
      /* An empty log says nothing about what a decision holds. The project's
         own example is one press away, and it is an ordinary decision once
         opened: it can be edited, exported, or deleted. */
      project.example?.decision ? h('button', { type: 'button', class: 'wb-btn', onClick: () => add(project.example.decision) }, 'Open an example decision') : null))];
    const item = (x) => h('li', {}, h('button', { type: 'button', class: 'wb-decision-item', 'aria-current': x.id === selected ? 'true' : null, onClick: () => { selected = x.id; render(); } }, h('span', { class: 'wb-decision-title', dataset: { id: x.id } }, x.title || 'Untitled decision'), h('span', { class: 'wb-hint' }, `${x.status[0].toUpperCase() + x.status.slice(1)} · ${x.date}`)));
    const remove = h('button', { type: 'button', class: 'wb-btn', onClick: (e) => {
      if (e.currentTarget.dataset.armed) { store.update((w) => { w.decisions = w.decisions.filter((x) => x.id !== selected); }); selected = null; render(); announce('Decision deleted.'); el.querySelector('#wb-new-decision')?.focus(); } else { e.currentTarget.dataset.armed = '1'; e.currentTarget.lastChild.textContent = 'Press again to delete'; }
    } }, icon('trash'), 'Delete');
    return [...head, h('div', { class: 'wb-decisions' },
      h('nav', { 'aria-label': 'Recorded decisions' }, h('ul', { class: 'wb-decision-list' }, all.map(item))),
      h('form', { class: 'wb-decision-form', 'aria-label': 'Decision', onSubmit: (e) => e.preventDefault() },
        h('div', { class: 'wb-grid2 wb-grid2--wide' },
          field('Title', h('input', { class: 'wb-input', id: 'wb-d-title', type: 'text', value: d.title, onInput: (e) => { patch('title', e.target.value); const t = el.querySelector(`.wb-decision-title[data-id="${d.id}"]`); if (t) t.textContent = e.target.value || 'Untitled decision'; } })),
          field('Status', select({ proposed: 'Proposed', accepted: 'Accepted', superseded: 'Superseded' }, d.status, (v) => { patch('status', v); render(); }), 'Only accepted decisions become agent guidelines.')),
        d.review ? h('p', { class: 'wb-note' }, icon('info'), h('span', {}, `From a review in ${d.review.conditions.join('; ') || 'conditions not recorded'}. `, h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => { store.open(d.review.link); announce('Back in the review.'); } }, 'Open the review'))) : null,
        FIELDS.map(([key, label, rows, hint]) => field(label, h('textarea', { class: 'wb-input', rows: String(rows), value: d[key] || '', onInput: (e) => patch(key, e.target.value) }), hint)),
        h('div', { class: 'wb-actions' },
          h('button', { type: 'button', class: 'wb-btn wb-btn--primary', id: 'wb-d-brief', onClick: (e) => {
            /* A brief already in progress is not replaced without a second press. */
            if (actions.briefStarted() && !e.currentTarget.dataset.armed) { e.currentTarget.dataset.armed = '1'; e.currentTarget.textContent = 'Replace the brief in progress'; announce('A brief is already started. Press again to replace it with this decision.'); return; }
            actions.briefFromDecision(d.id);
          } }, 'Create agent brief'),
          remove),
        h('p', { class: 'wb-hint' }, d.target ? 'The brief starts from this decision and is aimed at the design it chose, in the conditions it was recorded in.' : 'The brief starts from this decision and is aimed at the screen you are on.')))];
  }

  /* ---------- Agent Review ---------- */
  function agentReview() {
    const asks = ['What did the agent change, and why?', 'Which components and screens did it touch?', 'Did it follow the design system?', 'Which automated checks passed, and which failed?', 'Which calls still need a person?', 'Approve, revise, or reject?'];
    return [
      h('p', { class: 'wb-kicker' }, 'A separate project'),
      h('h2', { class: 'wb-title' }, 'Agent Review'),
      h('p', { class: 'wb-lede wb-lede--page' }, 'Design Workbench ends where a coding agent starts work: you hand it a prompt. Agent Review begins when the agent comes back with a change.'),
      h('p', {}, 'It is its own prototype, with its own case study, and it is not built into this workspace. Here it would become the last step of the loop, answering six questions about a change before it merges:'),
      h('ol', { class: 'wb-asks' }, asks.map((a) => h('li', {}, a))),
      h('p', { class: 'wb-note' }, icon('info'), h('span', {}, 'Not connected. No agent’s change is loaded in the Workbench today, and nothing here reads a repository.')),
      host.agentReview ? h('div', { class: 'wb-actions' }, h('a', { class: 'wb-btn wb-btn--primary', href: host.agentReview, target: host.top ? '_top' : null }, 'Open the Agent Review case study', icon('out'))) : null,
    ];
  }

  function render() {
    const draw = { overview, tokens, decisions, 'agent-review': agentReview }[state.view];
    if (!draw) return;
    clear(el).append(h('div', { class: 'wb-page-inner', dataset: { view: state.view } }, ...draw().filter(Boolean)));
  }

  bus.on('ready', () => { if (state.view === 'tokens' || state.view === 'overview') render(); });

  return { el, render, select: (id) => { selected = id; }, addDecision: (seed) => { const n = blank(seed); store.update((w) => { w.decisions.unshift(n); }); selected = n.id; }, is: (view) => ['overview', 'tokens', 'decisions', 'agent-review'].includes(view) };
}
