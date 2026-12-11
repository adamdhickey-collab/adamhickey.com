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
  const where = [
    ctx.component ? `Component: **${ctx.component.name}** (${ctx.component.source})` : `Screen: **${ctx.screen}** at route \`${ctx.route}\``,
    ctx.alternative ? `Design alternative: **${ctx.alternative.letter}, ${ctx.alternative.name}** (${ctx.alternative.source})` : null,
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
    section('Acceptance criteria', criteria.length ? list(criteria.map((c) => '[ ] ' + c)) : ''),
    form.useSystem ? section('Design system constraints', list(project.guidelines.designSystem)) : '',
    form.useA11y ? section('Accessibility requirements', list(project.guidelines.accessibility) + (findings.length && form.useFindings ? '\n\nThe Workbench’s automated checks found these on this screen. Fix the ones this change touches, and do not make any worse:\n\n' + list(findings) : '')) : '',
    ctx.decisions?.length && form.useDecisions ? section('Decisions already made', 'These were decided by the designer and recorded. Do not reopen them.\n\n' + list(ctx.decisions.map((d) => `**${d.title}**: ${d.direction}${d.reasoning ? ' Because ' + d.reasoning.replace(/^[A-Z]/, (c) => c.toLowerCase()) : ''}`))) : '',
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
export function rationale(project, evaluation, compared, context) {
  const alts = compared.map((id) => project.alternatives.find((a) => a.id === id)).filter(Boolean);
  const pref = project.alternatives.find((a) => a.id === evaluation.preferred);
  const head = `| Criterion | ${alts.map((a) => `${a.letter}, ${a.name}`).join(' | ')} |\n|---|${alts.map(() => '---').join('|')}|`;
  const rows = project.criteria.map((c) => `| ${c.name} | ${alts.map((a) => RATING[evaluation.ratings?.[a.id]?.[c.id]] || 'Not rated').join(' | ')} |`).join('\n');
  return [
    `# Design comparison: ${project.name}\n`,
    `Compared on ${context.date} in the ${context.scenario} scenario at the ${context.viewport} viewport.\n`,
    '## Alternatives\n',
    alts.map((a) => `### ${a.letter}, ${a.name}\n\n**Hypothesis.** ${a.hypothesis}\n\n**What to watch for.** ${a.watch}${evaluation.notes?.[a.id]?.trim() ? `\n\n**What I saw.** ${evaluation.notes[a.id].trim()}` : ''}`).join('\n\n') + '\n',
    '## Reading by criterion\n',
    'These are the designer’s readings, not scores. They are not added up.\n',
    head + '\n' + rows + '\n',
    '## Preferred direction\n',
    pref ? `**${pref.letter}, ${pref.name}.**${evaluation.rationale?.trim() ? ' ' + evaluation.rationale.trim() : ''}` : 'Not chosen yet.' + (evaluation.rationale?.trim() ? ' ' + evaluation.rationale.trim() : ''),
    '',
  ].join('\n');
}

const STATUS = { proposed: 'Proposed', accepted: 'Accepted', superseded: 'Superseded' };

export function decisionMarkdown(d) {
  const part = (title, body, asList) => (body && body.trim() ? `**${title}**\n\n${asList ? list(lines(body)) : body.trim()}\n` : '');
  return [
    `## ${d.title || 'Untitled decision'}\n`,
    `${STATUS[d.status] || 'Proposed'} on ${d.date}.\n`,
    part('Problem', d.problem),
    part('Alternatives considered', d.alternatives, true),
    part('Decision', d.direction),
    part('Why', d.reasoning),
    part('Constraints', d.constraints, true),
    part('Open questions', d.questions, true),
    part('Acceptance criteria', d.criteria, true),
  ].filter(Boolean).join('\n');
}

export const decisionsMarkdown = (project, decisions) => `# Design decisions: ${project.name}\n\nRecorded in Design Workbench. Newest first.\n\n${decisions.map(decisionMarkdown).join('\n---\n\n')}`;

export const decisionsJson = (project, decisions) => JSON.stringify({ project: project.id, exported: new Date().toISOString().slice(0, 10), decisions }, null, 2);

/* The accepted decisions as standing rules, in the form an agent
   instruction file (CLAUDE.md, AGENTS.md) takes: an instruction, then the
   reason, so the next agent can apply it to a case nobody wrote down. */
export function guidelines(project, decisions) {
  const accepted = decisions.filter((d) => d.status === 'accepted');
  if (!accepted.length) return `## Design decisions for ${project.name}\n\nNo accepted decisions yet.\n`;
  return `## Design decisions for ${project.name}\n\nA product designer made these decisions after comparing working alternatives. Follow them. If a task conflicts with one, stop and say so instead of deciding again.\n\n${accepted.map((d) => `- **${d.direction?.trim() || d.title}**${d.reasoning?.trim() ? ` Why: ${d.reasoning.trim()}` : ''}${lines(d.constraints).length ? ` Constraints: ${lines(d.constraints).join('; ')}.` : ''} (${d.title}, ${d.date})`).join('\n')}\n`;
}
