/* built-curious.js -- the scenes on "Beginning again".
   The page is finished without this file: every step in a scene carries its
   own picture, and nothing waits to be revealed. From 64rem, for a reader who
   has not asked for less motion, the pictures move into one held stage beside
   the steps, and each picture arrives at the pace of the reader's own scroll,
   forward or back. Scrolling itself is never touched.
     swap, wipe  one picture a step, uncovered from below or from the left
     apps        one drawing of forty screens, redrawn at every point of the
                 scroll: one, then a crowd, then a grid
   "Which would you keep?" holds its three screens and builds them: A stands,
   B comes up, and the third is put together out of the two.
   Each attempt in the hallway is stamped as its words are read.
   Each order screen opens sharp, then goes soft around what matters as the
   reader scrolls on.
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
  var PASS = 0.2, TURN = 0.04, REST = 5; // a pass and a turn, as parts of the printing; the margin, in % of the sheet
  /* What the sheet shows, in order: how long each part takes on a phone, in ms,
     and how much scroll it gets where the sheet is held, in vh. */
  var PARTS = [
    { is: 'logo', ms: 1000, vh: 22 },
    { is: 'mix', ms: 7800, vh: 195 },
    { is: 'enter', ms: 400, vh: 14 },
    { is: 'print', ms: 9600, vh: 344 }
  ];
  function all(unit) { return PARTS.reduce(function (n, q) { return n + q[unit]; }, 0); }
  var inks = [].slice.call(document.querySelectorAll('[data-inks]')).map(function (el) {
    var sheet = el.querySelector('.bc-sheet'), tool = document.createElement('canvas'), open = document.createElement('div');
    tool.className = 'bc-squeegee'; tool.setAttribute('aria-hidden', 'true');
    open.className = 'bc-open'; open.setAttribute('aria-hidden', 'true'); open.setAttribute('data-read-aloud', 'skip');
    open.innerHTML = '<img src="../img/faunaform/faunaform-wordmark.svg" width="1049" height="114" alt=""><canvas></canvas>';
    sheet.appendChild(tool); sheet.appendChild(open);
    /* Where the print runs by itself, a way to see it again. It holds its place
       from the start, so nothing moves when it shows, and it stays once shown,
       so it keeps the focus. */
    var again = document.createElement('button');
    again.type = 'button'; again.className = 'bc-replay'; again.setAttribute('data-read-aloud', 'skip');
    again.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 4.5v5h5M4.6 9.5a8 8 0 1 1-.6 4"/></svg>Replay<span class="visually-hidden"> the printing</span>';
    sheet.parentNode.insertBefore(again, sheet.nextSibling);
    var plates = [].slice.call(el.querySelectorAll('.bc-plate'));
    /* Without the scenes' own script, the inks print by themselves. */
    var stir = window.bcCups && window.bcCups(open.children[1]), press = stir && window.bcSqueegee(tool);
    if (!press) PARTS = PARTS.filter(function (q) { return q.is === 'print'; });
    el.style.setProperty('--bc-run', all('vh') + 'vh');
    var k = { el: el, sheet: sheet, again: again, open: open, logo: open.children[0], cups: open.children[1], tool: tool, plates: plates,
      colors: plates.map(function (pl) { return getComputedStyle(pl).color.match(/\d+/g).slice(0, 3).map(Number); }),
      mix: stir, pull: press };
    again.addEventListener('click', function () { k.began = false; run(k); });
    return k;
  });
  /* side is 1 with the blade facing down the sheet, -1 facing up, and between as it turns over */
  function pull(k, n, at, left, side) {
    k.tool.hidden = !k.pull;
    if (k.pull) k.pull({ at: at, n: n, color: k.colors[n], left: left, side: side });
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
    if (p >= 1) k.tool.hidden = true;
    else pull(k, next, at - (n === 3 ? turn * REST * 3 : 0), next > n ? (turn - 0.5) * 2 : 1 - 0.9 * t - 0.1 * clamp(turn * 2),
      (down ? 1 : -1) * (n < 3 ? 1 - 2 * turn : 1));
  }
  /* One place in the whole: which part it falls in, and how far through that is. */
  function show(k, p, unit) {
    var left = p * all(unit), i = 0;
    while (i < PARTS.length - 1 && left > PARTS[i][unit]) left -= PARTS[i++][unit];
    var part = PARTS[i], t = clamp(left / part[unit]), is = part.is;
    k.open.hidden = is === 'print' || is === 'enter';
    k.logo.style.opacity = is === 'logo' ? 1 - settle(t, 0.65, 1) : 0;
    k.cups.style.opacity = is === 'mix' ? Math.min(settle(t, 0, 0.06), 1 - settle(t, 0.94, 1)) : 0;
    if (is === 'mix') k.mix(t / 0.95);
    print(k, is === 'print' ? t : 0);
    if (is === 'enter') pull(k, 0, mix(-REST * 1.6, REST, settle(t, 0, 1)), t, 1);
    else if (is !== 'print') k.tool.hidden = true;
  }
  /* Where the scroll drives it, the scene glides to the reader's place, so a
     wheel's clicks don't show in the ink. */
  function glide(k, goal) {
    k.goal = goal;
    if (k.at === undefined) { k.at = goal; show(k, goal, 'vh'); }
    if (k.gliding || k.at === goal) return;
    k.gliding = true;
    requestAnimationFrame(function first(from) {
      requestAnimationFrame(function step(now) {
        if (calm.matches || !k.el.classList.contains('is-held')) { k.gliding = false; k.at = undefined; queue(); return; }
        k.at += (k.goal - k.at) * (1 - Math.exp((from - now) / 90)); from = now;
        if (Math.abs(k.goal - k.at) < 0.0004) k.at = k.goal;
        show(k, k.at, 'vh');
        if (k.at === k.goal) k.gliding = false; else requestAnimationFrame(step);
      });
    });
  }
  function run(k) {
    if (k.began) return;
    k.began = true;
    /* a newer run, from the button, ends this one */
    var turn = k.turn = (k.turn || 0) + 1;
    requestAnimationFrame(function first(from) {
      requestAnimationFrame(function step(now) {
        if (k.turn !== turn) return;
        if (k.el.classList.contains('is-held') || calm.matches) { k.began = false; queue(); return; }
        k.done = clamp((now - from) / all('ms'));
        show(k, k.done, 'ms');
        if (k.done < 1) requestAnimationFrame(step); else k.again.dataset.on = '';
      });
    });
  }
  /* ---- which one would you keep ----
     B comes up beside A. Then the third screen opens with nothing on it, its
     green card comes in once that screen is whole, the note slides over from B,
     the checklist from A, and Accept lands last. Held, it runs over the length
     of the hold. On a phone the screens are already
     one after another, so only the third builds, from below, as it passes. */
  var build = [].slice.call(document.querySelectorAll('.bc-hold')).map(function (el) {
    var shots = [].slice.call(el.querySelectorAll('.bc-shot')), keep = el.querySelector('.bc-keep'), from = el.querySelectorAll('.bc-from');
    var parts = [
      { is: 'note', of: 1, up: 0, t: [0.46, 0.6], tag: from[0] },
      { is: 'list', of: 0, up: 0.216, t: [0.62, 0.78], tag: from[1] }, // the checklist sits this much higher on A
      { is: 'accept', t: [0.8, 0.88] }
    ];
    parts.forEach(function (q) {
      var im = document.createElement('img');
      q.el = document.createElement('div'); q.el.className = 'bc-piece bc-piece--' + q.is; q.el.setAttribute('aria-hidden', 'true');
      im.alt = ''; q.el.appendChild(im);
      im.width = 1170; im.height = 1761; im.loading = 'lazy'; im.src = shots[2].querySelector('img').src;
      shots[2].insertBefore(q.el, from[0]);
    });
    return { el: el, b: el.querySelector('li:nth-child(2)'), keep: keep, shots: shots, parts: parts };
  });
  var roomy = window.matchMedia('(min-width: 64rem) and (min-height: 47rem) and (prefers-reduced-motion: no-preference)');
  var across = window.matchMedia('(min-width: 64rem)');
  function put(el, name, on) { if (el.hasAttribute(name) !== on) el.toggleAttribute(name, on); }
  function assemble(k) {
    var held = k.el.classList.contains('is-held'), wide = across.matches, t;
    k.el.classList.toggle('is-building', !calm.matches);
    if (calm.matches) return;
    if (held) {
      var three = k.keep.parentNode, r = k.el.getBoundingClientRect();
      t = clamp((parseFloat(getComputedStyle(three).top) - r.top) / (r.height - three.offsetHeight));
    } else t = wide ? passed(k.shots[2]) : 0.3 + 0.7 * passed(k.shots[2]);
    var b = wide ? settle(t, 0.06, 0.24) : 1, screen = settle(t, 0.3, 0.39);
    k.b.style.setProperty('--in', b.toFixed(4));
    k.keep.style.setProperty('--in', screen.toFixed(4));
    put(k.keep, 'data-ground', screen === 1);
    put(k.b, 'data-said', b > 0.9);
    put(k.keep, 'data-said', t >= 0.88);
    k.el.classList.toggle('is-built', t >= 0.88);
    var home = k.shots[2].getBoundingClientRect();
    k.parts.forEach(function (q) {
      var p = settle(t, q.t[0], q.t[1]), x = 0, y = home.height * 0.02;
      if (wide && q.tag) { x = k.shots[q.of].getBoundingClientRect().left - home.left; y = -q.up * home.height; }
      q.el.style.transform = 'translate(' + (x * (1 - p)).toFixed(1) + 'px,' + (y * (1 - p)).toFixed(1) + 'px)';
      q.el.style.opacity = wide && q.tag ? 1 : p.toFixed(3);
      put(q.el, 'data-on', p > 0);
      put(q.el, 'data-away', wide && !!q.tag && p > 0 && p < 1);
      if (q.tag) put(q.tag, 'data-on', p === 1);
    });
  }

  /* The stamps on the three attempts. Each comes down once, when its words
     reach the middle of the window, where the line beside them marks the step.
     One already passed on arrival is just there. */
  var stamps = [].slice.call(document.querySelectorAll('.bc-stamp'));
  function stamp() {
    stamps = stamps.filter(function (el) {
      var r = el.parentNode.getBoundingClientRect(), waiting = el.classList.contains('is-waiting');
      var reached = r.top + r.height / 2 < (window.innerHeight + BARS) / 2 + window.innerHeight * 0.05;
      if (!calm.matches && !reached) { if (!waiting) el.classList.add('is-waiting'); return true; }
      el.classList.remove('is-waiting');
      if (waiting && !calm.matches && r.bottom > 0) el.classList.add('is-stamped');
      return false;
    });
  }

  /* The order screens. The picture on the page is the focused one; a clear copy
     goes over it here, and the reader's scroll takes the copy away: once a
     screen is whole and they have scrolled a little further. Scrolling back up
     clears it again. */
  var LOOK = 0.16; // how much scroll a held screen stays clear for, in windows
  var looks = [].slice.call(document.querySelectorAll('.bc-scene--order .bc-shot')).map(function (shot, i) {
    var pic = shot.querySelector('picture'), clear = pic.cloneNode(true), im = clear.querySelector('img');
    [].forEach.call(clear.children, function (c) {
      var at = c === im ? 'src' : 'srcset';
      c.setAttribute(at, c.getAttribute(at).replace(/\.webp.*$/, '-clear.webp?v=1'));
    });
    im.alt = ''; clear.className = 'bc-clear'; clear.setAttribute('aria-hidden', 'true');
    shot.insertBefore(clear, pic.nextSibling);
    return { shot: shot, first: i === 0, words: shot.closest('.bc-step').querySelector('.bc-step-text') };
  });
  function look() {
    looks.forEach(function (k) {
      var h = window.innerHeight, on;
      if (k.shot.closest('.bc-stage')) {
        /* The first is whole when the stage takes hold, with its words in the
           middle of the window; the others when play() brings them up. */
        var r = k.words.getBoundingClientRect();
        on = r.top + r.height / 2 <= (k.first ? (h + BARS) / 2 : h * 0.8) - h * LOOK;
      } else on = passed(k.shot) === 1;
      k.shot.classList.toggle('is-focused', on);
    });
  }

  /* The then-and-now rows: real use moves up from last to third. */
  var now = document.querySelector('.bc-model.is-now');
  function loose() {
    var still = calm.matches;
    build.forEach(assemble);
    stamp();
    look();
    if (now) now.style.setProperty('--late', still ? 0 : (1 - settle(passed(now), 0.2, 0.75)).toFixed(4));
    scenes.forEach(function (s) {
      if (!s.apps || s.stage) return;
      s.draws.forEach(function (cv, i) { drawApps(cv, still ? [0.36, 0.52, 1][i] : mix([0, 0.36, 0.52][i], [0.36, 0.52, 1][i], passed(cv))); });
    });
    inks.forEach(function (k) {
      var r = k.el.getBoundingClientRect(), hold = k.sheet.getBoundingClientRect();
      if (still) show(k, 1, 'ms');
      else if (k.el.classList.contains('is-held')) glide(k, clamp((parseFloat(getComputedStyle(k.sheet.parentNode).top) - r.top) / ((r.height - hold.height) * 0.94)));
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
    build.forEach(function (k) { k.el.classList.toggle('is-held', roomy.matches); });
    read();
  }
  set();
  fits.addEventListener('change', set);
  roomy.addEventListener('change', set);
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
