/* inspector.js -- the right panel. Four tabs, and the first one changes
   with what is in the workspace: the scenario for a screen or a journey,
   the properties for a component, the evaluation for a comparison. The
   other three are the same everywhere: accessibility findings, the
   designer's notes, and the prompt for a coding agent.

   A panel is drawn when its tab opens and edits its own fields in place
   after that, so typing in one never redraws it. */

import { h, clear, icon, field, select, copy, download, announce } from './dom.js';
import { audit, mark, MANUAL, RULES } from './a11y.js';
import { agentPrompt, rationale } from './exports.js';
import { VIEWPORTS } from './stage.js';

const TABS = { context: 'Scenario', a11y: 'Accessibility', notes: 'Notes', agent: 'Agent' };
const CONTEXT_NAME = { components: 'Properties', compare: 'Evaluate' };
const today = () => new Date().toISOString().slice(0, 10);

export function createInspector(store, stage, bus, actions) {
  const { state, project } = store;
  const tablist = h('div', { class: 'wb-tabs', role: 'tablist', 'aria-label': 'Inspector' });
  const panel = h('div', { class: 'wb-panel', role: 'tabpanel', id: 'wb-panel', tabindex: '0' });
  const el = h('aside', { class: 'wb-inspector', 'aria-label': 'Design inspector' }, tablist, panel);
  const events = [];
  const agentForm = { title: '', problem: '', outcome: '', criteria: '', unchanged: '', useSystem: true, useA11y: true, useFindings: true, useDecisions: true };
  let findings = [];

  const altName = (id) => { const a = project.alternatives.find((x) => x.id === id); return a ? `${a.letter}, ${a.name}` : ''; };
  const screenName = (route) => project.screens.find((s) => s.route === route)?.name || project.screens.find((s) => route.startsWith(s.route) && s.route !== '/')?.name || 'Screen';
  const components = () => stage.primary?.manifest?.components || [];
  const component = () => components().find((c) => c.id === state.component) || components()[0];

  /* ---------- Tabs ---------- */
  function tabs() {
    clear(tablist).append(...Object.keys(TABS).map((id) => h('button', {
      type: 'button', role: 'tab', class: 'wb-tab', id: 'wb-tab-' + id, 'aria-selected': String(state.tab === id), 'aria-controls': 'wb-panel',
      tabindex: state.tab === id ? '0' : '-1', onClick: () => store.set({ tab: id }),
      onKeydown: (e) => {
        const ids = Object.keys(TABS); const i = ids.indexOf(id);
        const to = e.key === 'ArrowRight' ? ids[(i + 1) % ids.length] : e.key === 'ArrowLeft' ? ids[(i + ids.length - 1) % ids.length] : e.key === 'Home' ? ids[0] : e.key === 'End' ? ids[ids.length - 1] : null;
        if (to) { e.preventDefault(); store.set({ tab: to }); tablist.querySelector('#wb-tab-' + to).focus(); }
      },
    }, id === 'context' ? CONTEXT_NAME[state.view] || TABS.context : TABS[id])));
    panel.setAttribute('aria-labelledby', 'wb-tab-' + state.tab);
  }

  /* ---------- Scenario ---------- */
  function scenarioPanel() {
    const presets = Object.fromEntries(project.scenarios.presets.map((p) => [p.id, p.name]));
    if (state.preset === 'custom') presets.custom = 'Custom';
    const preset = store.preset();
    const dims = Object.entries(project.scenarios.dimensions).map(([key, dim]) => field(dim.label,
      select(dim.options, state.params[key] || Object.keys(dim.options)[0], (v) => actions.setParam(key, v))));
    const log = h('ol', { class: 'wb-log' }, events.length ? events.slice(-6).reverse().map((e) => h('li', {}, h('code', {}, e))) : h('li', { class: 'wb-quiet' }, 'Nothing yet. Use the application.'));
    return [
      h('p', { class: 'wb-lede' }, 'Change the situation the product is in. The code does not change.'),
      field('Scenario', select(presets, state.preset, (v) => actions.applyPreset(v)), state.preset === 'custom' ? 'A combination of your own.' : preset.about),
      h('h2', { class: 'wb-h' }, 'What it is made of'),
      h('div', { class: 'wb-grid2' }, dims),
      h('div', { class: 'wb-grid2' },
        field('Text size', select({ 1: '100 percent', 1.5: '150 percent', 2: '200 percent' }, String(state.textScale), (v) => store.set({ textScale: Number(v) }))),
        field('Viewport', select(Object.fromEntries(Object.entries(VIEWPORTS).map(([k, v]) => [k, v.w ? `${v.name}, ${v.w} wide` : v.name])), state.viewport, (v) => store.set({ viewport: v })))),
      h('details', { class: 'wb-details' }, h('summary', {}, 'What the application reported'), log),
    ];
  }

  /* ---------- Properties ---------- */
  function propertiesPanel() {
    const c = component();
    if (!c) return [h('p', { class: 'wb-quiet' }, 'The application has not listed its components yet.')];
    const props = state.props || {};
    const control = ([key, def]) => {
      const value = props[key] ?? def.value;
      const setProp = (v) => store.set({ props: { ...(state.props || {}), [key]: v } });
      if (def.type === 'boolean') return h('label', { class: 'wb-check' }, h('input', { type: 'checkbox', checked: !!value, onChange: (e) => setProp(e.target.checked) }), h('span', {}, key));
      if (def.type === 'select') return field(key, select(Object.fromEntries(def.options.map((o) => [o, o])), value, setProp));
      return field(key, h('input', { class: 'wb-input', type: 'text', value, onInput: (e) => setProp(e.target.value) }));
    };
    const tokens = stage.primary?.manifest?.tokens || [];
    const swatch = (name) => { const t = tokens.find((x) => x.name === name); const v = t ? (state.theme === 'dark' ? t.dark || t.light : t.light) : ''; return h('li', {}, /^#|^rgb/.test(v) ? h('span', { class: 'wb-swatch', style: `background:${v}` }) : h('span', { class: 'wb-swatch wb-swatch--none' }), h('code', {}, name), h('span', { class: 'wb-quiet' }, v)); };
    return [
      h('h2', { class: 'wb-h wb-h--first' }, c.name),
      h('p', { class: 'wb-lede' }, c.about),
      h('p', { class: 'wb-quiet wb-source' }, h('code', {}, c.source)),
      h('h2', { class: 'wb-h' }, 'Properties'),
      h('div', { class: 'wb-stack' }, Object.entries(c.props).map(control)),
      h('h2', { class: 'wb-h' }, 'Tokens it uses'),
      h('ul', { class: 'wb-tokenlist' }, (c.tokens || []).map(swatch)),
      h('h2', { class: 'wb-h' }, 'System rules'),
      h('ul', { class: 'wb-rules' }, project.guidelines.designSystem.map((r) => h('li', {}, r))),
    ];
  }

  /* ---------- Evaluate ---------- */
  function evaluatePanel() {
    const ev = store.work().evaluation;
    const alts = state.vs.map((id) => project.alternatives.find((a) => a.id === id)).filter(Boolean);
    const rate = (alt, c, value) => store.update((w) => { const r = (w.evaluation.ratings[alt.id] = w.evaluation.ratings[alt.id] || {}); if (value) r[c.id] = value; else delete r[c.id]; });
    const criterion = (c) => h('fieldset', { class: 'wb-criterion' }, h('legend', {}, c.name), h('p', { class: 'wb-hint' }, c.ask),
      alts.map((a) => h('div', { class: 'wb-rate', role: 'radiogroup', 'aria-label': `${c.name}, ${a.letter}, ${a.name}` }, h('span', { class: 'wb-rate-alt' }, a.letter),
        [['', 'Not rated'], ['weak', 'Weak'], ['mixed', 'Mixed'], ['strong', 'Strong']].map(([value, label]) => h('label', { class: 'wb-rate-opt' },
          h('input', { type: 'radio', name: `r-${c.id}-${a.id}`, value, checked: (ev.ratings[a.id]?.[c.id] || '') === value, onChange: () => rate(a, c, value) }), h('span', {}, label))))));
    const doc = () => rationale(project, store.work().evaluation, state.vs, { date: today(), scenario: state.preset === 'custom' ? 'custom' : store.preset().name, viewport: VIEWPORTS[state.viewport].name });
    return [
      h('p', { class: 'wb-lede' }, 'Use each alternative, then record how it read. These are your readings. The Workbench does not add them up or pick one.'),
      h('div', { class: 'wb-stack' }, alts.map((a) => h('div', { class: 'wb-alt' }, h('p', { class: 'wb-alt-name' }, h('b', {}, a.letter), ' ', a.name), h('p', { class: 'wb-hint' }, a.hypothesis), h('p', { class: 'wb-hint' }, h('strong', {}, 'Watch for: '), a.watch)))),
      h('h2', { class: 'wb-h' }, 'Criteria'),
      project.criteria.map(criterion),
      h('h2', { class: 'wb-h' }, 'What you saw'),
      alts.map((a) => field(`${a.letter}, ${a.name}`, h('textarea', { class: 'wb-input', rows: '3', value: ev.notes[a.id] || '', onInput: (e) => store.update((w) => { w.evaluation.notes[a.id] = e.target.value; }) }))),
      h('h2', { class: 'wb-h' }, 'Preferred direction'),
      h('div', { class: 'wb-stack', role: 'radiogroup', 'aria-label': 'Preferred direction' }, [[null, 'Not chosen yet'], ...project.alternatives.map((a) => [a.id, `${a.letter}, ${a.name}`])].map(([id, label]) => h('label', { class: 'wb-check' },
        h('input', { type: 'radio', name: 'preferred', checked: ev.preferred === id, onChange: () => store.update((w) => { w.evaluation.preferred = id; }) }), h('span', {}, label)))),
      field('Why', h('textarea', { class: 'wb-input', rows: '4', value: ev.rationale || '', onInput: (e) => store.update((w) => { w.evaluation.rationale = e.target.value; }) }), 'In your words. This goes into the exported rationale and the decision.'),
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: () => actions.decisionFromEvaluation() }, 'Record as a decision'),
        h('button', { type: 'button', class: 'wb-btn', onClick: async () => { announce((await copy(doc())) ? 'Rationale copied.' : 'Copy failed.'); } }, icon('copy'), 'Copy rationale'),
        h('button', { type: 'button', class: 'wb-btn', onClick: () => download(`${project.id}-comparison.md`, doc(), 'text/markdown') }, icon('down'), 'Download .md')),
    ];
  }

  /* ---------- Accessibility ---------- */
  function a11yPanel() {
    const frame = stage.primary;
    const doc = frame?.doc;
    const list = h('div', { class: 'wb-findings' });
    const summary = h('p', { class: 'wb-summary', role: 'status' });
    const run = () => {
      mark(null);
      if (!doc || !doc.body) { summary.textContent = 'This application is served from another origin, so the Workbench cannot read its page.'; return; }
      findings = audit(doc);
      const fails = findings.filter((f) => f.level === 'fail').length;
      summary.textContent = findings.length ? `${fails} to fix, ${findings.length - fails} to review, on this screen as it is now.` : 'No findings from the automated checks on this screen as it is now.';
      clear(list).append(...findings.map((f) => h('button', { type: 'button', class: 'wb-finding', dataset: { level: f.level }, onClick: (e) => { mark(f.el); list.querySelectorAll('[aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); }, 'aria-pressed': 'false' },
        h('span', { class: 'wb-finding-level' }, icon(f.level === 'fail' ? 'alert' : 'info'), f.level === 'fail' ? 'Fix' : 'Review'),
        h('span', { class: 'wb-finding-title' }, f.title), h('span', { class: 'wb-finding-where' }, f.where), h('span', { class: 'wb-finding-detail' }, f.detail + ' WCAG ' + f.wcag + '.'))));
    };
    const key = state.view === 'compare' ? state.vs[0] : state.alt;
    const marks = store.work().checklist[key] || {};
    run();
    return [
      h('p', { class: 'wb-lede' }, `Checks run on the live screen in ${altName(key)}, in whatever scenario, viewport, and text size it is in now.`),
      h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-btn', onClick: () => { run(); announce(summary.textContent); } }, icon('reset'), 'Run again')),
      summary, list,
      h('p', { class: 'wb-note' }, icon('info'), h('span', {}, `${RULES} automated rules. Automated checks catch a minority of accessibility problems, so a clean result is not conformance.`)),
      h('h2', { class: 'wb-h' }, 'Check by hand'),
      h('div', { class: 'wb-stack' }, MANUAL.map((m) => h('label', { class: 'wb-check' }, h('input', { type: 'checkbox', checked: !!marks[m.id], onChange: (e) => store.update((w) => { (w.checklist[key] = w.checklist[key] || {})[m.id] = e.target.checked; }) }), h('span', {}, m.text)))),
    ];
  }

  /* ---------- Notes ---------- */
  function context() {
    return { view: state.view, alt: state.view === 'compare' ? state.vs.join(',') : state.alt, route: state.route, preset: state.preset, params: state.params, viewport: state.viewport, theme: state.theme, textScale: state.textScale, component: state.view === 'components' ? state.component : null };
  }
  function notesPanel() {
    const text = h('textarea', { class: 'wb-input', rows: '3', id: 'wb-note-text', placeholder: '' });
    const kind = select({ problem: 'Problem', observation: 'Observation', question: 'Question' }, 'problem', () => {}, { 'aria-label': 'Kind of note' });
    const list = h('ul', { class: 'wb-notes' });
    const draw = () => {
      const notes = store.work().notes;
      clear(list).append(...(notes.length ? notes.map((n) => h('li', { class: 'wb-notecard' },
        h('p', { class: 'wb-note-kind', dataset: { kind: n.kind } }, n.kind[0].toUpperCase() + n.kind.slice(1)),
        h('p', { class: 'wb-note-text' }, n.text),
        h('p', { class: 'wb-hint' }, [n.context.component ? 'Component ' + n.context.component : screenName(n.context.route), altName(n.context.alt.split(',')[0]), n.context.preset !== 'default' ? project.scenarios.presets.find((p) => p.id === n.context.preset)?.name || 'Custom scenario' : null, VIEWPORTS[n.context.viewport]?.name].filter(Boolean).join(' · ')),
        h('div', { class: 'wb-actions' },
          h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => actions.restore(n.context) }, 'Go there'),
          h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => { agentForm.problem = n.text; store.set({ tab: 'agent' }); } }, 'Send to agent'),
          h('button', { type: 'button', class: 'wb-linkbtn', 'aria-label': 'Delete note: ' + n.text.slice(0, 40), onClick: () => { store.update((w) => { w.notes = w.notes.filter((x) => x.id !== n.id); }); draw(); announce('Note deleted.'); } }, 'Delete')))) : [h('li', { class: 'wb-empty' }, h('p', {}, h('strong', {}, 'No notes yet.')), h('p', {}, 'When something on the screen looks wrong, write it here. The note keeps the screen, alternative, scenario, and viewport you were looking at.'))]));
    };
    const add = () => {
      if (!text.value.trim()) { text.focus(); return; }
      store.update((w) => { w.notes.unshift({ id: 'n' + Date.now(), kind: kind.value, text: text.value.trim(), date: today(), context: context() }); });
      text.value = ''; draw(); announce('Note saved.');
    };
    draw();
    return [
      h('p', { class: 'wb-lede' }, 'What you notice while using the product. Saved in this browser only.'),
      h('div', { class: 'wb-stack' }, h('label', { class: 'wb-field' }, h('span', { class: 'wb-label' }, 'What did you see?'), text),
        h('div', { class: 'wb-actions' }, kind, h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: add }, 'Save note'))),
      list,
    ];
  }

  /* ---------- Agent ---------- */
  function promptContext() {
    const alt = project.alternatives.find((a) => a.id === (state.view === 'compare' ? state.vs[0] : state.alt));
    const doc = stage.primary?.doc;
    const vp = VIEWPORTS[state.viewport];
    return {
      project, form: agentForm, alternative: state.view === 'components' ? null : alt,
      component: state.view === 'components' ? component() : null,
      screen: screenName(state.route), route: state.route,
      scenario: state.preset === 'custom' ? { name: 'Custom scenario' } : store.preset(), params: state.params,
      viewport: vp.w ? `${vp.name}, ${vp.w} × ${vp.h}` : 'Desktop, full width', theme: state.theme, textScale: state.textScale,
      findings: doc && doc.body ? audit(doc).filter((f) => f.level === 'fail') : [],
      decisions: store.work().decisions.filter((d) => d.status === 'accepted'),
    };
  }
  function agentPanel() {
    const out = h('textarea', { class: 'wb-input wb-prompt', rows: '14', readOnly: true, 'aria-label': 'Generated prompt', id: 'wb-prompt' });
    const refresh = () => { out.value = agentPrompt(promptContext()); };
    const text = (key, label, rows, hint) => field(label, h('textarea', { class: 'wb-input', rows: String(rows), value: agentForm[key], onInput: (e) => { agentForm[key] = e.target.value; refresh(); } }), hint);
    const toggle = (key, label) => h('label', { class: 'wb-check' }, h('input', { type: 'checkbox', checked: agentForm[key], onChange: (e) => { agentForm[key] = e.target.checked; refresh(); } }), h('span', {}, label));
    const ctx = promptContext();
    refresh();
    return [
      h('p', { class: 'wb-lede' }, 'Turn what you saw into instructions for a coding agent. Nothing is sent from here: copy the prompt and paste it into Claude Code.'),
      h('dl', { class: 'wb-context' },
        h('div', {}, h('dt', {}, ctx.component ? 'Component' : 'Screen'), h('dd', {}, ctx.component ? ctx.component.name : `${ctx.screen} `, ctx.component ? null : h('code', {}, ctx.route))),
        ctx.alternative ? h('div', {}, h('dt', {}, 'Alternative'), h('dd', {}, `${ctx.alternative.letter}, ${ctx.alternative.name}`)) : null,
        h('div', {}, h('dt', {}, 'Scenario'), h('dd', {}, ctx.scenario.name)),
        h('div', {}, h('dt', {}, 'Viewport'), h('dd', {}, ctx.viewport))),
      field('Short title', h('input', { class: 'wb-input', type: 'text', value: agentForm.title, onInput: (e) => { agentForm.title = e.target.value; refresh(); } })),
      text('problem', 'The problem', 3, 'What is wrong, for whom, and where you saw it.'),
      text('outcome', 'The outcome you want', 3, 'What should be true afterward. Leave the how to the agent.'),
      text('criteria', 'Acceptance criteria', 3, 'One a line. How you will know it is done.'),
      text('unchanged', 'Also leave unchanged', 2, 'Added to the project’s standing list.'),
      h('fieldset', { class: 'wb-criterion' }, h('legend', {}, 'Include'),
        toggle('useSystem', `Design system constraints (${project.guidelines.designSystem.length})`),
        toggle('useA11y', `Accessibility requirements (${project.guidelines.accessibility.length})`),
        toggle('useFindings', `Findings on this screen (${ctx.findings.length})`),
        toggle('useDecisions', `Accepted decisions (${ctx.decisions.length})`)),
      h('h2', { class: 'wb-h' }, 'Prompt'),
      out,
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: async () => { refresh(); announce((await copy(out.value)) ? 'Prompt copied.' : 'Copy failed. Select the text and copy it.'); } }, icon('copy'), 'Copy prompt'),
        h('button', { type: 'button', class: 'wb-btn', onClick: () => { refresh(); download(`${project.id}-change.md`, out.value, 'text/markdown'); } }, icon('down'), 'Download .md')),
      h('p', { class: 'wb-note' }, icon('info'), h('span', {}, 'No agent is connected to this page. What comes back is reviewed where the change lands; ', h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => actions.setView('agent-review') }, 'Agent Review'), ' is about that step.')),
    ];
  }

  function render() {
    /* Redrawing a panel must not drop the keyboard: if focus was inside,
       it goes back to the control in the same position. */
    const focusables = () => [...panel.querySelectorAll('button, select, input, textarea, summary')];
    const had = panel.contains(document.activeElement) ? focusables().indexOf(document.activeElement) : -1;
    tabs();
    mark(null);
    const draw = { context: state.view === 'components' ? propertiesPanel : state.view === 'compare' ? evaluatePanel : scenarioPanel, a11y: a11yPanel, notes: notesPanel, agent: agentPanel }[state.tab] || scenarioPanel;
    clear(panel).append(...draw().flat().filter(Boolean));
    if (had >= 0) focusables()[had]?.focus({ preventScroll: true });
  }

  bus.on('event', ({ name, detail }) => { events.push(name + (detail.id ? ' ' + detail.id : '')); if (state.tab === 'context' && state.view !== 'components' && state.view !== 'compare') render(); });
  bus.on('route', ({ frame, route }) => { if (frame === stage.primary) { events.push('route ' + route); if (state.tab === 'a11y' || state.tab === 'agent' || (state.tab === 'context' && !CONTEXT_NAME[state.view])) setTimeout(render, 450); } });
  bus.on('ready', () => { if (state.view === 'components') render(); });
  store.on(['tab', 'view', 'preset', 'params', 'component', 'vs', 'alt', 'theme', 'textScale', 'viewport'], (s, changed) => {
    /* A property edit redraws the frame, not the form being typed in. */
    if (changed.every((k) => ['theme', 'textScale', 'viewport'].includes(k)) && state.tab !== 'context' && state.tab !== 'a11y') return;
    if (state.tab === 'a11y') setTimeout(render, 500); else render();
  });

  return { el, render, agentForm };
}
