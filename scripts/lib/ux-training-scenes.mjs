/* UX TRAINING: the course's diagrams, in The Shift's Product Systems grammar
 * (product-systems-art.mjs): white rounded cards on a transparent ground,
 * Montserrat labels, the chapter's hue kept to controls, state marks,
 * connectors, and the one card each picture is about. The four chapters use
 * The Shift's four hues in the same order, so the two courses read as one
 * family. Every scene draws the relationship its lesson teaches, in the
 * lesson's own words, around the course's fictional practice case: a
 * purchasing coordinator resolving a late supplier order.
 *
 * Heroes and chapter pictures are 1280x720, the overview 1280x720, share
 * pictures 840x840. scripts/product-systems.mjs builds them (UXT in
 * product-systems-registry.mjs).
 */
import { kit, tw, N } from './product-systems-art.mjs';

const W = 1280, H = 720;

/* One type size per job across the whole course (owner, 2026-12-02: "pick
   one consistent text size"). A card's title is TITLE wherever it appears in
   a lesson picture, and a muted line under it is NOTE; nothing is sized to
   fit its own label. The chapter flows, the overview, and the share stacks
   each set one size for all their cards, the largest at which the longest
   label in the course fits, so no card's words come out bigger or smaller
   than its neighbors'. */
const TITLE = 24, NOTE = 19, ROW = 21;

/* A card with a tile, a title, and an optional muted line under it. */
function box(k, x, y, w, h, icon, title, { sub = null, key = false, size = TITLE, s = 48 } = {}) {
  k.card(x, y, w, h, key ? { stroke: k.c.fill, sw: 2.5 } : {});
  k.chip(icon, x + 22, y + 22, s);
  k.text(x + 22 + s + 16, y + 22 + s / 2 + size * 0.36, title, { size });
  if (sub) k.text(x + 24, y + 22 + s + 36, sub, { size: NOTE, weight: 500, fill: N.muted });
}
/* A checked row: a done mark (or a pending ring) and a label. */
function row(k, x, y, t, { ok = true, size = ROW } = {}) {
  if (ok) k.done(x + 12, y, 12); else k.pending(x + 12, y, 12);
  k.text(x + 36, y + 7, t, { size, weight: 500 });
}
/* A dashed vertical boundary with a solid label on it. */
function boundary(k, x, y0, y1, label) {
  k.raw(`<path d="M${x} ${y0}V${y1}" stroke="${k.c.ink}" stroke-width="2.5" stroke-dasharray="9 8"/>`);
  k.pill(x, y0 - 6, label, 'solid', { size: 18, anchor: 'middle' });
}

