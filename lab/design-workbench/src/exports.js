import { localDate } from './dom.js';
/* exports.js -- everything the Workbench writes for someone else to read:
   the prompt for a coding agent, the comparison rationale, and the decision
   log. Pure functions of plain data, so each can be tested without a
   browser and reused without the shell. */

const list = (items) => items.filter(Boolean).map((x) => '- ' + x).join('\n');
const lines = (text) => (text || '').split('\n').map((s) => s.replace(/^[-*\s]+/, '').trim()).filter(Boolean);
const scenarioLine = (ctx) => [
  `${ctx.scenario.name}${ctx.scenario.about ? ' (' + ctx.scenario.about.replace(/\.$/, '') + ')' : ''}`,
  Object.entries(ctx.params || {}).map(([k, v]) => `${k}: ${v}`).join(', '),
].filter(Boolean).join('. Parameters: ');

/* A prompt a designer can paste into Claude Code as it stands. It is
   written to be acted on: where to look, what is wrong, what done looks
   like, what the system requires, and what to leave alone. Sections with
   nothing in them are left out instead of printed empty. */
export function agentPrompt(ctx) {
  const { project, form } = ctx;
  const section = (title, body) => (body && body.trim() ? `## ${title}\n\n${body.trim()}\n` : '');
  /* A brief started from a decision carries the decision: the reason, what
     was seen, what it must not break, and what is still unknown. Without
     them the agent gets the instruction and none of the judgment. */
  const d = ctx.decision;
  const others = (ctx.decisions || []).filter((x) => !d || x.id !== d.id);
  const where = [
    d ? `Carries out a design decision recorded on ${d.date}: **${d.title || 'Untitled decision'}** (${(STATUS[d.status] || 'Proposed').toLowerCase()}).` : null,
    ctx.from ? `Observed on ${ctx.from.date}, and recorded as a ${ctx.from.kind} in the designer’s notes. The details below are where it was observed.` : null,
    ctx.component ? `Component: **${ctx.component.name}** (${ctx.component.source})` : `Screen: **${ctx.screen}** at route \`${ctx.route}\``,
    ctx.screens?.length > 1 ? (ctx.screenPicked
      ? `The observations behind it were made on ${ctx.screens.length} screens (${ctx.screens.map((x) => `${x.name}, \`${x.route}\``).join('; ')}). The designer chose the screen above.`
      : `The observations behind it were made on ${ctx.screens.length} screens (${ctx.screens.map((x) => `${x.name}, \`${x.route}\``).join('; ')}), and the designer has not said which one this change is for. Before changing anything, ask which screen it is.`) : null,
    ctx.alternative ? `${d && d.chosen === ctx.alternative.id ? 'Chosen design alternative' : 'Design alternative'}: **${ctx.alternative.letter}, ${ctx.alternative.name}** (${ctx.alternative.source})` : null,
    `Scenario: ${scenarioLine(ctx)}`,
    `Viewport: ${ctx.viewport}${ctx.theme === 'dark' ? ', dark theme' : ', light theme'}${ctx.textScale !== 1 ? `, text at ${Math.round(ctx.textScale * 100)} percent` : ''}`,
  ];
  const findings = (ctx.findings || []).map((f) => `${f.title} on ${f.where} (WCAG ${f.wcag}). ${f.detail}`);
  const criteria = lines(form.criteria);
  return [
    `# Design change: ${form.title?.trim() || (ctx.component ? ctx.component.name : ctx.screen)}\n`,
    `You are changing ${project.name}. A product designer reviewed the working software and is asking for the change below. Make only this change.\n`,
    section('Where', list(where)),
    section('The problem', form.problem),
    section('The outcome wanted', form.outcome),
    d ? section('Why it was decided', [d.reasoning?.trim(), lines(d.evidence).length ? 'What the designer observed:\n\n' + list(lines(d.evidence)) : ''].filter(Boolean).join('\n\n')) : '',
    section('Acceptance criteria', criteria.length ? list(criteria.map((c) => '[ ] ' + c)) : ''),
    d ? section('Constraints from the decision', lines(d.constraints).length ? 'The change must not break these.\n\n' + list(lines(d.constraints)) : '') : '',
    d ? section('Open questions', lines(d.questions).length ? 'The designer has not answered these. Do not settle them yourself. If the change depends on one, stop and ask.\n\n' + list(lines(d.questions)) : '') : '',
    form.useSystem ? section('Design system constraints', list(project.guidelines.designSystem)) : '',
    form.useA11y ? section('Accessibility requirements', list(project.guidelines.accessibility) + (findings.length && form.useFindings ? '\n\nThe Workbench’s automated checks found these on this screen. Fix the ones this change touches, and do not make any worse:\n\n' + list(findings) : '')) : '',
    others.length && form.useDecisions ? section('Decisions already made', 'These were decided by the designer and recorded. Do not reopen them.\n\n' + list(others.map((x) => `**${x.title}**: ${x.direction}${x.reasoning ? ' Because ' + x.reasoning.replace(/^[A-Z]/, (ch) => ch.toLowerCase()) : ''}${lines(x.constraints).length ? ' Must not break: ' + lines(x.constraints).join('; ') + '.' : ''}`))) : '',
    section('Leave unchanged', list([...project.guidelines.unchanged, ...lines(form.unchanged)])),
    section('When you are done', list([
      'Say which files you changed and why, in one line each.',
      'Say how you checked each acceptance criterion, and name any you could not check.',
      'If the change needs something this prompt rules out, stop and ask instead of working around it.',
    ])),
  ].filter(Boolean).join('\n');
}

