/* inspector.js -- the right panel. Four tabs, and the first one changes
   with what is in the workspace: the scenario for a screen or a journey,
   the properties for a component, the evaluation for a comparison. The
   other three are the same everywhere: accessibility findings, the
   designer's notes, and the prompt for a coding agent.

   WHAT IS WRITTEN DOWN STAYS WHERE IT WAS SEEN. A review is filed under
   the conditions on screen (conditions.js), a hand check under its screen
   and conditions, and a brief started from a note is aimed at the note's
   screen and conditions, not at wherever the designer has gone since.

   A panel is drawn when its tab opens and edits its own fields in place
   after that, so typing in one never redraws it. */

import { h, clear, icon, field, select, copy, download, announce } from './dom.js';
import { audit, mark, MANUAL, RULES } from './a11y.js';
import { agentPrompt, rationale } from './exports.js';
import { conditionOf, reviewed } from './conditions.js';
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
  const agentForm = { title: '', problem: '', outcome: '', criteria: '', unchanged: '', useSystem: true, useA11y: true, useFindings: true, useDecisions: true, target: null, from: null, decision: null };
  /* The width the product is laid out at in Fit, measured now. It goes into
     every record, because this panel opening is what changes it. */
  const paneWidth = () => (state.viewport === 'fit' && stage.primary?.box ? Math.round(stage.primary.box.clientWidth) || null : null);
  const here = () => conditionOf(project, { ...state, paneWidth: paneWidth() });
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
    const cond = here();
    const rec = ev.conditions[cond.key] || { ratings: {}, notes: {}, answers: {} };
    const alts = state.vs.map((id) => project.alternatives.find((a) => a.id === id)).filter(Boolean);
    /* The questions are the scenario's own when it has a different task
       (nothing waiting has no bank change to notice), else the review's. */
    const own = state.preset !== 'custom' ? store.preset() : null;
    const questions = own?.questions || project.review?.questions || [];
    const task = own?.task || project.review?.task;
    /* Every edit is filed under the conditions on screen. A record that
       ends up empty is dropped, so the list of what was reviewed stays true. */
    const write = (fn) => store.update((w) => {
      const all = w.evaluation.conditions;
      const r = (all[cond.key] = all[cond.key] || { ratings: {}, notes: {}, answers: {} });
      Object.assign(r, { label: cond.label, context: cond.context, route: state.route, vs: [...state.vs], date: today(), link: store.hash(), question: actions.evaluateQuestion?.() || '' });
      fn(r);
      if (!reviewed(r)) delete all[cond.key];
    });
    const put = (group, id, alt, value) => write((r) => { const x = (r[group][id] = r[group][id] || {}); if (value) x[alt] = value; else delete x[alt]; if (!Object.keys(x).length) delete r[group][id]; });
    const scale = (name, a, key, options, value, onPick) => h('div', { class: 'wb-rate', role: 'radiogroup', 'aria-label': `${name}, ${a.letter}, ${a.name}` }, h('span', { class: 'wb-rate-alt' }, a.letter),
      options.map(([v, label]) => h('label', { class: 'wb-rate-opt' }, h('input', { type: 'radio', name: `${key}-${a.id}`, value: v, checked: (value || '') === v, onChange: () => onPick(v) }), h('span', {}, label))));
    const question = (q) => h('fieldset', { class: 'wb-criterion wb-question' }, h('legend', {}, q.ask),
      alts.map((a) => scale(q.ask, a, 'q-' + q.id, [['', 'Not checked'], ['no', 'No'], ['partly', 'Partly'], ['yes', 'Yes']], rec.answers[q.id]?.[a.id], (v) => put('answers', q.id, a.id, v))));
    const criterion = (c) => h('fieldset', { class: 'wb-criterion' }, h('legend', {}, c.name), h('p', { class: 'wb-hint' }, c.ask),
      alts.map((a) => scale(c.name, a, 'r-' + c.id, [['', 'Not checked'], ['weak', 'Weak'], ['mixed', 'Mixed'], ['strong', 'Strong']], rec.ratings[a.id]?.[c.id], (v) => put('ratings', a.id, c.id, v))));
    const doc = () => rationale(project, store.work().evaluation, state.vs, { date: today() });
    const others = Object.entries(ev.conditions).filter(([k, r]) => k !== cond.key && reviewed(r));
    const directions = [[null, 'Not chosen yet'], ...project.alternatives.map((a) => [a.id, `${a.letter}, ${a.name}`]), ['combine', 'Combine elements'], ['iterate', 'Needs another iteration']];
    return [
      h('div', { class: 'wb-cond-now' }, h('p', { class: 'wb-hint' }, 'Reviewing in'), h('p', { class: 'wb-cond-label' }, cond.label),
        h('p', { class: 'wb-hint' }, 'What you record here is kept with these conditions. Change one and a separate record starts.')),
      h('h2', { class: 'wb-h' }, 'What you saw'),
      /* The question the comparison asks in these conditions, over the
         fields that answer it, and kept with what is written. */
      actions.evaluateQuestion ? h('p', { class: 'wb-eval-q' }, actions.evaluateQuestion()) : null,
      alts.map((a) => field(`${a.letter}, ${a.name}`, h('textarea', { class: 'wb-input', rows: '3', value: rec.notes[a.id] || '', onInput: (e) => write((r) => { r.notes[a.id] = e.target.value; }) }), 'Watch for: ' + a.watch)),
      questions.length ? h('h2', { class: 'wb-h' }, 'Questions for this task') : null,
      questions.length ? h('p', { class: 'wb-hint' }, `${task ? task + '. ' : ''}Answer from what you saw. Not checked is not a no.`) : null,
      questions.map(question),
      h('h2', { class: 'wb-h' }, 'Direction'),
      h('p', { class: 'wb-hint' }, 'Across everything you reviewed. The Workbench does not add anything up or pick one.'),
      h('div', { class: 'wb-stack', role: 'radiogroup', 'aria-label': 'Direction' }, directions.map(([id, label]) => h('label', { class: 'wb-check' },
        h('input', { type: 'radio', name: 'preferred', checked: ev.preferred === id, onChange: () => store.update((w) => { w.evaluation.preferred = id; }) }), h('span', {}, label)))),
      field('Why', h('textarea', { class: 'wb-input', rows: '4', value: ev.rationale || '', onInput: (e) => store.update((w) => { w.evaluation.rationale = e.target.value; }) }), 'In your words. For a combination, say which parts of which.'),
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'wb-btn wb-btn--primary', onClick: () => actions.decisionFromEvaluation() }, 'Record as a decision'),
        h('button', { type: 'button', class: 'wb-btn', onClick: async () => { announce((await copy(doc())) ? 'Rationale copied.' : 'Copy failed.'); } }, icon('copy'), 'Copy rationale'),
        h('button', { type: 'button', class: 'wb-btn', onClick: () => download(`${project.id}-comparison.md`, doc(), 'text/markdown') }, icon('down'), 'Download .md')),
      h('details', { class: 'wb-details wb-more' }, h('summary', {}, `Broader criteria (${project.criteria.length})`),
        h('div', { class: 'wb-stack wb-more-body' }, h('p', { class: 'wb-hint' }, 'A wider check of each alternative, in these conditions. Not checked is not a pass.'), project.criteria.map(criterion))),
      others.length ? h('h2', { class: 'wb-h' }, 'Also reviewed') : null,
      others.length ? h('ul', { class: 'wb-notes' }, others.map(([, r]) => h('li', { class: 'wb-notecard' }, h('p', { class: 'wb-note-text' }, r.label),
        r.link ? h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => { store.open(r.link); announce('Back in ' + r.label + '.'); } }, 'Go there')) : h('p', { class: 'wb-hint' }, 'Recorded before reviews were kept by condition.')))) : null,
    ];
  }

  /* ---------- Accessibility ---------- */
  function a11yPanel() {
    const list = h('div', { class: 'wb-findings' });
    const summary = h('p', { class: 'wb-summary', role: 'status' });
    const run = () => {
      /* The document as it is when the check runs. A frame that has not
         loaded yet still has the blank page it started with, and a check
         of that finds a page with no heading, no main, and no language. */
      const doc = stage.primary?.doc;
      mark(null);
      if (!doc || !doc.body) { summary.textContent = 'This application is served from another origin, so the Workbench cannot read its page.'; return; }
      findings = audit(doc);
      const fails = findings.filter((f) => f.level === 'fail').length;
      summary.textContent = findings.length ? `${fails} to fix, ${findings.length - fails} to review, on this screen as it is now.` : 'No findings from the automated checks on this screen as it is now.';
      clear(list).append(...findings.map((f) => h('button', { type: 'button', class: 'wb-finding', dataset: { level: f.level }, onClick: (e) => { mark(f.el); list.querySelectorAll('[aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); }, 'aria-pressed': 'false' },
        h('span', { class: 'wb-finding-level' }, icon(f.level === 'fail' ? 'alert' : 'info'), f.level === 'fail' ? 'Fix' : 'Review'),
        h('span', { class: 'wb-finding-title' }, f.title), h('span', { class: 'wb-finding-where' }, f.where), h('span', { class: 'wb-finding-detail' }, f.detail + ' WCAG ' + f.wcag + '.'))));
    };
    const alt = state.view === 'compare' ? state.vs[0] : state.alt;
    /* A check done by hand covers the screen and conditions it was done
       in, and nothing else. */
    const key = [alt, screenName(state.route), here().key].join('|');
    const marks = store.work().checklist[key] || {};
    run();
    return [
      h('p', { class: 'wb-lede' }, `Checks run on the live screen in ${altName(alt)}, in whatever scenario, viewport, and text size it is in now.`),
      h('div', { class: 'wb-actions' }, h('button', { type: 'button', class: 'wb-btn', onClick: () => { run(); announce(summary.textContent); } }, icon('reset'), 'Run again')),
      summary, list,
      h('p', { class: 'wb-note' }, icon('info'), h('span', {}, `${RULES} automated rules. Automated checks catch a minority of accessibility problems, so a clean result is not conformance.`)),
      h('h2', { class: 'wb-h' }, 'Check by hand'),
      h('p', { class: 'wb-hint' }, `Marks are kept for ${screenName(state.route)} in ${here().label}, and do not carry to another screen or condition.`),
      h('div', { class: 'wb-stack' }, MANUAL.map((m) => h('label', { class: 'wb-check' }, h('input', { type: 'checkbox', checked: !!marks[m.id], onChange: (e) => store.update((w) => { (w.checklist[key] = w.checklist[key] || {})[m.id] = e.target.checked; }) }), h('span', {}, m.text)))),
    ];
  }

  /* ---------- Notes ---------- */
  const briefStarted = () => ['title', 'problem', 'outcome', 'criteria'].some((k) => agentForm[k].trim());
  /* A brief from a note starts clean and is aimed at where the note was
     written. Leftovers from another problem would make a brief whose
     parts describe different things. */
  function briefFrom(n) {
    Object.assign(agentForm, { title: '', problem: n.text, outcome: '', criteria: '', unchanged: '', target: { ...n.context }, from: { date: n.date, kind: n.kind }, decision: null });
    store.set({ tab: 'agent' }); announce('New brief started, aimed at where the note was written.');
  }
  /* A brief from a decision starts from what the decision already says, and
     stays tied to it: the prompt reads the reason, the constraints, and the
     open questions off the decision as it stands. It is aimed at the design
     and conditions the decision was made in, when the decision has them. */
  function briefFromDecision(d, over = {}) {
    Object.assign(agentForm, { title: (d.title || '').replace(/^(Direction|Example): /, ''), problem: d.problem || '', outcome: d.direction || '', criteria: d.criteria || '', unchanged: '', target: d.target ? { ...d.target } : null, from: null, decision: d.id, ...over });
    return JSON.stringify(agentForm);
  }
  const briefDecision = () => store.work().decisions.find((d) => d.id === agentForm.decision) || null;
  function context() {
    return { view: state.view, alt: state.view === 'compare' ? state.vs.join(',') : state.alt, route: state.route, preset: state.preset, params: state.params, viewport: state.viewport, theme: state.theme, textScale: state.textScale, paneWidth: paneWidth(), component: state.view === 'components' ? state.component : null };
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
        h('p', { class: 'wb-hint' }, [n.context.component ? 'Component ' + n.context.component : screenName(n.context.route), altName(n.context.alt.split(',')[0]), n.context.preset !== 'default' ? project.scenarios.presets.find((p) => p.id === n.context.preset)?.name || 'Custom scenario' : null, VIEWPORTS[n.context.viewport]?.w ? VIEWPORTS[n.context.viewport].name : n.context.paneWidth ? `Pane width, ${n.context.paneWidth} px` : VIEWPORTS[n.context.viewport]?.name].filter(Boolean).join(' · ')),
        h('div', { class: 'wb-actions' },
          h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => actions.restore(n.context) }, 'Go there'),
          h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => briefFrom(n) }, 'Send to agent'),
          briefStarted() && agentForm.problem.trim() !== n.text ? h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => { agentForm.problem = [agentForm.problem.trim(), n.text].filter(Boolean).join('\n\n'); store.set({ tab: 'agent' }); announce('Note added to the brief you had started.'); } }, 'Add to current brief') : null,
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
    /* Where the brief is aimed: a saved screen and conditions if it has
       them, and otherwise the screen the designer is on. */
    const now = context();
    const c = agentForm.target || now;
    const live = !agentForm.target || (c.route === now.route && c.alt.split(',')[0] === now.alt.split(',')[0] && (c.component || null) === (now.component || null) && conditionOf(project, c).key === here().key);
    const comp = c.view === 'components' ? components().find((x) => x.id === c.component) || component() : null;
    const doc = stage.primary?.doc;
    const vp = VIEWPORTS[c.viewport] || VIEWPORTS.fit;
    return {
      project, form: agentForm, live, from: agentForm.target ? agentForm.from : null,
      alternative: comp ? null : project.alternatives.find((a) => a.id === c.alt.split(',')[0]), component: comp,
      screen: screenName(c.route), route: c.route,
      scenario: c.preset === 'custom' ? { name: 'Custom scenario' } : project.scenarios.presets.find((p) => p.id === c.preset) || project.scenarios.presets[0], params: c.params,
      viewport: vp.w ? `${vp.name}, ${vp.w} × ${vp.h}` : c.paneWidth ? `Fit to the pane, ${c.paneWidth} px wide` : 'Fit to the pane', theme: c.theme, textScale: c.textScale,
      /* Findings are read off the live screen, so they belong in the brief
         only while the live screen is the one the brief is aimed at. */
      findings: live && doc && doc.body ? audit(doc).filter((f) => f.level === 'fail') : [],
      decision: briefDecision(),
      /* A decision whose evidence came from more than one screen does not
         say by itself which screen the change is for. Until the designer
         picks one, the prompt says so and tells the agent to ask. */
      screens: !comp && (briefDecision()?.screens || []).length > 1 ? briefDecision().screens.map((route) => ({ route, name: screenName(route) })) : null,
      screenPicked: !!agentForm.target?.picked,
      decisions: store.work().decisions.filter((d) => d.status === 'accepted'),
    };
  }
  function agentPanel() {
    const out = h('textarea', { class: 'wb-input wb-prompt', rows: '14', readOnly: true, 'aria-label': 'Generated prompt', id: 'wb-prompt' });
    const refresh = () => { out.value = agentPrompt(promptContext()); };
    const text = (key, label, rows, hint) => field(label, h('textarea', { class: 'wb-input', rows: String(rows), value: agentForm[key], onInput: (e) => { agentForm[key] = e.target.value; refresh(); } }), hint);
    const toggle = (key, label) => h('label', { class: 'wb-check' }, h('input', { type: 'checkbox', checked: agentForm[key], onChange: (e) => { agentForm[key] = e.target.checked; refresh(); } }), h('span', {}, label));
    const ctx = promptContext();
    const others = ctx.decisions.filter((d) => d.id !== ctx.decision?.id);
    const carried = ctx.decision ? [['constraints', 'constraint'], ['questions', 'open question']].map(([k, word]) => { const n = (ctx.decision[k] || '').split('\n').filter((s) => s.trim()).length; return n ? `${n} ${word}${n === 1 ? '' : 's'}` : null; }).filter(Boolean) : [];
    refresh();
    return [
      h('p', { class: 'wb-lede' }, 'Turn what you saw into instructions for a coding agent. Nothing is sent from here: copy the prompt and paste it into Claude Code.'),
      h('dl', { class: 'wb-context' },
        h('div', {}, h('dt', {}, ctx.component ? 'Component' : 'Screen'), h('dd', {}, ctx.component ? ctx.component.name : `${ctx.screen} `, ctx.component ? null : h('code', {}, ctx.route))),
        ctx.alternative ? h('div', {}, h('dt', {}, 'Alternative'), h('dd', {}, `${ctx.alternative.letter}, ${ctx.alternative.name}`)) : null,
        h('div', {}, h('dt', {}, 'Scenario'), h('dd', {}, ctx.scenario.name)),
        h('div', {}, h('dt', {}, 'Viewport'), h('dd', {}, ctx.viewport))),
      ctx.decision ? h('p', { class: 'wb-note', id: 'wb-brief-decision' }, icon('info'), h('span', {}, `From the decision “${ctx.decision.title || 'Untitled decision'}”. The prompt carries its reason, what was observed${carried.length ? ', and its ' + carried.join(' and ') : ''}. `,
        h('span', { class: 'wb-actions wb-note-actions' }, h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => actions.openDecision(ctx.decision.id) }, 'Open the decision'),
          h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => { agentForm.decision = null; render(); announce('The brief no longer carries the decision.'); } }, 'Detach it')))) : null,
      ctx.screens ? h('div', { class: 'wb-note', id: 'wb-brief-screens' }, icon('info'), h('span', {},
        ctx.screenPicked ? `What was observed came from ${ctx.screens.length} screens. You aimed this brief at ${ctx.screen}. ` : `What was observed came from ${ctx.screens.length} screens, so the brief does not know which one this change is for. Pick one; until you do, the prompt tells the agent to ask. `,
        h('span', { class: 'wb-actions wb-note-actions' }, ctx.screens.map((x) => h('button', { type: 'button', class: 'wb-linkbtn', 'aria-pressed': String(ctx.screenPicked && x.route === ctx.route),
          onClick: () => { agentForm.target = { ...(agentForm.target || context()), route: x.route, picked: true }; render(); announce(`The brief is aimed at ${x.name}.`); } }, x.name))))) : null,
      agentForm.target
        ? h('p', { class: 'wb-note' }, icon('info'), h('span', {}, ctx.live ? 'Aimed at a saved screen and conditions, which are the ones you are on. ' : 'Aimed at a saved screen and conditions, not at the screen you are on now. ',
          h('span', { class: 'wb-actions wb-note-actions' }, ctx.live ? null : h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => actions.restore(agentForm.target) }, 'Go there'),
            h('button', { type: 'button', class: 'wb-linkbtn', onClick: () => { agentForm.target = null; agentForm.from = null; render(); announce('The brief now follows the screen you are on.'); } }, 'Use the current screen instead'))))
        : h('p', { class: 'wb-hint' }, 'Aimed at the screen you are on, and it follows you. A brief started from a note stays where the note was written.'),
      field('Short title', h('input', { class: 'wb-input', type: 'text', value: agentForm.title, onInput: (e) => { agentForm.title = e.target.value; refresh(); } })),
      text('problem', 'The problem', 3, 'What is wrong, for whom, and where you saw it.'),
      text('outcome', 'The outcome you want', 3, 'What should be true afterward. Leave the how to the agent.'),
      text('criteria', 'Acceptance criteria', 3, 'One a line. How you will know it is done.'),
      text('unchanged', 'Also leave unchanged', 2, 'Added to the project’s standing list.'),
      h('fieldset', { class: 'wb-criterion' }, h('legend', {}, 'Include'),
        toggle('useSystem', `Design system constraints (${project.guidelines.designSystem.length})`),
        toggle('useA11y', `Accessibility requirements (${project.guidelines.accessibility.length})`),
        toggle('useFindings', ctx.live ? `Findings on this screen (${ctx.findings.length})` : 'Findings on that screen (go there to include them)'),
        toggle('useDecisions', `${ctx.decision ? 'Other accepted decisions' : 'Accepted decisions'} (${others.length})`)),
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
  /* A link straight to Accessibility draws this panel before the product
     has drawn its first screen, so the check runs again once it has. */
  bus.on('ready', (frame) => { if (state.view === 'components') render(); else if (state.tab === 'a11y' && frame === stage.primary) setTimeout(render, 450); });
  store.on(['tab', 'view', 'preset', 'params', 'component', 'vs', 'alt', 'theme', 'textScale', 'viewport'], (s, changed) => {
    /* A property edit redraws the frame, not the form being typed in. */
    if (changed.every((k) => ['theme', 'textScale', 'viewport'].includes(k)) && state.tab !== 'context' && state.tab !== 'a11y') return;
    if (state.tab === 'a11y') setTimeout(render, 500); else render();
  });

  /* The tour's example brief. It is left alone if the designer has started
     one, and removed afterward unless they changed it. */
  function fillExample(values) { if (briefStarted()) return null; Object.assign(agentForm, values); return JSON.stringify(agentForm); }
  function clearExample(was) { if (was && JSON.stringify(agentForm) === was) Object.assign(agentForm, { title: '', problem: '', outcome: '', criteria: '', unchanged: '', target: null, from: null, decision: null }); if (state.tab === 'agent') render(); }

  return { el, render, agentForm, fillExample, clearExample, briefFromDecision, briefStarted };
}
