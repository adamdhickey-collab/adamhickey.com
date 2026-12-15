/* conditions.js -- the conditions a screen was looked at in: the scenario,
   the viewport, the text size, and the theme.

   WHY THIS IS ITS OWN THING. An observation is only worth keeping with the
   conditions it was made in. A rating given on a full queue says nothing
   about an empty one, and a note about a 320-pixel screen is not a note
   about a laptop. So everything the designer writes down is filed under
   the conditions on screen when they wrote it, and everything exported
   reads them from the record, never from wherever the designer is now. */

import { VIEWPORTS } from './stage.js';

const sorted = (params) => Object.entries(params || {}).sort(([a], [b]) => a.localeCompare(b));

export function scenarioName(project, c) {
  return c.preset === 'custom' ? 'Custom scenario' : project.scenarios.presets.find((p) => p.id === c.preset)?.name || project.scenarios.presets[0].name;
}

/* Fit has no size of its own: the product is laid out for whatever the
   pane measures, and opening a panel narrows the pane. So a record made in
   Fit carries the width it was measured at, and says it. */
export function viewportName(id, short, paneWidth) {
  const v = VIEWPORTS[id] || VIEWPORTS.fit;
  return v.w ? (short ? `${v.name}, ${v.w} px` : `${v.name}, ${v.w} × ${v.h}`) : paneWidth ? `Pane width, ${paneWidth} px` : 'Pane width';
}

/* `s` is the Workbench's state, or a context saved from it. */
export function conditionOf(project, s) {
  const context = { preset: s.preset || 'default', params: { ...(s.params || {}) }, viewport: s.viewport || 'fit', textScale: s.textScale || 1, theme: s.theme || 'light' };
  if (context.viewport === 'fit' && s.paneWidth) context.paneWidth = s.paneWidth;
  const scenario = context.preset === 'custom' ? 'custom:' + JSON.stringify(sorted(context.params)) : context.preset;
  const parts = [scenarioName(project, context), viewportName(context.viewport, true, context.paneWidth), `${Math.round(context.textScale * 100)}% text`];
  if (context.theme === 'dark') parts.push('Dark theme');
  return { key: [scenario, context.viewport, context.textScale, context.theme].join('|'), label: parts.join(' · '), parts, context };
}

/* A review record is worth listing only once something is in it. */
export function reviewed(record) {
  const any = (o) => Object.values(o || {}).some((v) => (typeof v === 'string' ? v.trim() : v && Object.keys(v).length));
  return any(record?.ratings) || any(record?.notes) || any(record?.answers);
}