const RATING = { strong: 'Strong', mixed: 'Mixed', weak: 'Weak' };

/* The comparison, as the designer left it. No totals and no winner by
   arithmetic: the preferred direction is whatever they chose, with the
   reasons they wrote. */
const ANSWER = { yes: 'Yes', partly: 'Partly', no: 'No' };
export const DIRECTIONS = { combine: 'Combine elements of the alternatives', iterate: 'Needs another iteration' };
const table = (first, alts, rows) => `| ${first} | ${alts.map((a) => `${a.letter}, ${a.name}`).join(' | ')} |\n|---|${alts.map(() => '---').join('|')}|\n${rows.join('\n')}`;
/* Every question a review can hold: the review's own and any a scenario
   brings for a different task. An answer is stored by question id. */
const allQuestions = (project) => [...(project.review?.questions || []), ...(project.scenarios?.presets || []).flatMap((p) => p.questions || [])]
  .filter((q, i, all) => all.findIndex((x) => x.id === q.id) === i);
const altsIn = (project, records, compared) => project.alternatives.filter((a) => compared.includes(a.id) || records.some((r) => r.notes?.[a.id]?.trim() || Object.keys(r.ratings?.[a.id] || {}).length || Object.values(r.answers || {}).some((q) => q[a.id])));

/* One review, as the designer left it, under the conditions it was made
   in. Empty parts are left out. */
function reviewSection(project, record, alts) {
  const seen = alts.filter((a) => record.notes?.[a.id]?.trim()).map((a) => `**${a.letter}, ${a.name}.** ${record.notes[a.id].trim()}`);
  const asked = allQuestions(project).filter((q) => alts.some((a) => record.answers?.[q.id]?.[a.id]));
  const rated = project.criteria.filter((c) => alts.some((a) => record.ratings?.[a.id]?.[c.id]));
  return [
    `### In: ${record.label}\n`,
    record.question ? `**What was evaluated.** ${record.question}\n` : '',
    seen.length ? '**What I saw.**\n\n' + seen.join('\n\n') + '\n' : '',
    asked.length ? table('Question', alts, asked.map((q) => `| ${q.ask} | ${alts.map((a) => ANSWER[record.answers[q.id][a.id]] || 'Not checked').join(' | ')} |`)) + '\n' : '',
    rated.length ? table('Criterion', alts, rated.map((c) => `| ${c.name} | ${alts.map((a) => RATING[record.ratings?.[a.id]?.[c.id]] || 'Not checked').join(' | ')} |`)) + '\n' : '',
  ].filter(Boolean).join('\n');
}

/* The comparison, as the designer left it. No totals and no winner by
   arithmetic: the direction is whatever they chose, with the reasons they
   wrote. Every reading is printed under the conditions it was made in. */