/* ------------------------------------------------------------------ heroes */
export const HEROES = {
  /* 1. One late order, three ways to help, each judged against today. */
  1: () => {
    const k = kit(1);
    box(k, 56, 270, 236, 160, 'truck', 'Late order', { sub: 'Two dates disagree' });
    const opts = [[120, 'listChecks', 'Fixed rule', 'Flags the date'], [300, 'pen', 'AI draft', 'Summarizes, cites'], [480, 'send', 'AI action', 'Changes the order']];
    opts.forEach(([y, i, t, s], n) => {
      box(k, 404, y, 330, 132, i, t, { sub: s, key: n === 1 });
      k.curve(292, 350, 404, y + 66);
      k.curve(734, y + 66, 852, 360, { accent: n === 1 });
    });
    k.pill(404, 626, 'Needs authority', 'neutral', { size: 16 });
    k.card(852, 214, 376, 292);
    k.head(876, 238, 'balance', 'Compare to today', { size: TITLE });
    ['Correct decision', 'Total effort', 'Recovery when wrong'].forEach((t, i) => row(k, 878, 340 + i * 52, t));
    return k.svg(W, H);
  },

  /* 2. Real records feed AI-drafted themes, which stay unverified until a
        person traces them to source passages and counterexamples. */
  2: () => {
    const k = kit(1);
    box(k, 56, 180, 260, 128, 'message', 'Interviews', { sub: 'With consent' });
    box(k, 56, 400, 260, 128, 'person', 'Observation', { sub: 'Session notes' });
    k.card(420, 186, 360, 336);
    k.head(444, 210, 'layers', 'AI-drafted themes', { size: TITLE });
    ['Theme A', 'Theme B', 'Theme C'].forEach((t, i) => {
      const y = 300 + i * 50;
      k.pending(458, y, 12);
      k.text(482, y + 7, t, { size: ROW, weight: 500 });
      k.bars(600, y - 4, [140 - i * 26], { h: 9 });
    });
    k.pill(446, 456, 'Unverified', 'neutral', { size: 16 });
    k.curve(316, 244, 420, 320);
    k.curve(316, 464, 420, 404);
    k.curve(780, 354, 880, 354, { accent: true });
    k.card(880, 196, 344, 316, { stroke: k.c.fill, sw: 2.5 });
    k.head(904, 220, 'fileSearch', 'A person checks', { size: TITLE });
    row(k, 906, 320, 'Source passage');
    row(k, 906, 372, 'Counterexample');
    k.pill(906, 424, 'Supported finding', 'accent', { size: 17 });
    return k.svg(W, H);
  },

  /* 3. Three lanes: the assistant gathers, a person reviews, the system of
        record records. The handoff carries evidence and a known state. */
  3: () => {
    const k = kit(1);
    const lanes = [[116, 'Coordinator'], [300, 'AI assistant'], [484, 'System of record']];
    lanes.forEach(([y, t]) => {
      k.raw(`<rect x="56" y="${y}" width="1168" height="152" rx="18" fill="none" stroke="${N.rule}" stroke-width="1.5" stroke-dasharray="6 6"/>`);
      k.text(80, y + 84, t, { size: ROW, weight: 600, fill: N.muted });
    });
    box(k, 250, 324, 340, 104, 'search', 'Gather evidence');
    box(k, 640, 140, 300, 104, 'reviewList', 'Review change', { key: true });
    box(k, 936, 508, 270, 104, 'database', 'Record it');
    k.curve(590, 376, 640, 192, { accent: true });
    k.curve(940, 192, 1078, 508, { accent: true });
    k.pill(812, 274, 'Owner, evidence, state', 'accent', { size: 16, anchor: 'middle' });
    k.done(1166, 560, 13);
    return k.svg(W, H);
  },

  /* 4. Two documents meet retrieval; only the current, permitted, relevant
        one reaches the answer, which shows its source. */
  4: () => {
    const k = kit(2);
    box(k, 56, 170, 280, 132, 'book', 'Supplier policy', { sub: 'Owned, current' });
    box(k, 56, 410, 280, 132, 'message', 'Old email', { sub: 'Superseded' });
    k.card(440, 176, 360, 360);
    k.head(464, 200, 'search', 'Retrieval checks', { size: TITLE });
    row(k, 466, 300, 'Relevant');
    row(k, 466, 352, 'Permitted');
    row(k, 466, 404, 'Current');
    k.pill(466, 450, 'Old email left out', 'neutral', { size: 16 });
    k.curve(336, 236, 440, 300, { accent: true });
    k.curve(336, 476, 440, 404, { dash: '6 7' });
    k.curve(800, 356, 900, 356, { accent: true });
    k.card(900, 226, 324, 260, { stroke: k.c.fill, sw: 2.5 });
    k.head(924, 250, 'message', 'Answer', { size: TITLE });
    k.bars(926, 336, [250, 210, 230], { h: 9 });
    k.pill(924, 424, 'Source: policy', 'accent', { size: 16 });
    return k.svg(W, H);
  },

  /* 5. Draft, prepare, and send are separate; a permission boundary sits
        right before the external commitment. */
  5: () => {
    const k = kit(2);
    const st = [[64, 'pen', 'Draft'], [354, 'listChecks', 'Prepare']];
    st.forEach(([x, i, t], n) => {
      box(k, x, 250, 250, 150, i, t, { sub: 'AI may do this' });
      if (n === 0) k.line(`M${x + 258} 325H${x + 282}`);
    });
    k.line('M612 325H700', { accent: true });
    boundary(k, 760, 150, 620, 'Permission boundary');
    k.card(820, 210, 400, 230, { stroke: k.c.fill, sw: 2.5 });
    k.head(844, 234, 'send', 'Send to supplier', { size: TITLE });
    k.text(846, 330, 'A person decides', { size: NOTE, weight: 500, fill: N.muted });
    const bw = k.button(844, 360, 'Approve and send', true, { size: 18 });
    k.button(844 + bw + 12, 360, 'Edit', false, { size: 18 });
    k.pill(1020, 470, 'External commitment', 'accent', { size: 16, anchor: 'middle' });
    return k.svg(W, H);
  },

  /* 6. Three states, each saying what is known, what happened, and what the
        person can do next. */
  6: () => {
    const k = kit(2);
    const cards = [
      [56, 'pen', 'Draft ready', 'Not sent yet', 'Review draft', 'accent', 'Draft'],
      [452, 'question', 'Missing evidence', 'No ship date found', 'Ask supplier', 'neutral', 'Unknown'],
      [848, 'checkCircle', 'Sent', 'Supplier received it', 'View record', 'solid', 'Confirmed'],
    ];
    cards.forEach(([x, i, t, s, b, pk, pl], n) => {
      k.card(x, 176, 376, 368, n === 1 ? { stroke: k.c.fill, sw: 2.5 } : {});
      k.head(x + 24, 200, i, t, { size: TITLE });
      k.pill(x + 24, 280, pl, pk, { size: 16 });
      k.text(x + 26, 366, s, { size: NOTE, weight: 500, fill: N.muted });
      k.bars(x + 26, 390, [250, 200], { h: 9 });
      k.button(x + 24, 460, b, n === 1, { size: 18 });
    });
    return k.svg(W, H);
  },

  /* 7. Behavior tests and usability sessions answer different questions;
        both feed the release decision. */
  7: () => {
    const k = kit(3);
    k.card(56, 96, 520, 250);
    k.head(80, 120, 'searchCheck', 'Behavior tests', { size: TITLE });
    ['Outputs', 'Actions', 'Failures'].forEach((t, i) => row(k, 82, 220 + i * 44, t));
    k.card(56, 380, 520, 250);
    k.head(80, 404, 'person', 'Usability sessions', { size: TITLE });
    ['Understanding', 'Correction', 'Task completion'].forEach((t, i) => row(k, 82, 504 + i * 44, t));
    k.curve(576, 220, 760, 360, { accent: true });
    k.curve(576, 504, 760, 360, { accent: true });
    k.card(760, 236, 450, 248, { stroke: k.c.fill, sw: 2.5 });
    k.head(784, 260, 'flag', 'Release decision', { size: TITLE });
    k.text(786, 358, 'Both sides pass, or', { size: NOTE, weight: 500, fill: N.muted });
    k.text(786, 386, 'the gap is named', { size: NOTE, weight: 500, fill: N.muted });
    const bw = k.button(784, 412, 'Ship', true, { size: 18 });
    k.button(784 + bw + 12, 412, 'Hold', false, { size: 18 });
    return k.svg(W, H);
  },

  /* 8. The whole task: a fast generate step, then verify and correct, and
        the measures that count all of it. */
  8: () => {
    const k = kit(3);
    k.card(56, 150, 720, 420, { stroke: k.c.fill, sw: 2.5 });
    k.head(80, 174, 'clock', 'The whole task', { size: TITLE });
    const segs = [['Generate', 110, k.c.fill], ['Verify', 300, k.c.ground], ['Correct', 180, k.c.soft]];
    let x = 84;
    segs.forEach(([t, w, col]) => {
      k.raw(`<rect x="${x}" y="296" width="${w}" height="64" rx="12" fill="${col}" stroke="${k.c.ground}" stroke-width="1.5"/>`);
      k.text(x + 14, 394, t, { size: ROW, weight: 600 });
      x += w + 10;
    });
    k.text(84, 460, 'A fast first step can still', { size: NOTE, weight: 500, fill: N.muted });
    k.text(84, 488, 'leave a slow job', { size: NOTE, weight: 500, fill: N.muted });
    k.curve(776, 360, 860, 360, { accent: true });
    k.card(860, 196, 364, 328);
    k.head(884, 220, 'bars', 'Measures', { size: TITLE });
    row(k, 886, 320, 'Useful outcomes');
    row(k, 886, 372, 'Missed errors');
    row(k, 886, 424, 'Checking effort');
    row(k, 886, 476, 'Appropriate reliance', { ok: false });
    return k.svg(W, H);
  },

  /* 9. Two options meet a decision record, which names a limited trial and
        what would reopen the choice. */
  9: () => {
    const k = kit(3);
    box(k, 56, 180, 290, 120, 'pen', 'Draft only');
    box(k, 56, 420, 290, 120, 'send', 'Automatic send');
    k.curve(346, 240, 456, 330);
    k.curve(346, 480, 456, 390);
    k.card(456, 150, 400, 420, { stroke: k.c.fill, sw: 2.5 });
    k.head(480, 174, 'docLayout', 'Decision record', { size: TITLE });
    ['Constraints', 'Evidence', 'Consequences', 'Unknowns'].forEach((t, i) => {
      k.text(484, 290 + i * 54, t, { size: ROW, weight: 500 });
      k.bars(660, 282 + i * 54, [160 - i * 24], { h: 9 });
    });
    k.curve(856, 300, 940, 250, { accent: true });
    k.curve(856, 420, 940, 470);
    box(k, 940, 186, 290, 128, 'calendarCheck', 'Limited trial', { sub: 'Draft only, 4 weeks' });
    box(k, 940, 406, 290, 128, 'loop', 'Revisit if', { sub: 'Missed errors rise' });
    return k.svg(W, H);
  },

  /* 10. Components, rules, and explained examples become task context; the
         AI-assisted build still passes review and behavior checks. */
  10: () => {
    const k = kit(4);
    const ins = [[110, 'grid', 'Components'], [290, 'listChecks', 'Behavior rules'], [470, 'book', 'Examples, explained']];
    ins.forEach(([y, i, t]) => {
      box(k, 40, y, 392, 120, i, t);
      k.curve(432, y + 60, 470, 350);
    });
    k.card(470, 230, 290, 240, { stroke: k.c.fill, sw: 2.5 });
    k.head(494, 254, 'docLayout', 'Task context', { size: TITLE });
    k.bars(496, 340, [230, 190, 210], { h: 9 });
    k.curve(756, 320, 860, 220, { accent: true });
    box(k, 860, 150, 350, 132, 'code', 'AI-assisted build', { sub: 'A draft, not a decision' });
    k.vcurve(1035, 282, 1035, 402, { accent: true });
    k.card(860, 402, 350, 200);
    k.head(884, 426, 'shield', 'Review', { size: TITLE });
    row(k, 886, 516, 'Behavior checks');
    row(k, 886, 560, 'Design review');
    return k.svg(W, H);
  },

  /* 11. A question scopes the prototype; its simulated output and failure
         case are observed, and the observation sets the next decision. */
  11: () => {
    const k = kit(4);
    box(k, 56, 270, 250, 150, 'question', 'One question', { sub: 'Will they catch it?' });
    k.curve(306, 345, 380, 345, { accent: true });
    k.card(380, 196, 360, 300);
    k.head(404, 220, 'cursorFrame', 'Scoped prototype', { size: TITLE });
    k.pill(406, 310, 'Simulated AI output', 'accent', { size: 16 });
    k.pill(406, 366, 'Failure case', 'neutral', { size: 16 });
    k.text(408, 450, 'Not a capability claim', { size: NOTE, weight: 500, fill: N.muted });
    k.curve(740, 345, 812, 345, { accent: true });
    box(k, 812, 150, 300, 132, 'person', 'Observe', { sub: 'What people do' });
    k.vcurve(962, 282, 962, 410, { accent: true });
    box(k, 812, 410, 300, 132, 'branch', 'Next decision', { key: true, sub: 'Build, change, drop' });
    return k.svg(W, H);
  },

  /* 12. Release, monitor, respond, retest, around a loop; the response can
         pause or fall back, and retesting keeps the failure case. */
  12: () => {
    const k = kit(4);
    const P = [[96, 120, 'upload', 'Versioned release'], [700, 120, 'pulse', 'Monitoring'], [700, 420, 'power', 'Response'], [96, 420, 'loop', 'Retest']];
    P.forEach(([x, y, i, t], n) => box(k, x, y, 400, 150, i, t, { key: n === 2 }));
    k.pill(724, 516, 'Pause', 'solid', { size: 16 });
    k.pill(816, 516, 'Fallback', 'accent', { size: 16 });
    k.text(122, 548, 'Keeps the failure case', { size: NOTE, weight: 500, fill: N.muted });
    k.text(724, 216, 'Owner named', { size: NOTE, weight: 500, fill: N.muted });
    k.text(122, 216, 'Model and prompt noted', { size: NOTE, weight: 500, fill: N.muted });
    k.line('M504 195H692', { accent: true });
    k.line('M900 278V412', { accent: true });
    k.line('M692 495H504', { accent: true });
    k.line('M296 412V278', { accent: true });
    return k.svg(W, H);
  },
};

