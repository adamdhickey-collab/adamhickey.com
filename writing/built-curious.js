/* built-curious.js -- the scenes on "Built because I was curious".
   The page is finished without this file: every step in a scene carries its
   own picture, and nothing waits to be revealed. From 64rem, for a reader who
   has not asked for less motion, the pictures move into one held stage beside
   the steps, and each picture arrives at the pace of the reader's own scroll,
   forward or back. Scrolling itself is never touched.
     swap, wipe  one picture a step, uncovered from below or from the left
     morph       one drawing whose data-step the stylesheet redraws
   The chapter bar's fill and its current link are position, not motion, so
   they run for everyone. */
(function () {
  'use strict';

  /* ---- the chapter bar ---- */
  var links = [].slice.call(document.querySelectorAll('.bc-toc a'));
  var chapters = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var flow = document.querySelector('[data-progress]');
  var queued = false;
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
      if (i === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    if (flow) {
      var f = flow.getBoundingClientRect();
      flow.style.setProperty('--read', clamp((window.innerHeight * 0.85 - f.top) / (window.innerHeight * 0.5)).toFixed(3));
    }
    scenes.forEach(play);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(read); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);

  /* ---- the scenes ---- */
  var fits = window.matchMedia('(min-width: 64rem) and (min-height: 38rem) and (prefers-reduced-motion: no-preference)');
  var scenes = [].slice.call(document.querySelectorAll('.bc-scene')).map(function (el) {
    var steps = [].slice.call(el.querySelectorAll('.bc-step'));
    return {
      el: el, steps: steps, morph: el.dataset.scene === 'morph',
      words: steps.map(function (s) { return s.querySelector('.bc-step-text'); }),
      frames: steps.map(function (s) { return s.querySelector('.bc-frame'); })
    };
  });

  /* A step's picture starts to arrive as its words come in at the foot of the
     window and is whole a little before they reach the middle. */
  function play(s) {
    if (!s.stage) return;
    var h = window.innerHeight, now = 0;
    s.words.forEach(function (w, i) {
      var r = w.getBoundingClientRect();
      var p = i === 0 ? 1 : clamp((h * 0.98 - (r.top + r.height / 2)) / (h * 0.36));
      if (p > 0.5) now = i;
      if (!s.morph) s.frames[i].style.setProperty('--in', p.toFixed(3));
    });
    if (s.morph) s.frames[0].firstElementChild.setAttribute('data-step', now);
  }
  function pin(s) {
    if (s.stage) return;
    s.stage = document.createElement('div');
    s.stage.className = 'bc-stage';
    s.frames.forEach(function (f, i) { if (!s.morph || i === 0) s.stage.appendChild(f); });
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
    if (s.morph) s.frames[0].firstElementChild.setAttribute('data-step', 0);
    s.stage.remove();
    s.stage = null;
  }
  function set() { scenes.forEach(fits.matches ? pin : unpin); read(); }
  set();
  fits.addEventListener('change', set);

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
