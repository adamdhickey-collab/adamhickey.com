/* client.js -- the application's side of the Workbench protocol.

   An application that wants to be driven by Design Workbench imports this
   one file. It has no dependency on the Workbench shell and none on any
   framework: it listens for messages from the parent window and posts a few
   back. An application that never imports it still loads in a frame; it
   just can't be told which scenario or alternative to show.

   THE PROTOCOL, every message an object with source: 'design-workbench'.

   Workbench -> application
     configure  { config: { alternative, theme, textScale, params, route, props } }
     navigate   { route }             go to a route, without echoing it back
     action     { action }            repeat an action another frame performed
     reset      {}                    return to the starting state

   Application -> Workbench
     ready      { manifest }          sent once; the Workbench answers with configure
     route      { route, title }      the application navigated
     event      { name, detail }      something a journey can wait for
     action     { action }            the person did something worth mirroring

   `params` is the scenario: plain keys the application defines and the
   project file registers (user, data, network, validation, ...). The
   Workbench never interprets them. */

const SOURCE = 'design-workbench';

/* Theme and text size are presentation every application gets for free:
   a data-theme attribute on <html>, and a root font size, so an
   application sized in rem scales the way browser zoom would. */
export function applyPresentation({ theme, textScale } = {}) {
  const el = document.documentElement;
  if (theme) el.dataset.theme = theme;
  if (textScale) el.style.fontSize = Math.round(textScale * 100) + '%';
}

/* A served application can also be configured by its address, so a state
   can be linked to or opened outside the Workbench:
   ?alt=focus&theme=dark&scale=1.5&s.user=restricted#/payments/PAY-2041 */
export function configFromLocation(loc = window.location) {
  const q = new URLSearchParams(loc.search);
  const params = {};
  q.forEach((value, key) => { if (key.startsWith('s.')) params[key.slice(2)] = value; });
  return {
    alternative: q.get('alt') || undefined,
    theme: q.get('theme') || undefined,
    textScale: Number(q.get('scale')) || undefined,
    params,
    route: loc.hash.startsWith('#/') ? loc.hash.slice(1) : undefined,
  };
}

export function connectWorkbench(handlers = {}) {
  const embedded = window.parent !== window;
  const post = (type, payload = {}) => { if (embedded) window.parent.postMessage({ source: SOURCE, type, ...payload }, '*'); };

  window.addEventListener('message', (e) => {
    const m = e.data;
    if (e.source !== window.parent || !m || m.source !== SOURCE) return;
    if (m.type === 'configure') { applyPresentation(m.config); handlers.onConfigure?.(m.config); }
    if (m.type === 'navigate') handlers.onNavigate?.(m.route);
    if (m.type === 'action') handlers.onAction?.(m.action);
    if (m.type === 'reset') handlers.onReset?.();
  });

  return {
    embedded,
    ready: (manifest = {}) => post('ready', { manifest }),
    route: (route, title) => post('route', { route, title }),
    event: (name, detail = {}) => post('event', { name, detail }),
    action: (action) => post('action', { action }),
  };
}

/* Reads the custom properties an application declares on :root and on
   [data-theme="dark"], so the Workbench can list its design tokens from the
   stylesheet instead of from a second copy. Same-origin stylesheets only. */
export function collectTokens(prefix = '--') {
  const tokens = new Map();
  const read = (rule) => {
    if (rule.cssRules && !rule.selectorText) { [...rule.cssRules].forEach(read); return; }
    const sel = rule.selectorText || '';
    const theme = /data-theme=["']?dark/.test(sel) ? 'dark' : /^(:root|html)\b/.test(sel.trim()) ? 'light' : null;
    if (!theme || !rule.style) return;
    for (const name of rule.style) {
      if (!name.startsWith(prefix)) continue;
      const entry = tokens.get(name) || { name };
      entry[theme] = rule.style.getPropertyValue(name).trim();
      tokens.set(name, entry);
    }
  };
  for (const sheet of document.styleSheets) {
    try { [...sheet.cssRules].forEach(read); } catch { /* cross-origin sheet */ }
  }
  return [...tokens.values()];
}