/* ---------------------------------------------------------------- chapters
   Each chapter's arc as a flow of cards, drawn for the size it is seen at:
   a band beside three lessons, about 400px across. */
const FLOW_W = 336;
const fit = (labels, room, from) => { let z = from; while (labels.some((t) => tw(t, z) > room)) z--; return z; };
const flowSize = () => fit(Object.values(CHAPTER_STEPS).flat().map(([, t]) => t), FLOW_W - 52, 40);
function flow(ch, steps) {
  const k = kit(ch);
  const n = steps.length, gap = 78, w = FLOW_W, h = 220, size = flowSize();
  const total = n * w + (n - 1) * gap, x0 = (W - total) / 2;
  const top = (i) => 250 + (i % 2 ? 44 : -20);
  steps.forEach(([icon, t], i) => {
    const x = x0 + i * (w + gap), y = top(i);
    k.card(x, y, w, h, i === n - 1 ? { stroke: k.c.fill, sw: 2.5 } : {});
    k.chip(icon, x + 26, y + 24, 84);
    k.text(x + 28, y + h - 40, t, { size });
    if (i < n - 1) k.line(`M${x + w + 8} ${y + h / 2}L${x + w + gap - 10} ${top(i + 1) + h / 2}`, { accent: i === n - 2, w: 2.5 });
  });
  return k.svg(W, H, { zoom: Math.min(1.12, 1200 / total) });
}
export const CHAPTER_STEPS = {
  1: [['target', 'Find the value'], ['person', 'Learn from people'], ['workflow', 'Map handoffs']],
  2: [['book', 'Usable knowledge'], ['toggle', 'Real control'], ['message', 'Clear states']],
  3: [['searchCheck', 'Test both sides'], ['bars', 'Measure the job'], ['balance', 'Decide openly']],
  4: [['docLayout', 'Share context'], ['cursorFrame', 'Prototype to learn'], ['pulse', 'Own the outcome']],
};
export const CHAPTERS = Object.fromEntries(Object.entries(CHAPTER_STEPS).map(([ch, s]) => [ch, () => flow(Number(ch), s)]));

