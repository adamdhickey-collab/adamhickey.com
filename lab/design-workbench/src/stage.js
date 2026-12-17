/* stage.js -- the live experience. Each alternative on screen is the real
   application running in its own frame; the stage sizes the frames, tells
   them what to show, and relays what they report.

   WHY FRAMES. A frame is a real viewport, so the application's own media
   queries answer a 390px preview the way they would answer a phone; its
   styles and scripts cannot leak into the Workbench or the other way; and
   two alternatives can run side by side without knowing about each other.
   It is also the only arrangement that works for an application the
   Workbench did not build.

   The stage speaks the protocol in client.js and nothing else. */

import { h, clear } from './dom.js';

export const VIEWPORTS = {
  fit: { name: 'Fit', hint: 'The product lays itself out for the width of the pane' },
  desktop: { name: 'Desktop', w: 1280, h: 800 },
  tablet: { name: 'Tablet', w: 768, h: 1024 },
  mobile: { name: 'Mobile', w: 390, h: 844 },
  small: { name: 'Small', w: 320, h: 568 },
};

const SOURCE = 'design-workbench';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* The page built around an application that ships as a module. Relative
   addresses resolve against the Workbench's own page. */
function documentFor(app, config) {
  const d = app.document;
  return `<!doctype html><html lang="${esc(d.lang || 'en')}" data-theme="${esc(config.theme)}" style="font-size:${Math.round(config.textScale * 100)}%"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(d.title || 'Application')}</title>${(d.styles || []).map((s) => `<link rel="stylesheet" href="${esc(s)}">`).join('')}</head><body><script type="module" src="${esc(d.module)}"></script></body></html>`;
}

function urlFor(app, config) {
  const u = new URL(app.url, location.href);
  if (config.alternative) u.searchParams.set('alt', config.alternative);
  u.searchParams.set('theme', config.theme);
  u.searchParams.set('scale', String(config.textScale));
  Object.entries(config.params || {}).forEach(([k, v]) => u.searchParams.set('s.' + k, v));
  if (config.route) u.hash = '#' + config.route;
  return u.toString();
}

class AppFrame {
  constructor(project, alt, config, picker = null) {
    this.alt = alt;
    this.config = config;
    this.ready = false;
    this.route = config.route;
    this.manifest = null;
    const title = `${project.name}${alt ? `, alternative ${alt.letter}: ${alt.name}` : ''}`;
    this.iframe = h('iframe', { class: 'wb-iframe', title });
    if (project.app.document) this.iframe.srcdoc = documentFor(project.app, config);
    else this.iframe.src = urlFor(project.app, config);
    this.size = h('span', { class: 'wb-frame-size' });
    /* Whether each thing a comparison is about is on this pane's screen
       (stage's `find`). Empty when the project names nothing to find. */
    this.find = h('span', { class: 'wb-frame-find' });
    this.about = alt?.summary ? h('p', { class: 'wb-frame-about' }, alt.summary) : null;
    /* The pane says which design it is and, in a line under the name, what
       that design is trying: the letter alone assumed the visitor already
       knew the three strategies. In a comparison the name is the picker
       for this pane (main.js, pick), so the choice is made where it shows. */
    const name = picker ? h('span', { class: 'wb-frame-name wb-frame-name--pick' }, picker)
      : alt ? h('span', { class: 'wb-frame-name' }, h('b', {}, alt.letter), ' ', alt.name) : null;
    this.caption = h('figcaption', { class: 'wb-frame-cap' },
      h('div', { class: 'wb-frame-head' }, name, h('span', { class: 'wb-frame-meta' }, this.find, this.size)),
      this.about);
    this.box = h('div', { class: 'wb-frame-box' }, this.iframe);
    this.el = h('figure', { class: 'wb-frame', dataset: { alt: alt ? alt.id : '' } }, this.caption, this.box);
  }
  post(type, payload = {}) { if (this.ready) this.iframe.contentWindow?.postMessage({ source: SOURCE, type, ...payload }, '*'); }
  configure(config) { this.config = { ...this.config, ...config }; this.post('configure', { config: this.config }); }
  /* Reachable only when the application is served from the Workbench's own
     origin; the accessibility checks and the token reader need it. */
  get doc() { try { return this.iframe.contentDocument; } catch { return null; } }
}

