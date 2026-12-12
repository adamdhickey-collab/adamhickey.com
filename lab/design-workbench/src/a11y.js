/* a11y.js -- a small set of automated checks run against the live frame.

   WHAT THIS IS NOT. It is not an audit and it is not conformance. Automated
   checks find a minority of accessibility problems; these ten rules find
   fewer than a full engine such as axe-core does. They are here because
   they can run on whatever state the designer has put the product in (a
   scenario, a viewport, a text size, a dialog half filled in), which is
   where problems show up and where a test suite rarely looks. The manual
   checklist beside the findings is the larger half of the work.

   Each rule returns findings: { rule, level, title, detail, wcag, el }.
   level is 'fail' for something measurable against a criterion and
   'review' for something a person has to judge. */

const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return { rgb: p.slice(0, 3), a: p[3] ?? 1 }; };
const over = (top, a, under) => top.map((v, i) => Math.round(v * a + under[i] * (1 - a)));

function ground(el, win) {
  const layers = [];
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const cs = win.getComputedStyle(n);
    if (cs.backgroundImage !== 'none') return null;
    const bg = parse(cs.backgroundColor);
    if (bg && bg.a > 0) { layers.push(bg); if (bg.a === 1) break; }
  }
  let color = [255, 255, 255];
  layers.reverse().forEach((l) => { color = over(l.rgb, l.a, color); });
  return color;
}

const visible = (el, win) => { const cs = win.getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
const hiddenFromAT = (el) => !!el.closest('[aria-hidden="true"], [hidden], [inert]');

function name(el, doc) {
  const by = el.getAttribute('aria-labelledby');
  if (by) { const t = by.split(/\s+/).map((id) => doc.getElementById(id)?.textContent || '').join(' ').trim(); if (t) return t; }
  if (el.getAttribute('aria-label')?.trim()) return el.getAttribute('aria-label').trim();
  if (el.matches('input, textarea, select')) {
    if (el.id) { const l = doc.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l?.textContent.trim()) return l.textContent.trim(); }
    const wrap = el.closest('label'); if (wrap?.textContent.trim()) return wrap.textContent.trim();
    return el.getAttribute('title')?.trim() || '';
  }
  if (el.matches('img')) return el.getAttribute('alt') || '';
  const img = el.querySelector('img[alt]');
  return (el.textContent.trim() || img?.getAttribute('alt') || el.getAttribute('title') || '').trim();
}

export function describe(el) {
  const text = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48);
  const cls = el.classList[0] ? '.' + el.classList[0] : '';
  return `<${el.tagName.toLowerCase()}${cls}>${text ? ' “' + text + '”' : ''}`;
}

export const RULES = 10;