/* The course overview: the four chapters as one loop, each card in its own
   chapter's hue. Each card is drawn with its chapter's kit, and the four
   are set into one picture. */
export const OVERVIEW = () => {
  const names = [[1, 'target', 'Choose the work'], [2, 'toggle', 'Design the collaboration'], [3, 'balance', 'Prove it helps'], [4, 'pulse', 'Make it hold up']];
  const pos = [[96, 110], [700, 110], [700, 410], [96, 410]];
  const body = (svg) => svg.slice(svg.indexOf('</defs>') + 7, svg.lastIndexOf('</svg>'));
  const base = kit(1);
  const size = fit(names.map(([, , t]) => t), 484 - 130, 30);
  names.forEach(([ch, icon, t], i) => {
    const k = kit(ch), [x, y] = pos[i];
    k.card(x, y, 484, 170, { stroke: k.c.fill, sw: 2.5 });
    k.chip(icon, x + 26, y + 26, 72);
    k.text(x + 26, y + 140, `Chapter ${ch}`, { size: 20, weight: 600, fill: k.c.ink });
    k.text(x + 116, y + 72, t, { size });
    base.raw(body(k.svg(W, H)));
  });
  base.line('M588 195H692');
  base.line('M942 288V402');
  base.line('M692 495H588');
  base.line('M338 402V288', { accent: true });
  return base.svg(W, H);
};

/* ------------------------------------------------------------------ social */
function stack(ch, steps) {
  const k = kit(ch);
  const n = steps.length, h = 170, gap = 70;
  const total = n * h + (n - 1) * gap, y0 = (840 - total) / 2, x = 120, w = 600;
  const size = fit(Object.values(CHAPTER_STEPS).flat().map(([, t]) => t), w - 170, 40);
  steps.forEach(([icon, t], i) => {
    const y = y0 + i * (h + gap);
    k.card(x, y, w, h, i === n - 1 ? { stroke: k.c.fill, sw: 3 } : {});
    k.chip(icon, x + 32, y + h / 2 - 36, 72);
    k.text(x + 130, y + h / 2 - 4, t, { size });
    k.bars(x + 132, y + h / 2 + 26, [300], { h: 12 });
    if (i < n - 1) k.line(`M${x + w / 2} ${y + h + 10}V${y + h + gap - 10}`, { accent: i === n - 2, w: 3 });
  });
  return k.svg(840, 840, { bg: N.canvas });
}
export const SOCIAL = Object.fromEntries(Object.entries(CHAPTER_STEPS).map(([ch, s]) => [ch, () => stack(Number(ch), s)]));
