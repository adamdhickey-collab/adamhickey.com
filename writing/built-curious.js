/* built-curious.js -- the scenes on "Beginning again".
   The page is finished without this file: every step in a scene carries its
   own picture, and nothing waits to be revealed. From 64rem, for a reader who
   has not asked for less motion, the pictures move into one held stage beside
   the steps, and each picture arrives at the pace of the reader's own scroll,
   forward or back. Scrolling itself is never touched.
     swap, wipe  one picture a step, uncovered from below or from the left
     apps        one drawing of forty screens, redrawn at every point of the
                 scroll: one, then a crowd, then a grid
   Lower down, a squeegee prints a hare in four passes, one ink each, top to
   bottom and then bottom to top. On a phone nothing is held: each picture
   moves as it passes through the window, and the hare prints itself once.
   The chapter bar's fill and its current link are position, not motion, so
   they run for everyone. */
(function () {
  'use strict';

  /* ---- the chapter bar ---- */
  var links = [].slice.call(document.querySelectorAll('.bc-toc a'));
  var chapters = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var queued = false;
  var BARS = 140; // the site's nav and the chapter bar, which cover the top of the window
  function clamp(n) { return Math.max(0, Math.min(1, n)); }
  function read() {
    queued = false;
    var line = window.innerHeight / 2, now = -1;
    chapters.forEach(function (c, i) {
      var r = c.getBoundingClientRect();
      if (r.top <= line) now = i;
      links[i].style.setProperty('--read', clamp((line - r.top) / r.height).toFixed(3));
    });
    links.forEach(function (a, i) {
      if (i <= now) a.dataset.read = ''; else delete a.dataset.read;
      if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    scenes.forEach(play);
    loose();
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(read); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  /* ---- the scenes ---- */
  var fits = window.matchMedia('(min-width: 64rem) and (min-height: 38rem) and (prefers-reduced-motion: no-preference)');
  var scenes = [].slice.call(document.querySelectorAll('.bc-scene')).map(function (el) {
    var steps = [].slice.call(el.querySelectorAll('.bc-step'));
    return {
      el: el, steps: steps, apps: el.dataset.scene === 'apps',
      words: steps.map(function (s) { return s.querySelector('.bc-step-text'); }),
      frames: steps.map(function (s) { return s.querySelector('.bc-frame'); })
    };
  });

  /* ---- things that line up ----
     Forty screens, and real use in the then-and-now rows: each piece waits
     its turn, leaves slowly and lands softly. */
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function settle(t, from, to) {
    var p = clamp((t - from) / (to - from));
    return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  }
  function mix(a, b, p) { return a + (b - a) * p; }
  /* How far a picture that isn't held has come up the window: 0 as it enters,
     1 when it is centered under the bars. */
  function passed(el) {
    var r = el.getBoundingClientRect(), h = window.innerHeight;
    return clamp((h - r.top) / (h - Math.max(BARS, (h + BARS - r.height) / 2)));
  }

  /* ---- forty screens ---- */
  var css = getComputedStyle(document.documentElement);
  function ink(name) { return css.getPropertyValue(name).trim(); }
  var C = { white: ink('--color-white'), warm: ink('--color-warm'), line: ink('--color-muted-light'), text: ink('--color-charcoal'), gray: ink('--color-muted-gray'), ring: ink('--color-accent-on-dark'), green: ink('--color-accent-text') };
  var HEADS = [ink('--color-slate'), C.gray, ink('--color-caution'), C.green, ink('--color-caution-text')];
  var TITLES = ['Request', 'Work order', 'Inventory', 'Site visit', 'Delivery', 'Approval', 'Inspection', 'Timesheet'];
  var SAVES = ['Save', 'Submit', 'OK', 'Done', 'Update'];
  /* Where a screen keeps its header, its contents, and its button, on a sheet
     200 wide and tall high, the shape of a cell in the grid. The first is
     where they all end up. */
  function layouts(tall) { return [
    { head: [0, 0, 200, 24], body: [14, 38, 172], act: [130, tall - 34, 56, 22] },
    { head: [0, 0, 44, tall], body: [58, 16, 128], act: [58, tall - 34, 64, 22] },
    { head: [0, tall - 24, 200, 24], body: [14, 14, 172], act: [14, tall - 56, 56, 22] },
    { head: [0, 0, 200, 40], body: [14, 54, 172], act: [138, 9, 52, 22] },
    { head: [156, 0, 44, tall], body: [14, 16, 128], act: [46, tall - 40, 64, 22] }
  ]; }
  var HERO = 19;
  function odd(i, k) { var v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }
  var tiles = [];
  for (var n = 0; n < 40; n++) tiles.push({
    i: n, lay: n === HERO ? 0 : 1 + Math.floor(odd(n, 1) * 4), head: HEADS[n === HERO ? 0 : Math.floor(odd(n, 2) * 5)], act: HEADS[n === HERO ? 4 : Math.floor(odd(n, 3) * 5)],
    title: TITLES[n === HERO ? 0 : n % 8], save: SAVES[n === HERO ? 0 : Math.floor(odd(n, 4) * 5)], kind: n === HERO ? 0 : n % 3,
    dx: odd(n, 5) - 0.5, dy: odd(n, 6) - 0.5, turn: (odd(n, 7) - 0.5) * 0.5, big: 0.8 + odd(n, 8) * 0.75, wait: odd(n, 9)
  });
  function box(x, a, b, p) { x.fillRect(mix(a[0], b[0], p), mix(a[1], b[1], p), mix(a[2], b[2], p), mix(a[3], b[3], p)); }
  function twoInks(x, a, b, p, draw) { x.fillStyle = a; draw(); if (p > 0) { var g = x.globalAlpha; x.globalAlpha = g * p; x.fillStyle = b; draw(); x.globalAlpha = g; } }
  function screen(x, t, one, found, tall, lay) {
    var to = lay[0], from = lay[t.lay], full = x.globalAlpha;
    x.globalAlpha = full * (1 - 0.72 * found);
    x.fillStyle = C.white; x.fillRect(0, 0, 200, tall);
    twoInks(x, t.head, C.green, one, function () { box(x, from.head, to.head, one); });
    var bx = mix(from.body[0], to.body[0], one), by = mix(from.body[1], to.body[1], one), bw = mix(from.body[2], to.body[2], one);
    x.fillStyle = C.text; x.font = '600 14px Montserrat, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText(t.title, bx, by);
    for (var k = 0, rows = Math.floor((tall - 98) / 16); k < rows; k++) {
      var y = by + 25 + k * 16;
      if (t.kind === 1) { x.fillStyle = C.line; for (var q = 0; q < 3; q++) x.fillRect(bx + q * bw / 3, y, bw / 3 - 6, 11); }
      else if (t.kind === 2) { x.fillStyle = C.line; x.fillRect(bx, y, bw * [0.9, 0.62, 0.76][k % 3], 11); }
      else { x.fillStyle = C.gray; x.fillRect(bx, y + 3, bw * 0.28, 4); x.fillStyle = C.line; x.fillRect(bx + bw * 0.42, y, bw * 0.58, 10); }
    }
    x.globalAlpha = full;
    button(x, t, one, 0, lay);
  }
  function button(x, t, one, found, lay) {
    var full = x.globalAlpha, a = lay[t.lay].act, b = lay[0].act, r = [mix(a[0], b[0], one), mix(a[1], b[1], one), mix(a[2], b[2], one), mix(a[3], b[3], one)];
    twoInks(x, t.act, C.text, one, function () { x.fillRect(r[0], r[1], r[2], r[3]); });
    x.fillStyle = C.white; x.font = '600 11px Montserrat, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(one > 0.5 ? 'Save' : t.save, r[0] + r[2] / 2, r[1] + r[3] / 2 + 0.5);
    if (found > 0) { x.strokeStyle = C.ring; x.lineWidth = 4; x.strokeRect(r[0] - 7, r[1] - 7, r[2] + 14, r[3] + 14); }
  }
  /* t is the reader's place: 0 at the first step, a half at the second, 1 at
     the last. One screen, the crowd, every button found, then the grid. */
  function drawApps(cv, t) {
    var w = cv.clientWidth, h = cv.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return;
    t = Math.max(-0.2, Math.min(1, t));
    var key = [w, h, d, t.toFixed(4), type].join();
    if (cv.dataset.key === key) return;
    cv.dataset.key = key;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    var x = cv.getContext('2d'), cols = w > h ? 8 : 5, rows = 40 / cols, pad = Math.min(w, h) * 0.07;
    var cw = (w - 2 * pad) / cols, ch = (h - 2 * pad) / rows, gap = Math.min(cw, ch) * 0.1, unit = (cw - gap) / 200, tall = Math.max(120, Math.min(260, (ch - gap) / unit)), lay = layouts(tall);
    x.setTransform(d, 0, 0, d, 0, 0);
    x.fillStyle = C.text; x.fillRect(0, 0, w, h);
    var places = [], found = settle(t, 0.4, 0.5) * (1 - settle(t, 0.58, 0.68));
    tiles.slice().sort(function (a, b) { return (a.i === HERO) - (b.i === HERO); }).forEach(function (o) {
      var hero = o.i === HERO, hx = pad + cw * (o.i % cols + 0.5), hy = pad + ch * (Math.floor(o.i / cols) + 0.5);
      var one = settle(t, 0.56 + o.wait * 0.16, 0.8 + o.wait * 0.16);
      /* loose in the crowd */
      var lx = hx + o.dx * cw * 1.5, ly = hy + o.dy * ch * 1.5 + (0.3 - t) * (o.big - 1) * ch, ls = unit * 1.12 * o.big, lr = o.turn, px, py, ps, pr;
      if (hero) {
        var back = settle(t, 0.02, 0.32);
        px = mix(w / 2, lx, back); py = mix(h / 2, ly, back); ps = mix(Math.min(w * 0.66 / 200, h * 0.72 / tall), unit * 1.5, back); pr = lr * back;
      } else {
        var come = settle(t, -0.04 + o.wait * 0.14, 0.2 + o.wait * 0.14), ax = hx - w / 2, ay = hy - h / 2, l = Math.hypot(ax, ay) || 1, far = Math.hypot(w, h) * 0.62;
        px = mix(w / 2 + ax / l * far, lx, come); py = mix(h / 2 + ay / l * far, ly, come); ps = ls; pr = lr * (2 - come);
      }
      px = mix(px, hx, one); py = mix(py, hy, one); ps = mix(ps, unit, one); pr *= 1 - one;
      x.save(); x.translate(px, py); x.rotate(pr); x.scale(ps, ps); x.translate(-100, -tall / 2);
      if (one < 1) { x.shadowColor = 'rgba(0,0,0,0.5)'; x.shadowBlur = 14 * d * (1 - one); x.shadowOffsetY = 4 * d * (1 - one); x.fillStyle = C.text; x.fillRect(0, 0, 200, tall); x.shadowColor = 'transparent'; }
      if (found > 0) places.push([o, one, x.getTransform()]);
      screen(x, o, one, found, tall, lay); x.restore();
    });
    /* every button found, even under another screen */
    places.forEach(function (q) { x.save(); x.setTransform(q[2]); x.globalAlpha = found; button(x, q[0], q[1], found, lay); x.restore(); });
  }
  var type = 0;
  scenes.forEach(function (s) {
    if (!s.apps) return;
    s.draws = s.frames.map(function (f) {
      var cv = document.createElement('canvas');
      cv.className = 'bc-apps-draw'; cv.setAttribute('aria-hidden', 'true');
      f.insertBefore(cv, f.firstChild);
      return cv;
    });
  });
  document.fonts.ready.then(function () { return document.fonts.load('600 14px Montserrat'); }).then(function () { type = 1; queue(); });

  /* ---- four inks ----
     One pass an ink, out and back, as a printer pulls them: the first top to
     bottom, the next bottom to top over it. The ink is there wherever the blade
     has been. Between passes the blade rests in the margin while the next ink
     goes in front of it, and after the last it leaves the sheet. */
  var PASS = 0.19, TURN = 0.05, REST = 5; // a pass and a turn, as parts of the printing; the margin, in % of the sheet
  /* What the sheet shows, in order: how long each part takes on a phone, in ms,
     and how much scroll it gets where the sheet is held, in vh. */
  var PARTS = [
    { is: 'logo', ms: 900, vh: 20 },
    { is: 'mix', ms: 2900, vh: 80 },
    { is: 'enter', ms: 300, vh: 10 },
    { is: 'print', ms: 4600, vh: 165 }
  ];
  function all(unit) { return PARTS.reduce(function (n, q) { return n + q[unit]; }, 0); }
  var inks = [].slice.call(document.querySelectorAll('[data-inks]')).map(function (el) {
    el.style.setProperty('--bc-run', all('vh') + 'vh');
    var sheet = el.querySelector('.bc-sheet'), tool = document.createElement('div');
    tool.className = 'bc-squeegee'; tool.setAttribute('aria-hidden', 'true');
    tool.innerHTML = '<svg viewBox="0 0 1000 50" preserveAspectRatio="none"><path class="bc-pool-lip"/><path/><path class="bc-pool-shine"/></svg>';
    sheet.appendChild(tool);
    var open = document.createElement('div');
    open.className = 'bc-open'; open.setAttribute('aria-hidden', 'true'); open.setAttribute('data-read-aloud', 'skip');
    open.innerHTML = '<img src="../img/faunaform/faunaform-wordmark.svg" width="1049" height="114" alt=""><canvas></canvas>';
    sheet.appendChild(open);
    return { open: open, logo: open.children[0], cups: open.children[1], el: el, sheet: sheet, tool: tool, ink: [].slice.call(tool.querySelectorAll('path')), plates: [].slice.call(el.querySelectorAll('.bc-plate')) };
  });
  /* The ink in front of the blade, 1000 wide and drawn as it sits: a few round
     heaps run together, no two the same, which swell and sink as they are
     pushed. A heap is [middle, half its width, how far it reaches]. `left` is
     how much ink there is, and the last of it breaks into patches. */
  var HEAPS = [
    [[.13, .1, 34], [.27, .13, 58], [.43, .1, 40], [.56, .09, 50], [.7, .12, 36], [.85, .09, 46], [.92, .045, 26]],
    [[.08, .05, 26], [.18, .1, 44], [.35, .12, 36], [.5, .08, 48], [.66, .14, 60], [.82, .09, 38], [.91, .05, 30]],
    [[.1, .07, 42], [.22, .09, 32], [.38, .13, 46], [.54, .09, 34], [.69, .11, 62], [.83, .1, 48], [.93, .04, 24]],
    [[.09, .06, 30], [.23, .13, 60], [.4, .1, 38], [.53, .07, 48], [.65, .09, 34], [.79, .11, 52], [.91, .06, 34]]
  ];
  function pool(k, n, at, left) {
    var N = 180, heaps = HEAPS[n].map(function (h, i) { return [h[0] + 0.006 * Math.sin(at * 0.05 + i * 2.1), h[1], h[2] * (1 + 0.14 * Math.sin(at * 0.07 + i * 1.7 + n)) * left - (1 - left) * 7]; });
    var deep = [], shine = [], i;
    for (i = 0; i <= N; i++) {
      var sum = 0, light = 0;
      heaps.forEach(function (h, j) {
        var a = (i / N - h[0]) / h[1], b = (i / N - h[0] + h[1] * (j % 2 ? 0.2 : 0.35)) / (h[1] * 0.42);
        if (Math.abs(a) < 1 && h[2] > 0) sum += Math.pow(h[2] * Math.sqrt(1 - a * a), 3);
        if (Math.abs(b) < 1 && h[2] > 32) light = Math.max(light, (1 - b * b) * Math.min(2.6, (h[2] - 32) / 6));
      });
      deep.push(Math.cbrt(sum)); shine.push(light);
    }
    /* where two heaps meet, the ink fills the notch */
    for (var pass = 0; pass < 3; pass++) deep = deep.map(function (v, j) { return v && deep[j - 1] && deep[j + 1] ? Math.max(v, (deep[j - 1] + v + deep[j + 1]) / 3) : v; });
    /* an edge through the middles of its points, so that it has no corners */
    var edge = function (y, back) {
      var d = '', q = deep.map(function (v, j) { return [j / N * 1000, 50 + y(v, shine[j])]; });
      if (back) q.reverse();
      for (var j = 1; j < N; j++) d += 'Q' + q[j].map(function (c) { return c.toFixed(1); }).join(' ') + ' ' + ((q[j][0] + q[j + 1][0]) / 2).toFixed(1) + ' ' + ((q[j][1] + q[j + 1][1]) / 2).toFixed(1);
      return d;
    };
    var under = function (v) { return v > 0 ? v : -20; }, body = function (y) { return 'M0 25' + edge(y) + 'L1000 25Z'; };
    k.ink[0].setAttribute('d', body(under));
    k.ink[1].setAttribute('d', body(function (v) { return under(v - 3.2 - v * 0.05); }));
    /* light along the shoulder of the bigger heaps */
    k.ink[2].setAttribute('d', 'M0 25' + edge(function (v, l) { return v * 0.62 - l; }) + 'L1000 25' + edge(function (v, l) { return v * 0.62 + l; }, true) + 'Z');
  }
  function print(k, p) {
    var n = Math.min(3, Math.floor(p / (PASS + TURN))), t = clamp((p - n * (PASS + TURN)) / PASS);
    t = t * t * (3 - 2 * t);
    var down = n % 2 === 0, turn = clamp((p - n * (PASS + TURN) - PASS) / TURN), at = mix(REST, 100 - REST, down ? t : 1 - t);
    k.plates.forEach(function (pl, i) {
      pl.style.clipPath = i < n || (i === n && t === 1) ? '' : i > n ? 'inset(0 0 100% 0)' : down ? 'inset(0 0 ' + (100 - at) + '% 0)' : 'inset(' + at + '% 0 0 0)';
    });
    /* The ink in front of the blade is used up by the end of a pass. */
    var next = turn > 0.5 && n < 3 ? n + 1 : n;
    k.tool.style.setProperty('--at', at - (n === 3 ? turn * REST * 2.4 : 0));
    k.tool.style.setProperty('--ahead', next % 2 === 0 ? 1 : -1);
    pool(k, next, at, next > n ? (turn - 0.5) * 2 : 1 - 0.9 * t - 0.1 * clamp(turn * 2));
    k.tool.style.color = getComputedStyle(k.plates[next]).color;
    k.tool.hidden = p >= 1;
  }
  /* The four cups, from above, in the order they print. Each step is a jar, how
     much of it goes in, and the color the cup has turned once it is stirred.
     They are the studio's own recipes for the hare. */
  var JARS = { white: [250, 248, 243], yellow: [250, 201, 20], orange: [240, 106, 30], blue: [40, 56, 150], magenta: [208, 24, 122], black: [24, 24, 28] };
  var CUPS = [
    { base: 'white', add: [['magenta', 0.3, [222, 156, 190]], ['blue', 0.2, [190, 146, 184]], ['black', 0.12, [185, 138, 173]]] },
    { base: 'white', add: [['yellow', 0.42, [246, 220, 138]], ['orange', 0.3, [242, 194, 122]]] },
    { base: 'white', add: [['blue', 0.5, [88, 106, 178]], ['black', 0.2, [69, 82, 132]]] },
    { base: 'blue', add: [['black', 0.42, [18, 23, 46]]] }
  ];
  function rgb(c) { return 'rgb(' + c.map(Math.round).join(',') + ')'; }
  function drawCups(cv, t) {
    var w = cv.clientWidth, d = Math.min(2, window.devicePixelRatio || 1), x = cv.getContext('2d');
    if (!w) return;
    if (cv.width !== Math.round(w * d)) cv.width = cv.height = Math.round(w * d);
    x.setTransform(d * w / 100, 0, 0, d * w / 100, 0, 0); x.clearRect(0, 0, 100, 100);
    CUPS.forEach(function (cup, i) {
      var R = 15.5, u = clamp((t - 0.05 * i) / 0.82), cx = i % 2 ? 73 : 27, cy = i > 1 ? 73 : 27, n = cup.add.length;
      var step = clamp((u - 0.12) / 0.88) * n, at = Math.min(n - 1, Math.floor(step)), into = step >= n ? 1 : step - at;
      var now = at ? cup.add[at - 1][2] : JARS[cup.base], add = cup.add[at], pour = clamp(into / 0.28), stir = clamp((into - 0.22) / 0.78), done = settle(stir, 0, 1);
      var turn = i * 1.4 + (at + stir) * 7.5, start = i * 1.4 + at * 7.5;
      x.save(); x.translate(cx, cy); x.lineCap = 'round';
      x.fillStyle = C.line; x.beginPath(); x.arc(0, 0, R + 1.5, 0, 7); x.fill();
      x.strokeStyle = C.gray; x.lineWidth = 0.25; x.stroke();
      x.fillStyle = C.white; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
      x.save(); x.beginPath(); x.arc(0, 0, R, 0, 7); x.clip();
      /* the first jar fills the cup */
      var wet = now.map(function (c, j) { return mix(c, add[2][j], done); });
      x.fillStyle = rgb(wet);
      x.beginPath(); x.arc(0, 0, R * 1.02 * Math.sqrt(clamp(u / 0.12)), 0, 7); x.fill();
      /* the next lands off the middle, and the stirring draws it out and around */
      if (pour > 0 && stir < 1) {
        var fat = R * add[1] * Math.sqrt(pour), long = 7.5 * stir, k;
        x.strokeStyle = rgb(JARS[add[0]].map(function (c, j) { return mix(c, wet[j], stir * stir); }));
        for (k = 0; k <= 46; k++) {
          var a = start + long * k / 46, b = start + long * Math.min(46, k + 1) / 46;
          var ra = R * (0.5 + 0.3 * stir * Math.sin(a * 0.83)), rb = R * (0.5 + 0.3 * stir * Math.sin(b * 0.83));
          x.lineWidth = Math.max(0.15, 2 * fat * (1 - 0.72 * Math.sqrt(stir)) * (0.35 + 0.65 * (stir ? Math.sin(Math.PI * (k + 4) / 54) : 1)));
          x.beginPath(); x.moveTo(ra * Math.cos(a), ra * Math.sin(a)); x.lineTo(rb * Math.cos(b) + 0.001, rb * Math.sin(b)); x.stroke();
          if (!stir) break;
        }
      }
      x.restore();
      /* light on the wet ink */
      x.strokeStyle = C.white; x.globalAlpha = 0.4 * clamp(u / 0.12); x.lineWidth = 0.7;
      x.beginPath(); x.arc(0, 0, R * 0.84, 3.5, 4.4); x.stroke(); x.globalAlpha = 1;
      /* the stick, in while there is something to stir */
      var held = Math.min(clamp((u - 0.12) / 0.08), clamp((1 - u) / 0.06));
      if (held > 0) {
        x.rotate(turn); x.globalAlpha = held; x.strokeStyle = C.text; x.lineWidth = 2; x.beginPath(); x.moveTo(R * 0.42, 0); x.lineTo(R * 1.36, 0); x.stroke();
        x.strokeStyle = C.gray; x.lineWidth = 0.35; x.beginPath(); x.moveTo(R * 0.5, 0); x.lineTo(R * 1.3, 0); x.stroke();
      }
      x.restore();
    });
  }
  /* One place in the whole: which part it falls in, and how far through that is. */
  function show(k, p, unit) {
    var left = p * all(unit), i = 0;
    while (i < PARTS.length - 1 && left > PARTS[i][unit]) left -= PARTS[i++][unit];
    var part = PARTS[i], t = clamp(left / part[unit]), is = part.is;
    k.open.hidden = is === 'print' || is === 'enter';
    k.logo.style.opacity = is === 'logo' ? 1 - settle(t, 0.65, 1) : 0;
    k.cups.style.opacity = is === 'mix' ? Math.min(settle(t, 0, 0.06), 1 - settle(t, 0.94, 1)) : 0;
    if (is === 'mix') drawCups(k.cups, t / 0.95);
    print(k, is === 'print' ? t : 0);
    if (is === 'enter') { k.tool.style.setProperty('--at', mix(-REST * 1.6, REST, settle(t, 0, 1))); pool(k, 0, REST, t); }
    else if (is !== 'print') k.tool.hidden = true;
  }
  function run(k) {
    if (k.began) return;
    k.began = true;
    requestAnimationFrame(function first(from) {
      requestAnimationFrame(function step(now) {
        if (k.el.classList.contains('is-held') || calm.matches) { k.began = false; queue(); return; }
        k.done = clamp((now - from) / all('ms'));
        show(k, k.done, 'ms');
        if (k.done < 1) requestAnimationFrame(step);
      });
    });
  }
  /* The then-and-now rows: real use moves up from last to third. */
  var now = document.querySelector('.bc-model.is-now');
  function loose() {
    var still = calm.matches;
    if (now) now.style.setProperty('--late', still ? 0 : (1 - settle(passed(now), 0.2, 0.75)).toFixed(4));
    scenes.forEach(function (s) {
      if (!s.apps || s.stage) return;
      s.draws.forEach(function (cv, i) { drawApps(cv, still ? [0.36, 0.52, 1][i] : mix([0, 0.36, 0.52][i], [0.36, 0.52, 1][i], passed(cv))); });
    });
    inks.forEach(function (k) {
      var r = k.el.getBoundingClientRect(), hold = k.sheet.getBoundingClientRect();
      if (still) show(k, 1, 'ms');
      else if (k.el.classList.contains('is-held')) show(k, clamp((parseFloat(getComputedStyle(k.sheet.parentNode).top) - r.top) / ((r.height - hold.height) * 0.94)), 'vh');
      else if (!k.began) { show(k, 0, 'ms'); if (hold.top + hold.height * 0.6 < window.innerHeight) run(k); }
    });
  }

  /* A step's picture starts to arrive as its words come in at the foot of the
     window and is whole a little before they reach the middle. */
  function play(s) {
    if (!s.stage) return;
    var h = window.innerHeight;
    s.words.forEach(function (w, i) {
      var r = w.getBoundingClientRect();
      var p = i === 0 ? 1 : clamp((h * 0.98 - (r.top + r.height / 2)) / (h * 0.36));
      if (!s.apps) s.frames[i].style.setProperty('--in', p.toFixed(3));
      s.frames[i].toggleAttribute('data-on', p >= 0.5);
    });
    /* The line beside the words runs from the first step's middle to the
       last's, and the reader is where the middle of the window is. */
    var mid = s.steps.map(function (li) { var r = li.getBoundingClientRect(); return r.top + r.height / 2; });
    var at = (h + BARS) / 2;
    s.el.style.setProperty('--seen', clamp((at - mid[0]) / (mid[mid.length - 1] - mid[0])).toFixed(3));
    if (s.apps) drawApps(s.draws[0], (at - mid[0]) / (mid[mid.length - 1] - mid[0]));
    s.steps.forEach(function (li, i) { if (i === 0 || mid[i] <= at + 1) li.dataset.seen = ''; else delete li.dataset.seen; });
  }
  function pin(s) {
    if (s.stage) return;
    s.stage = document.createElement('div');
    s.stage.className = 'bc-stage';
    s.frames.forEach(function (f, i) { if (!s.apps || i === 0) s.stage.appendChild(f); });
    s.el.appendChild(s.stage);
    s.el.classList.add('is-pinned');
    play(s);
  }
  function unpin(s) {
    if (!s.stage) return;
    s.el.classList.remove('is-pinned');
    s.frames.forEach(function (f, i) {
      f.style.removeProperty('--in');
      s.steps[i].appendChild(f);
    });
    s.stage.remove();
    s.stage = null;
  }
  function set() {
    scenes.forEach(fits.matches ? pin : unpin);
    inks.forEach(function (k) { k.el.classList.toggle('is-held', fits.matches); });
    read();
  }
  set();
  fits.addEventListener('change', set);
  calm.addEventListener('change', queue);

  /* Holding a scene makes the page taller, so an address with a chapter in it
     is found again once the page has its height. A reader who has already
     scrolled is left where they are. */
  var target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  if (target) {
    var moved = false, root = document.documentElement;
    root.style.scrollBehavior = 'auto'; // arrive, rather than travel, or the browser's own move finishes on top of this one
    ['wheel', 'touchstart', 'keydown'].forEach(function (t) { window.addEventListener(t, function () { moved = true; }, { once: true, passive: true }); });
    window.addEventListener('load', function () {
      document.fonts.ready.then(function () { 
        if (!moved) target.scrollIntoView();
        setTimeout(function () { root.style.scrollBehavior = ''; }, 0);
      });
    });
  }
})();