export function rationale(project, evaluation, compared, context) {
  const records = Object.values(evaluation.conditions || {});
  const alts = altsIn(project, records, compared);
  const pref = project.alternatives.find((a) => a.id === evaluation.preferred);
  const why = evaluation.rationale?.trim() ? ' ' + evaluation.rationale.trim() : '';
  return [
    `# Design comparison: ${project.name}\n`,
    `Exported on ${context.date}.${project.review?.task ? ` The task: ${project.review.task}.` : ''}${project.review?.same ? ' ' + project.review.same : ''}\n`,
    '## Alternatives\n',
    alts.map((a) => `### ${a.letter}, ${a.name}\n\n${a.summary ? a.summary + '\n\n' : ''}**Hypothesis.** ${a.hypothesis}\n\n**What to watch for.** ${a.watch}`).join('\n\n') + '\n',
    '## What was observed\n',
    records.length ? 'These are the designer’s readings, not scores. They are not added up. Each set belongs to the conditions named above it.\n' : 'Nothing recorded yet.\n',
    ...records.map((r) => reviewSection(project, r, alts)),
    '## Direction\n',
    pref ? `**${pref.letter}, ${pref.name}.**${why}` : DIRECTIONS[evaluation.preferred] ? `**${DIRECTIONS[evaluation.preferred]}.**${why}` : 'Not chosen yet.' + why,
    '',
  ].join('\n');
}

/* What a decision carries over from a review: one line for each thing
   observed, each starting with where it was observed. */
export function evidence(project, evaluation, compared) {
  const records = Object.values(evaluation.conditions || {});
  const alts = altsIn(project, records, compared);
  return records.flatMap((r) => [
    ...alts.filter((a) => r.notes?.[a.id]?.trim()).map((a) => `In ${r.label}, ${a.letter}, ${a.name}: ${r.notes[a.id].trim().replace(/\s*\n\s*/g, ' ')}`),
    ...allQuestions(project).filter((q) => alts.some((a) => r.answers?.[q.id]?.[a.id])).map((q) => `In ${r.label}, ${q.ask} ${alts.filter((a) => r.answers[q.id][a.id]).map((a) => `${a.letter}, ${a.name}: ${ANSWER[r.answers[q.id][a.id]].toLowerCase()}`).join(', ')}.`),
  ]).join('\n');
}

const STATUS = { proposed: 'Proposed', accepted: 'Accepted', superseded: 'Superseded' };

export function decisionMarkdown(d) {
  const part = (title, body, asList) => (body && body.trim() ? `**${title}**\n\n${asList ? list(lines(body)) : body.trim()}\n` : '');
  return [
    `## ${d.title || 'Untitled decision'}\n`,
    `${STATUS[d.status] || 'Proposed'} on ${d.date}.\n`,
    part('Problem', d.problem),
    part('Alternatives considered', d.alternatives, true),
    part('What was observed', d.evidence, true),
    part('Decision', d.direction),
    part('Why', d.reasoning),
    part('Constraints', d.constraints, true),
    part('Open questions', d.questions, true),
    part('Acceptance criteria', d.criteria, true),
  ].filter(Boolean).join('\n');
}

export const decisionsMarkdown = (project, decisions) => `# Design decisions: ${project.name}\n\nRecorded in Design Workbench. Newest first.\n\n${decisions.map(decisionMarkdown).join('\n---\n\n')}`;

export const decisionsJson = (project, decisions) => JSON.stringify({ project: project.id, exported: localDate(), decisions }, null, 2);

/* The accepted decisions as standing rules, in the form an agent
   instruction file (CLAUDE.md, AGENTS.md) takes: an instruction, then the
   reason, so the next agent can apply it to a case nobody wrote down. */
export function guidelines(project, decisions) {
  const accepted = decisions.filter((d) => d.status === 'accepted');
  if (!accepted.length) return `## Design decisions for ${project.name}\n\nNo accepted decisions yet.\n`;
  return `## Design decisions for ${project.name}\n\nA product designer made these decisions after comparing working alternatives. Follow them. If a task conflicts with one, stop and say so instead of deciding again.\n\n${accepted.map((d) => `- **${d.direction?.trim() || d.title}**${d.reasoning?.trim() ? ` Why: ${d.reasoning.trim()}` : ''}${lines(d.constraints).length ? ` Constraints: ${lines(d.constraints).join('; ')}.` : ''} (${d.title}, ${d.date})`).join('\n')}\n`;
}