export function audit(doc) {
  const win = doc.defaultView;
  const out = [];
  const add = (rule, level, title, detail, wcag, el) => out.push({ rule, level, title, detail, wcag, el, where: el ? describe(el) : '' });
  const all = [...doc.body.querySelectorAll('*')].filter((el) => visible(el, win));

  // 1. Text contrast
  const seen = new Set();
  all.filter((el) => ownText(el) && !hiddenFromAT(el) && !el.closest('[disabled], [aria-disabled="true"]')).forEach((el) => {
    const cs = win.getComputedStyle(el);
    const fg = parse(cs.color); const bg = ground(el, win);
    if (!fg || !bg || parseFloat(cs.opacity) === 0) return;
    const r = ratio(over(fg.rgb, fg.a, bg), bg);
    const px = parseFloat(cs.fontSize); const large = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    const need = large ? 3 : 4.5;
    const sig = cs.color + bg.join() + need;
    if (r < need && !seen.has(sig)) { seen.add(sig); add('contrast', 'fail', `Text contrast is ${r.toFixed(2)}:1`, `Needs ${need}:1 at ${Math.round(px)}px. Other text in the same colors is not listed again.`, '1.4.3', el); }
  });

  // 2. Controls need a name
  all.filter((el) => el.matches('button, a[href], [role="button"], [role="link"], summary') && !hiddenFromAT(el)).forEach((el) => {
    if (!name(el, doc)) add('name', 'fail', 'Control has no accessible name', 'A screen reader announces it as “button” or “link” and nothing else.', '4.1.2', el);
  });

  // 3. Fields need a label
  all.filter((el) => el.matches('input:not([type="hidden"]), textarea, select') && !hiddenFromAT(el)).forEach((el) => {
    if (!name(el, doc)) add('label', 'fail', 'Field has no label', 'Give it a visible <label>, not a placeholder.', '3.3.2', el);
  });

  // 4. Images need alt
  all.filter((el) => el.matches('img:not([alt])')).forEach((el) => add('alt', 'fail', 'Image has no alt attribute', 'Use alt="" if it is decoration.', '1.1.1', el));

  // 5. Target size
  all.filter((el) => el.matches('button, a[href], input, select, summary') && !hiddenFromAT(el)).forEach((el) => {
    const r = el.getBoundingClientRect();
    const inline = el.matches('a') && win.getComputedStyle(el).display === 'inline';
    if (!inline && (r.width < 24 || r.height < 24)) add('target', 'fail', `Target is ${Math.round(r.width)} × ${Math.round(r.height)}px`, 'The minimum is 24 × 24 CSS pixels, and 44 is kinder on a phone.', '2.5.8', el);
  });

  // 6. Headings
  const heads = all.filter((el) => /^H[1-6]$/.test(el.tagName) && !hiddenFromAT(el));
  const h1s = heads.filter((el) => el.tagName === 'H1');
  if (h1s.length !== 1) add('headings', 'review', h1s.length ? `Page has ${h1s.length} top-level headings` : 'Page has no top-level heading', 'One h1 tells a screen reader user what this screen is.', '2.4.6', h1s[1] || doc.body);
  heads.reduce((prev, el) => { const lv = Number(el.tagName[1]); if (prev && lv > prev + 1) add('headings', 'review', `Heading level jumps from ${prev} to ${lv}`, 'A skipped level reads as a missing section.', '1.3.1', el); return lv; }, 0);

  // 7. Landmarks and language
  if (!doc.querySelector('main, [role="main"]')) add('landmark', 'review', 'No main landmark', 'A <main> lets a screen reader user skip to the content.', '1.3.1', doc.body);
  if (!doc.documentElement.getAttribute('lang')) add('lang', 'fail', 'Page language is not set', 'Add lang to <html> so text is pronounced correctly.', '3.1.1', doc.documentElement);

  // 8. Reflow
  const root = doc.documentElement;
  if (root.scrollWidth > root.clientWidth + 1) {
    const wide = all.find((el) => el.getBoundingClientRect().right > root.clientWidth + 1 && !el.contains(doc.querySelector('main')));
    add('reflow', 'fail', `Content is ${root.scrollWidth - root.clientWidth}px wider than the screen`, `At ${root.clientWidth}px wide the page scrolls sideways.`, '1.4.10', wide || doc.body);
  }

  /* A part of the screen can scroll sideways while the page itself does not:
     a dialog whose padding leaves its contents no room, for one. A data
     table and preformatted text are allowed to (1.4.10 excepts them). */
  all.filter((el) => el !== root && el !== doc.body && el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1
    && /auto|scroll/.test(win.getComputedStyle(el).overflowX) && !el.matches('pre, table, textarea, input, select') && !el.querySelector('table, pre')).slice(0, 5)
    .forEach((el) => add('reflow', 'fail', `Content is ${el.scrollWidth - el.clientWidth}px wider than the area it sits in`, `At ${root.clientWidth}px wide this part of the screen scrolls sideways, so some of it is cut off.`, '1.4.10', el));

  // 9. Truncated text
  all.filter((el) => { const cs = win.getComputedStyle(el); return cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1; }).slice(0, 5)
    .forEach((el) => add('truncated', 'review', 'Text is cut off', 'Is the hidden part available somewhere, and does the visible part still identify the thing?', '1.4.4', el));

  // 10. Errors tied to fields
  all.filter((el) => el.matches('[aria-invalid="true"]')).forEach((el) => {
    const id = el.getAttribute('aria-describedby');
    if (!id || !doc.getElementById(id)?.textContent.trim()) add('error', 'fail', 'Invalid field does not point to its message', 'Tie the message to the field with aria-describedby.', '3.3.1', el);
  });

  return out;
}

/* What a tool cannot check. The designer marks each by hand, per
   alternative, and the marks are saved with the rest of their work. */
export const MANUAL = [
  { id: 'keyboard', text: 'Every action can be completed with the keyboard alone.' },
  { id: 'focus', text: 'Focus is always visible, and moves in an order that makes sense.' },
  { id: 'announce', text: 'A screen reader announces what changed after each decision.' },
  { id: 'zoom', text: 'At 200 percent text nothing is cut off or overlapping.' },
  { id: 'color', text: 'Nothing is told by color alone.' },
  { id: 'motion', text: 'With reduced motion on, nothing still moves.' },
];

let marked = null;
export function mark(el) {
  if (marked) { marked.el.style.outline = marked.outline; marked.el.style.outlineOffset = marked.offset; marked = null; }
  if (!el || !el.isConnected) return;
  marked = { el, outline: el.style.outline, offset: el.style.outlineOffset };
  el.style.outline = '3px solid #c2410c';
  el.style.outlineOffset = '2px';
  el.scrollIntoView({ block: 'center', inline: 'nearest' });
}
