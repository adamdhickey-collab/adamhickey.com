/* built-curious.js -- the scenes on "Built because I was curious".
   The page is finished without this file: every step in a scene carries its
   own picture, and nothing waits to be revealed. From 64rem, for a reader who
   has not asked for less motion, the pictures move into one held frame beside
   the steps, and the frame follows whichever step is at the middle of the
   window. Scrolling itself is never touched.
     swap, wipe  one picture a step, and the current one is on top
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
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(read); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  read();

  /* ---- the scenes ---- */
  if (!('IntersectionObserver' in window)) return;
  var fits = window.matchMedia('(min-width: 64rem) and (min-height: 38rem) and (prefers-reduced-motion: no-preference)');
  var scenes = [].slice.call(document.querySelectorAll('.bc-scene')).map(function (el) {
    var steps = [].slice.call(el.querySelectorAll('.bc-step'));
    return { el: el, steps: steps, frames: steps.map(function (s) { return s.querySelector('.bc-frame'); }), morph: el.dataset.scene === 'morph' };
  });

  function show(s, n) {
    s.steps.forEach(function (li, i) { li.classList.toggle('is-current', i === n); });
    if (s.morph) s.frames[0].firstElementChild.setAttribute('data-step', n);
    else s.frames.forEach(function (f, i) {
      f.classList.toggle('is-shown', i <= n);
      f.classList.toggle('is-under', i < n);
    });
  }
  function pin(s) {
    s.stage = document.createElement('div');
    s.stage.className = 'bc-stage';
    s.frames.forEach(function (f, i) { if (!s.morph || i === 0) s.stage.appendChild(f); });
    s.el.appendChild(s.stage);
    s.el.classList.add('is-pinned');
    show(s, 0);
    s.io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) show(s, s.steps.indexOf(e.target)); });
    }, { rootMargin: '-50% 0px -50% 0px' });
    s.steps.forEach(function (li) { s.io.observe(li); });
  }
  function unpin(s) {
    if (!s.stage) return;
    s.io.disconnect();
    s.el.classList.remove('is-pinned');
    s.frames.forEach(function (f, i) {
      f.classList.remove('is-shown', 'is-under');
      s.steps[i].classList.remove('is-current');
      s.steps[i].appendChild(f);
    });
    if (s.morph) s.frames[0].firstElementChild.setAttribute('data-step', 0);
    s.stage.remove();
    s.stage = null;
  }
  function set() { scenes.forEach(fits.matches ? pin : unpin); queue(); }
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