export function createStage(store, bus) {
  const { state, project } = store;
  const el = h('div', { class: 'wb-stage', dataset: { viewport: state.viewport } });
  let frames = [];
  let shown = '';
  let picker = null;

  const alts = () => (state.view === 'compare' ? state.vs : [state.alt]).map((id) => project.alternatives.find((a) => a.id === id)).filter(Boolean);

  const configFor = (alt) => ({
    alternative: alt?.id, theme: state.theme, textScale: state.textScale, params: state.params,
    route: state.view === 'components' ? '/~component/' + state.component : state.route,
    props: state.props || {}, home: project.home,
  });

  function build() {
    const list = alts();
    const sig = list.map((a) => a.id).join(',');
    if (sig === shown) return false;
    shown = sig;
    frames = list.map((alt, i) => new AppFrame(project, alt, configFor(alt), state.view === 'compare' && picker ? picker(i) : null));
    clear(el).append(...frames.map((f) => f.el));
    el.dataset.count = String(frames.length);
    size();
    return true;
  }

  /* WHAT A COMPARISON IS ABOUT, PER PANE. The project may name a screen
     worth comparing on (review.focus). On it, a pane's line says where its
     design puts things in place of the design's general summary, and the
     pane reports whether the thing to find is on its screen. The second is
     measured in the running page, so it stays true at any viewport and
     text size, and as the page is scrolled. */
  const focusFor = (route) => state.view !== 'compare' ? null : (project.review?.focus || []).find((x) => String(route || '').startsWith(x.route)
    && Object.entries(x.when || {}).every(([k, v]) => (state.params[k] || Object.keys(project.scenarios.dimensions[k]?.options || {})[0]) === v)) || null;
  function annotate() {
    frames.forEach((f) => {
      const focus = focusFor(f.route);
      const line = focus?.differs?.[f.alt?.id] || f.alt?.summary || '';
      if (f.about && f.about.textContent !== line) f.about.textContent = line;
    });
  }
  /* A project names one thing to find or a list of them. Each is reported
     on its own, so a pane can say that one is on screen and another is not. */
  function find() {
    frames.forEach((f) => {
      const focus = focusFor(f.route);
      const doc = focus?.find && !f.el.hidden ? f.doc : null;
      const parts = (doc ? [].concat(focus.find) : []).map((want) => {
        const target = doc.querySelector(want.selector);
        if (!target) return null;
        const r = target.getBoundingClientRect(); const vh = doc.documentElement.clientHeight;
        return r.top >= vh - 8 ? [`${want.name} is further down ↓`, 'out'] : r.bottom <= 8 ? [`${want.name} is further up ↑`, 'out'] : [`${want.name} in view`, 'in'];
      }).filter(Boolean);
      const text = parts.map(([words]) => words).join(' · ');
      if (f.find.textContent === text) return;
      clear(f.find).append(...parts.flatMap(([words, where], i) => [i ? ' · ' : '', h('span', { dataset: { where } }, words)]));
    });
  }
  let finding = 0;
  const findSoon = () => { cancelAnimationFrame(finding); finding = requestAnimationFrame(find); };
  /* A frame's page scrolls and redraws without telling the Workbench, so
     the pane listens inside it. Reachable only on the Workbench's origin;
     elsewhere the pane says nothing rather than something stale. */
  function watch(f) {
    const doc = f.doc; if (!doc || f.watched === doc) return;
    f.watched = doc;
    doc.addEventListener('scroll', findSoon, { capture: true, passive: true });
    new MutationObserver(findSoon).observe(doc.documentElement, { childList: true, subtree: true });
  }

  function size() {
    annotate();
    const vp = VIEWPORTS[state.viewport] || VIEWPORTS.fit;
    el.dataset.viewport = state.viewport;
    /* One at a time: every alternative keeps running, and the one not shown
       keeps its place, so switching is a flip between two live screens. */
    const solo = state.view === 'compare' && frames.some((f) => f.alt?.id === state.solo) ? state.solo : null;
    frames.forEach((f) => { f.el.hidden = !!solo && f.alt.id !== solo; });
    const n = solo ? 1 : frames.length || 1;
    const gap = 16, pad = 16;
    /* Side by side needs about 300px a design: two stack under 620, three
       under 930. */
    const stacked = n > 1 && el.clientWidth < 310 * n;
    el.dataset.stacked = String(stacked);
    const availW = Math.max(120, stacked ? el.clientWidth - pad * 2 : (el.clientWidth - pad * 2 - gap * (n - 1)) / n);
    /* A caption wide enough holds the name, the line about the design, and
       the size on one row; a narrower one puts the line under the name. A
       fixed viewport's caption is as wide as its screen, not as its words. */
    const visible = frames.filter((f) => !f.el.hidden);
    /* A phone-sized screen is narrower than the words over it, so its
       header may be wider than the screen (data-loose) rather than wrap
       into a column. */
    const widthFor = (boxW) => Math.max(boxW, Math.min(Math.floor(availW), 416));
    frames.forEach((f) => { f.el.style.width = vp.w ? widthFor(Math.floor(vp.w * Math.min(1, availW / vp.w))) + 'px' : ''; });
    /* One design on its own keeps a one-row header, so a screen or a journey
       gives up no height to it; there the line is shown only if it fits. */
    const about = (f) => f.caption.querySelector('.wb-frame-about');
    frames.forEach((f) => {
      if (about(f)) about(f).title = about(f).textContent;
      f.el.dataset.cap = state.view !== 'compare' || f.caption.clientWidth >= 900 ? 'row' : 'stack';
      if (f.el.dataset.cap === 'row' && about(f) && about(f).scrollWidth > about(f).clientWidth + 1) f.el.dataset.cap = 'bare';
    });
    /* Headers side by side are one height, so the two screens start on one
       line whichever design's sentence runs longer. */
    frames.forEach((f) => { f.caption.style.minHeight = ''; });
    const tallest = Math.max(28, ...visible.map((f) => f.caption.offsetHeight));
    if (!stacked) visible.forEach((f) => { f.caption.style.minHeight = tallest + 'px'; });
    const cap = tallest + (vp.w ? 8 : 0);
    const availH = Math.max(120, stacked ? 520 : el.clientHeight - pad * 2 - cap);
    frames.forEach((f) => {
      if (!vp.w) {
        f.el.style.width = ''; delete f.el.dataset.loose;
        Object.assign(f.box.style, { width: '', height: '' });
        Object.assign(f.iframe.style, { width: '', height: '', transform: '' });
        f.size.textContent = f.el.hidden ? '' : `Pane width, ${Math.round(f.box.clientWidth)} px`;
        return;
      }
      const s = Math.min(1, availW / vp.w, availH / vp.h);
      f.el.style.width = widthFor(Math.floor(vp.w * s)) + 'px';
      if (widthFor(Math.floor(vp.w * s)) > Math.floor(vp.w * s)) f.el.dataset.loose = ''; else delete f.el.dataset.loose;
      Object.assign(f.box.style, { width: Math.floor(vp.w * s) + 'px', height: Math.floor(vp.h * s) + 'px' });
      Object.assign(f.iframe.style, { width: vp.w + 'px', height: vp.h + 'px', transform: s < 1 ? `scale(${s})` : '' });
      f.size.textContent = `${vp.name}, ${vp.w} × ${vp.h}${s < 1 ? `, shown at ${Math.round(s * 100)}%` : ''}`;
    });
    findSoon();
  }

  /* When the Workbench asks a frame to navigate, the application may open
     a dialog and take focus with it. The person pressed a Workbench
     control, so focus goes back there. */
  function guardFocus() {
    const prev = document.activeElement;
    if (!prev || prev === document.body) return;
    [80, 500].forEach((ms) => setTimeout(() => {
      if (frames.some((f) => f.iframe === document.activeElement) && prev.isConnected) prev.focus({ preventScroll: true });
    }, ms));
  }

  /* In a synced comparison, what the person does in one design is repeated
     in the other. Repeating it can open the other design's dialog, and a
     modal dialog takes focus with it, so an Approve pressed in C left the
     next key press in A's checkbox. The design the person is working in
     keeps focus. */
  function keepFocusIn(f) {
    if (document.activeElement !== f.iframe) return;
    [0, 80, 500].forEach((ms) => setTimeout(() => {
      if (document.activeElement !== f.iframe && frames.some((x) => x !== f && x.iframe === document.activeElement)) f.iframe.focus({ preventScroll: true });
    }, ms));
  }

  function configure() {
    const own = state.view === 'compare' && !state.sync;
    if (!build()) frames.forEach((f, i) => f.configure({ ...configFor(f.alt), ...(own && i ? { route: f.route } : {}) }));
    size();
  }

  const send = (route) => frames.forEach((f) => { if (f.route === route) return; f.route = route; f.config.route = route; f.post('navigate', { route }); });

  function go(route) {
    guardFocus();
    send(route);
    store.set({ route });
  }

  /* A ROUTE THE WORKBENCH SETS REACHES THE PRODUCT. The tour, a note's
     "back where it was written", and a decision's brief all change the
     route in the state, and until 2026-12-17 the frames heard of it only
     when the view, the design, or the scenario changed in the same breath
     (configure). The task's Next, from the home screen to the handover in
     one design, changed none of those, so the card moved on and the
     product did not. A route a frame reported itself is not sent back:
     in a comparison that is not synced, the other panes keep their place. */
  let reported = false;
  store.on(['route'], () => { if (!reported && state.view !== 'components') send(state.route); });

  function reset() {
    guardFocus();
    frames.forEach((f) => f.post('reset'));
    store.set({ route: project.home });
    bus.emit('reset');
  }

  window.addEventListener('message', (e) => {
    const m = e.data;
    const f = frames.find((x) => x.iframe.contentWindow === e.source);
    if (!f || !m || m.source !== SOURCE) return;
    const peers = state.view === 'compare' && state.sync ? frames.filter((x) => x !== f) : [];
    if (m.type === 'ready') {
      f.ready = true; f.manifest = m.manifest || {};
      f.post('configure', { config: f.config });
      bus.emit('ready', f);
      watch(f); findSoon();
    }
    if (m.type === 'route') {
      f.route = m.route; f.config.route = m.route;
      if (f === frames[0] && state.view !== 'components') { reported = true; try { store.set({ route: m.route }); } finally { reported = false; } }
      if (peers.length) keepFocusIn(f);
      peers.forEach((p) => { p.route = m.route; p.config.route = m.route; p.post('navigate', { route: m.route }); });
      bus.emit('route', { frame: f, route: m.route });
      size();
    }
    if (m.type === 'event') bus.emit('event', { frame: f, name: m.name, detail: m.detail || {} });
    if (m.type === 'action' && peers.length) keepFocusIn(f);
    if (m.type === 'action') peers.forEach((p) => p.post('action', { action: m.action }));
  });

  new ResizeObserver(size).observe(el);

  return { el, configure, go, reset, size, get frames() { return frames; }, get primary() { return frames[0]; },
    /* main.js hands over the pane picker; the panes are rebuilt to carry it. */
    set picker(fn) { picker = fn; shown = ''; } };
}

export function createBus() {
  const map = new Map();
  return {
    on: (name, fn) => { map.set(name, [...(map.get(name) || []), fn]); },
    emit: (name, payload) => (map.get(name) || []).forEach((fn) => fn(payload)),
  };
}
