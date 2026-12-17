/* ==========================================================================
   read-aloud.js -- "Listen in my voice."

   Pressing the button plays the page's own recording, made in Adam's cloned
   voice, and marks the words as they are spoken, scrolling to keep the live
   sentence in view all the way to the bottom. Styling is in read-aloud.css;
   this file decides what gets read, in what order, and what is lit while it
   is being said.

   ONE VOICE, AND NO CHOICE OF IT, since 2026-12-15 (owner). The player had a
   menu of every voice on the reader's machine, with the recording at the top
   of it. The recording is the point, so the menu is gone and so is anything a
   reader picked from it before. The browser's synthesiser is still here as the
   fallback, for a page edited since it was recorded or a file that will not
   play, and the button and the player both say so when it is the one talking.

   WHY THE BUTTON IS BUILT HERE rather than written into twenty-four
   pages. Two reasons, and the second is the one that decides it.
   Twenty-four copies of a control is how the two headers drifted apart
   before site-nav.css existed. And a button that cannot work without
   JavaScript should not be in the HTML. A browser with no speechSynthesis
   (the one inside the LinkedIn app on Android is the real case) gets the
   button once the recording has arrived, and none on a page without one.

   IT BREATHES. Sentence, paragraph, heading and the label above a heading
   are each followed by a measured silence, and the reading is pitched a
   shade under the API's default rate. Both are worth more than the choice
   of voice: a synthesiser sounds like a machine mostly because it does not
   stop, and no voice on the reader's machine fixes that. The gaps shorten
   with the speed control, or they swamp a 1.5x reading.

   WHY SENTENCES, NOT THE PAGE. Handing the synthesiser one long string is
   the obvious implementation and it fails twice. Chrome stops speaking a
   single utterance after about fifteen seconds, silently and mid-word; and
   the only position report is `boundary`, which Safari does not fire for
   most voices, so a page-long utterance there gives no way at all to know
   where the voice has got to. One utterance per sentence answers both: the
   sentence is lit by `start` and `end`, which every browser fires, and no
   utterance runs long enough to hit the Chrome ceiling. Sentences over ~180
   characters are further split at clause breaks for the same reason.

   Word-level marking rides on top of `boundary` where it exists and is
   simply absent where it does not. When the first sentence finishes without
   one, .ra-no-words goes on the root and the CSS promotes the sentence band
   to the strong fill -- the granularity degrades, the salience does not.

   WHY THE Highlight API AND NOT SPANS. Wrapping sentences in <span> means
   rewriting the article's DOM, which breaks on every sentence that crosses
   an <a> or an <em> -- and this site's prose is full of both -- and leaves
   the reader copying markup that was not there a moment ago. CSS.highlights
   paints arbitrary Ranges with no DOM change at all, so a sentence spanning
   three inline elements is one Range and one highlight. Where it is missing,
   the fallback marks the whole paragraph with a class.
   ========================================================================== */
(() => {
  'use strict';

  /* The page's own recording, where it has one: the path its script tag gives,
     resolved against the page. See "The recording" below. */
  const tag = document.currentScript;
  const recordingAt = tag && tag.dataset.recording;

  const synth = typeof window.SpeechSynthesisUtterance === 'function'
    ? window.speechSynthesis : null;
  if (!synth && !recordingAt) return;
  const main = document.querySelector('main');
  if (!main) return;

  const hush = () => { if (synth) synth.cancel(); };

  const HAS_HL = typeof CSS !== 'undefined' && CSS.highlights &&
                 typeof window.Highlight === 'function';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  /* --------------------------------------------------------------------
     What gets read.

     Every text-bearing block inside <main>, in document order, minus the
     things that are not prose: navigation, anything hidden from the
     accessibility tree, and the control this script adds itself. A block
     that contains another block is a wrapper, and reading it would say its
     children twice. -------------------------------------------------- */
  const BLOCKS = 'h1, h2, h3, h4, p, li, blockquote, figcaption, dt, dd, summary';
  /* The hook is read as a list of words rather than a whole value, because
     one element can want two of them: the prototype's row of actions is both
     where the control goes and a thing not to read out. */
  const SKIP = 'nav, .site-nav, .case-toc, .skip-link, [aria-hidden="true"],' +
               '[hidden], [data-read-aloud~="skip"]';

  const collect = () => {
    const out = [];
    for (const el of main.querySelectorAll(BLOCKS)) {
      if (el.closest(SKIP)) continue;
      if (el.querySelector(BLOCKS)) continue;
      if (!el.textContent.trim()) continue;
      /* A closed panel or a hidden tab is not read. A closed disclosure is:
         its summary is on the page as a question, and its answer is the
         next thing a listener expects, so the answer is kept and the
         disclosure opens when the reading reaches it (markSegment). Until
         2026-11-16 a lesson's "Check yourself" was read as two answers
         with no questions, or as nothing (owner, the same day). */
      if (!el.getClientRects().length) {
        const shut = el.closest('details:not([open])');
        if (!shut || el.closest('summary') || !shut.getClientRects().length) continue;
      }
      out.push(el);
    }
    return out;
  };

  /* A block flattened to one string, plus the text nodes it came from, so a
     character offset in that string can be turned back into a DOM position.
     This is what lets a sentence cross an <a> or a <mark> without anyone
     having to think about it. */
  /* Two things a row in a figure needs that prose does not (owner,
     2026-11-17). QUIET is text inside a block that is on the page for the
     eye and left out of the reading: the small line under a stack row's
     name, "is it worth it", "4 sections". PART is a name set beside its
     own line in one <li>, "Discovery" and then what Discovery holds. The
     two are separate spans with no space between them, so read as one
     string they came out as one word, "DiscoveryBusiness"; the end of a
     PART is a cut in the reading, with a label's pause after it. */
  /* "(opens in a new tab)" is for a screen reader choosing a link. A listener
     is choosing nothing, and heard it in the middle of a sentence. */
  const QUIET = '[aria-hidden="true"], [data-read-aloud~="skip"], .shift-stack-name small,' +
                'a[target="_blank"] .visually-hidden, a[target="_blank"] .sr-only, .ckw-full';
  const PART = '.shift-stack-name, .shift-stage-name,' +
               '.glance-title > span:first-child, .build-era-title > span:first-child';
  /* The same join happens wherever a block holds lines of its own: a source's
     title over its publisher, a time beside what happened at it. So text that
     crosses the edge of a box laid out as a block is cut there too, by what
     the box is rather than by name (since 2026-12-15; the page read "9:14
     amPayment issued"). PART is left for a name that is laid out inline. */
  const boxOf = (node, el) => {
    for (let n = node.parentElement; n && n !== el; n = n.parentElement) {
      if (!/^(inline|contents|none|ruby)/.test(getComputedStyle(n).display)) return n;
    }
    return el;
  };

  const textMap = (el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue && n.parentElement &&
                          !n.parentElement.closest(QUIET))
        ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    });
    const runs = [];
    let text = '', n;
    while ((n = walker.nextNode())) {
      runs.push({ node: n, at: text.length });
      text += n.nodeValue;
    }
    const cuts = [];
    for (let i = 1; i < runs.length; i++) {
      /* Where there is a space the two already read as one phrase. */
      if (/\s/.test(text[runs[i].at - 1]) || /^\s/.test(runs[i].node.nodeValue)) continue;
      if (boxOf(runs[i - 1].node, el) !== boxOf(runs[i].node, el)) cuts.push(runs[i].at);
    }
    for (const part of el.querySelectorAll(PART)) {
      for (let i = runs.length - 1; i >= 0; i--) {
        if (part.contains(runs[i].node)) {
          cuts.push(runs[i].at + runs[i].node.nodeValue.length);
          break;
        }
      }
    }
    return { runs, text, cuts: [...new Set(cuts)].sort((a, b) => a - b) };
  };

  /* A sentence that runs across a cut is two pieces, one each side. */
  const splitAt = (ranges, cuts) => {
    if (!cuts.length) return ranges;
    const out = [];
    for (const [s, e] of ranges) {
      let at = s;
      for (const c of cuts) {
        if (c > at && c < e) { out.push([at, c]); at = c; }
      }
      out.push([at, e]);
    }
    return out;
  };

  const locate = (runs, offset) => {
    for (let i = runs.length - 1; i >= 0; i--) {
      if (offset >= runs[i].at) {
        const node = runs[i].node;
        return { node, offset: Math.min(offset - runs[i].at, node.nodeValue.length) };
      }
    }
    return null;
  };

  const rangeOf = (map, from, to) => {
    const a = locate(map.runs, from), b = locate(map.runs, to);
    if (!a || !b) return null;
    try {
      const r = document.createRange();
      r.setStart(a.node, a.offset);
      r.setEnd(b.node, b.offset);
      return r;
    } catch (e) { return null; }
  };

  /* --------------------------------------------------------------------
     Sentences. Intl.Segmenter knows that "e.g." and "Mr." are not the end
     of anything; the regex fallback does not, and is only reached on a
     browser old enough that the highlight is gone too. ---------------- */
  const sentences = (text) => {
    const out = [];
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      for (const s of new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)) {
        out.push([s.index, s.index + s.segment.length]);
      }
    } else {
      const re = /[^.!?]+[.!?]*\s*/g;
      let m;
      while ((m = re.exec(text))) out.push([m.index, m.index + m[0].length]);
    }
    return out;
  };

  /* Chrome's fifteen-second ceiling, in characters. A sentence longer than
     this is spoken in clauses, cut at a comma, a semicolon, a colon or an
     em dash, and at a word if it has none of those. */
  const MAX = 180;

  const clauses = (text, from, to) => {
    if (to - from <= MAX) return [[from, to]];
    const marks = [];
    const re = /[,;:—]\s/g;
    const slice = text.slice(from, to);
    let m;
    while ((m = re.exec(slice))) marks.push(from + m.index + m[0].length);
    const parts = [];
    let at = from;
    while (to - at > MAX) {
      let cut = -1;
      for (const b of marks) {
        if (b <= at) continue;
        if (b - at > MAX) break;
        cut = b;
      }
      if (cut < 0) {
        const space = text.lastIndexOf(' ', at + MAX);
        cut = space > at ? space + 1 : to;
      }
      parts.push([at, cut]);
      at = cut;
    }
    if (at < to) parts.push([at, to]);
    return parts;
  };

  /* --------------------------------------------------------------------
     Pauses.

     The single biggest reason a synthesiser sounds like a machine is that it
     does not breathe: sentence runs into sentence, paragraph into heading,
     at exactly the same interval. A reader does not do that, and the fix is
     not a better voice -- it is silence in the right places.

     These are milliseconds of held silence AFTER a piece of speech, chosen
     by what comes next. They are not motion, so MOTION.md's six durations do
     not govern them; a pause in speech is measured against the ear.

     A label -- "Key idea 2 of 6", "Writing, 4 min read" -- gets the SHORT
     gap rather than the long one, because it belongs to the heading it
     introduces. Running it into that heading, which is what the first
     version did, made the two sound like one sentence. ---------------- */
  const GAP = {
    sentence:  140,   /* within a paragraph: a breath, not a stop */
    paragraph: 340,   /* paragraph to paragraph */
    label:     260,   /* an eyebrow, and then the heading it names */
    heading:   420,   /* a heading, and then the prose under it */
    section:   760    /* the argument turning: into a heading or its label */
  };
  const LABEL = '.writing-eyebrow, .writing-recap-label, .case-kicker,' +
                '.eng3-kicker, .build-next-eyebrow, .glance-kicker';
  const isHead = (el) => /^H[1-4]$/.test(el.tagName);
  const isLabel = (el) => el.matches(LABEL);

  const gapBetween = (a, b) => {
    if (!b) return 0;                       /* the end of the page */
    if (a === b) return GAP.sentence;
    if (isLabel(a)) return GAP.label;
    if (isHead(a)) return GAP.heading;
    if (isHead(b) || isLabel(b)) return GAP.section;
    return GAP.paragraph;
  };

  /* The reading list: one entry per thing that will be spoken, each holding
     the block it lives in, the offsets of its own text within that block,
     and the exact string handed to the synthesiser. The offsets are trimmed
     of leading and trailing whitespace so the mark grips the words rather
     than the gap after them, and so a `boundary` charIndex -- which counts
     from the start of the string given to speak() -- lands on the right
     character without an adjustment. */
  const build = () => {
    const segs = [];
    for (const el of collect()) {
      const map = textMap(el);
      for (const [s, e] of splitAt(sentences(map.text), map.cuts)) {
        for (let [a, b] of clauses(map.text, s, e)) {
          const raw = map.text.slice(a, b);
          const part = map.cuts.includes(b);    /* before the trim moves b */
          if (!/[a-z0-9]/i.test(raw)) continue;    /* punctuation or whitespace alone */
          a += raw.length - raw.replace(/^\s+/, '').length;
          b -= raw.length - raw.replace(/\s+$/, '').length;
          if (b <= a) continue;
          segs.push({ el, map, from: a, to: b, text: map.text.slice(a, b),
                      part });
        }
      }
    }
    for (let i = 0; i < segs.length; i++) {
      segs[i].gap = gapBetween(segs[i].el, segs[i + 1] && segs[i + 1].el);
      /* A row's name, and then its line: the pause a label gets. */
      if (segs[i].part && segs[i + 1] && segs[i + 1].el === segs[i].el) segs[i].gap = GAP.label;
    }
    return segs;
  };

  /* --------------------------------------------------------------------
     Marking. ---------------------------------------------------------- */
  let segHL = null, wordHL = null;
  if (HAS_HL) {
    segHL = new Highlight();
    wordHL = new Highlight();
    CSS.highlights.set('read-aloud-segment', segHL);
    CSS.highlights.set('read-aloud-word', wordHL);
  }
  let blockMarked = null;

  const unmark = () => {
    if (HAS_HL) { segHL.clear(); wordHL.clear(); }
    if (blockMarked) { blockMarked.classList.remove('is-reading-block'); blockMarked = null; }
  };

  const markSegment = (seg) => {
    unmark();
    /* An answer inside a closed disclosure opens it, so what is heard is
       on the page; the summary before it has already been read. */
    for (let d = seg.el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) {
      if (!d.open) d.open = true;
    }
    if (HAS_HL) {
      const r = rangeOf(seg.map, seg.from, seg.to);
      if (r) segHL.add(r);
    } else {
      seg.el.classList.add('is-reading-block');
      blockMarked = seg.el;
    }
  };

  let sawWords = false;
  const markWord = (seg, ev) => {
    if (!HAS_HL) return;
    const at = ev.charIndex || 0;
    let len = ev.charLength;
    if (!len || len < 1) {
      const m = /^\S+/.exec(seg.text.slice(at));
      len = m ? m[0].length : 0;
    }
    if (!len) return;
    if (!sawWords) { sawWords = true; root.classList.remove('ra-no-words'); }
    wordHL.clear();
    const r = rangeOf(seg.map, seg.from + at, seg.from + at + len);
    if (r) wordHL.add(r);
  };

  /* --------------------------------------------------------------------
     Following. Scroll only when the live sentence has left the comfortable
     band, so an ordinary paragraph is read without the page moving at all,
     and a reader who has scrolled ahead is left alone for a few seconds. */
  /* A sideways track -- the five screens above the cockpit are a scroll-snap
     list with all five in the document, side by side -- holds prose that the
     page's own vertical scroll can never bring into view. The slide is a
     child of the track, so the same arithmetic the slideshow's own controls
     use puts it on the track's starting edge: the distance between two
     children's offsets is the scroll between them.

     Nothing here knows about the cockpit. It is the general case of text that
     is laid out and off screen, and a track that is already showing the slide
     is left alone rather than nudged to the pixel. */
  const trackOf = (el) => {
    for (let n = el.parentElement; n && n !== main.parentElement; n = n.parentElement) {
      if (n.scrollWidth - n.clientWidth > 8 &&
          /auto|scroll/.test(getComputedStyle(n).overflowX)) return n;
    }
    return null;
  };

  const followAcross = (seg) => {
    const track = trackOf(seg.el);
    if (!track || !track.firstElementChild) return;
    let slide = seg.el;
    while (slide && slide.parentElement !== track) slide = slide.parentElement;
    if (!slide) return;
    const to = slide.offsetLeft - track.firstElementChild.offsetLeft;
    if (Math.abs(track.scrollLeft - to) < 8) return;
    track.scrollTo({ left: to, behavior: reduce.matches ? 'auto' : 'smooth' });
  };

  let handScrolledAt = 0;
  const follow = (seg) => {
    if (Date.now() - handScrolledAt < 4000) return;
    followAcross(seg);
    const r = rangeOf(seg.map, seg.from, seg.to);
    const rect = (r ? r : seg.el).getBoundingClientRect();
    if (!rect.height && !rect.width) return;
    const h = window.innerHeight;
    if (rect.top >= h * 0.15 && rect.bottom <= h * 0.72) return;
    window.scrollTo({
      top: window.scrollY + rect.top - h * 0.32,
      behavior: reduce.matches ? 'auto' : 'smooth'
    });
  };

  /* --------------------------------------------------------------------
     The fallback voice, for when the recording cannot be used: the preference
     list below, the platform's best-sounding English voices first, and then
     the browser's own default.

     getVoices() is empty on the first call in most browsers and fills in
     asynchronously, so this is run again from the voiceschanged listener
     further down. ----------------------------------------------------- */
  let voice = null;
  /* Two voices by name ahead of the general order, since 2026-11-17. Zoe
     (Premium) is the default wherever it is installed: sorted by name
     alone, a machine with Ava (Premium) as well reached for Ava. Google UK
     English is the fallback, which is every Chrome that has no Zoe; the
     Female voice sorts ahead of the Male one. Everything after is what is
     left for a browser with neither. */
  const WANTED = [/^zoe\b.*premium/i, /google uk english/i,
                  /premium/i, /enhanced/i, /natural/i,
                  /google us english/i, /samantha/i, /\bava\b/i, /daniel/i];

  /* Apple ships these alongside the real voices, and they are jokes and
     sound effects rather than anything that can read four thousand words:
     Zarvox, Trinoids, a church organ, a sheep. Albert, Fred, Junior, Kathy
     and Ralph are the 1990s MacinTalk set, kept for compatibility and no
     more listenable. The default system voice on the machine this was written
     on was Albert.

     A denylist and not a heuristic, because there is no signal to read: the
     good voices and the joke voices are both bare first names. If it ever
     strips a list down to nothing -- another platform, another set of names
     -- everything is considered instead, below. */
  const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|pipe organ|ralph|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|princess|bruce)\b/i;

  const pickVoice = () => {
    if (!synth) return;
    const en = synth.getVoices().filter((v) => /^en(-|$)/i.test(v.lang));
    const real = en.filter((v) => !NOVELTY.test(v.name));
    const list = (real.length ? real : en).sort((a, b) => a.name.localeCompare(b.name));
    if (!list.length) return;
    for (const want of WANTED) {
      const hit = list.find((v) => want.test(v.name));
      if (hit) { voice = hit; return; }
    }
    voice = list.find((v) => v.default) || list[0];
  };
  pickVoice();

  /* --------------------------------------------------------------------
     The recording.

     Since 2026-12-15 a page can carry its own reading, made ahead of time in
     Adam's cloned voice by scripts/narrate.mjs: an audio file, and a JSON
     file holding every piece of text in it with the time each word starts.
     Where there is one it is what plays. Everything else here is the same
     either way: the same pieces, the same marks, the same player.

     IT IS PLAYED ONLY IF IT SAYS WHAT THE PAGE SAYS. Each piece on the page
     has to be found in the recording, in order and word for word, or the
     whole reading goes to the browser's voice: a page edited since it was
     recorded must not be read out as it used to be. The other direction is
     allowed, because a piece can be in the recording and not on this screen
     (a line hidden on a phone); that stretch is skipped. Whitespace is
     flattened on both sides, since re-wrapping the HTML changes nothing a
     listener hears, and words are matched by position for the same reason. */
  let recording = null, useRecording = false, audio = null, frame = 0;

  /* What the button and the player say. True from load on a page with a
     recording, before its timings have arrived, so the button does not change
     its words as the page settles; false once the recording is ruled out. */
  let own = !!recordingAt;

  const flat = (t) => t.replace(/\s+/g, ' ').trim();

  const align = (list) => {
    let j = 0;
    const found = [];
    for (const seg of list) {
      const want = flat(seg.text);
      while (j < recording.segs.length && recording.segs[j].text !== want) j++;
      if (j === recording.segs.length) return false;
      found.push(j++);
    }
    list.forEach((seg, i) => {
      const rec = recording.segs[found[i]];
      const after = recording.segs[found[i] + 1];
      seg.rec = {
        from: i ? rec.w[0] : 0,
        to: after ? after.w[0] : Infinity,
        w: rec.w,
        words: [...seg.text.matchAll(/\S+/g)].map((m) => [m.index, m[0].length])
      };
    });
    return true;
  };

  /* --------------------------------------------------------------------
     The controls. -----------------------------------------------------
     A `run` token guards every callback: cancel() makes the synthesiser
     fire end or error on whatever it was holding, and without the guard
     that stale event advances the new reading by one. */
  /* The rate the reader sees, times the pace the prose is read at. 0.95 is
     a shade under the API's default: the synthesiser's 1.0 is pitched at
     hearing a notification, not at following an argument, and the essays are
     long. "1x" on the control means this pace, not the API's. */
  const RATES = [1, 1.25, 1.5, 0.75];
  const BASE_RATE = 0.95;
  let segs = [], at = 0, run = 0, playing = false, rateIx = 0;

  /* Silence between two pieces of speech is real playback, so it has to obey
     pause and stop like speech does. `paused` is this script's own flag
     rather than synth.paused, because during a gap there is nothing speaking
     for the synthesiser to have an opinion about; `resumeAt` is where to
     pick up if the reader pauses mid-silence. */
  let paused = false, gapTimer = null, resumeAt = null;
  const clearGap = () => { clearTimeout(gapTimer); gapTimer = null; };

  const advance = (n, gap, token) => {
    clearGap();
    /* A pause is a length of time in the reading, so it shortens with the
       speed: held at 1x through a 1.5x reading, the silences swamp it. */
    gapTimer = setTimeout(() => {
      gapTimer = null;
      if (token !== run || !playing) return;
      if (paused) { resumeAt = n; return; }
      speakAt(n);
    }, gap / RATES[rateIx]);
  };

  /* Transport glyphs are solid, not stroked. Drawn as outlines at 14px they
     were two hairlines and a hollow square, which read on screen as an empty
     button; the speaker keeps the site's stroked icon style because its arcs
     are lines. */
  const svg = (d, solid) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"' +
    (solid ? ' fill="currentColor">'
           : ' fill="none" stroke="currentColor" stroke-width="2"' +
             ' stroke-linecap="round" stroke-linejoin="round">') + d + '</svg>';
  const PLAY = svg('<path d="M7 4.5v15a1 1 0 0 0 1.54.84l11.2-7.5a1 1 0 0 0 0-1.68L8.54 3.66A1 1 0 0 0 7 4.5z"/>', true);
  const PAUSE = svg('<rect x="6" y="4" width="4.5" height="16" rx="1"/><rect x="13.5" y="4" width="4.5" height="16" rx="1"/>', true);
  /* Previous and next are a bar and a triangle, the mark every player uses
     for "the one before" and "the one after". Stop is a cross, drawn as lines
     like the speaker: it closes the bar as well as ending the reading, and a
     solid square beside Pause read as a second transport button. */
  const PREV = svg('<rect x="5" y="5" width="2.5" height="14" rx="1"/><path d="M19 5.6v12.8a1 1 0 0 1-1.55.83l-9.2-6.4a1 1 0 0 1 0-1.66l9.2-6.4A1 1 0 0 1 19 5.6z"/>', true);
  const NEXT = svg('<rect x="16.5" y="5" width="2.5" height="14" rx="1"/><path d="M5 5.6v12.8a1 1 0 0 0 1.55.83l9.2-6.4a1 1 0 0 0 0-1.66l-9.2-6.4A1 1 0 0 0 5 5.6z"/>', true);
  const CLOSE = svg('<path d="M6 6l12 12M18 6 6 18"/>', false);
  const SPEAKER = svg('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/>', false);

  const bar = document.createElement('div');
  bar.className = 'ra-bar';
  bar.setAttribute('data-read-aloud', 'skip');
  const listen = document.createElement('button');
  listen.type = 'button';
  listen.className = 'ra-listen';
  bar.appendChild(listen);

  /* Adam at rest, with a small speech bubble clear of his face. The first one
     was drawn mid-sentence with the bubble against his glasses, and at this
     size it was loud and crowded (owner, 2026-12-15). The
     label beside it says what it shows, so it is empty to a screen reader. */
  const ME = '<img class="ra-me" src="' + new URL('img/site/adam-speaking.webp?v=2', tag ? tag.src : location.href).href +
    '" width="47" height="40" alt="" decoding="async">';

  /* Under the dek, above the first section: the offer to listen belongs
     next to the sentence that says what the page is, not at the top of the
     chrome. The h1's parent is the hero container in all three page
     families, and the paragraph after the h1 is the dek where there is one.

     A page whose hero does not end on its dek says where to go instead, with
     data-read-aloud="after" on the element to sit under. The prototype is the
     one that needs it: its hero closes on a row of actions, and the default
     place would put a control between a sentence and the button it argues
     for. The attribute is markup rather than a fourth guess in here, because
     what follows the dek is a fact about the page and the page is where it
     can be seen.

     Such a row is usually also a row of BUTTONS, and a button label is not
     prose: read out, the prototype's hero said "See the five scenarios. See
     the design decisions" between its dek and its first heading. Everywhere
     else the site puts its actions in a div.cta-row, which is not a block
     this file reads, so the prototype was the only page whose voice read its
     own navigation. It says "skip after" -- both words -- and that is the
     whole fix.

     ON THAT ROW, NOT UNDER IT, since 2026-10-28. Placed after the row, the
     button took a line of its own under "Try the prototype" with half the
     column empty beside it. The row is a wrapping flex line, so the button
     goes in as its last item and drops to a line of its own only where the
     two do not fit side by side. The row is already "skip", so the wrapper
     is not needed there; a button is phrasing content, so it is valid
     inside the <p> the row is. */
  const h1 = main.querySelector('h1');
  if (!h1) return;
  const offer = () => {
    const row = main.querySelector('[data-read-aloud~="after"]');
    if (row) { row.appendChild(listen); return; }
    let anchor = h1;
    if (anchor.nextElementSibling && anchor.nextElementSibling.tagName === 'P') {
      anchor = anchor.nextElementSibling;
    }
    anchor.insertAdjacentElement('afterend', bar);
  };
  if (synth) offer();

  const player = document.createElement('div');
  player.className = 'ra-player';
  player.setAttribute('role', 'group');
  player.setAttribute('aria-label', 'Read aloud controls');
  player.innerHTML =
    /* Since 2026-12-17 (owner): the three transport buttons together, then
       where we are, then the speed, then the cross that ends it. No button
       carries a word at any width; each has its name in aria-label and in
       title, and the two jumps name the section they go to. Whose voice it
       is left the bar the same day and is said on the Listen pill instead,
       once, before anything plays. */
    '<button type="button" class="ra-btn ra-prev">' + PREV + '</button>' +
    '<button type="button" class="ra-btn ra-toggle">' + PAUSE + '</button>' +
    '<button type="button" class="ra-btn ra-next">' + NEXT + '</button>' +
    '<span class="ra-count"></span>' +
    '<button type="button" class="ra-btn ra-rate" aria-label="Reading speed" title="Reading speed">1&times;</button>' +
    '<button type="button" class="ra-btn ra-stop" aria-label="Stop reading" title="Stop reading">' + CLOSE + '</button>';
  document.body.appendChild(player);

  const toggle = player.querySelector('.ra-toggle');
  const rateBtn = player.querySelector('.ra-rate');
  const prevBtn = player.querySelector('.ra-prev');
  const nextBtn = player.querySelector('.ra-next');
  const stopBtn = player.querySelector('.ra-stop');
  const count = player.querySelector('.ra-count');

  /* getVoices() is empty on the first call in most browsers and fills in
     asynchronously; on a machine that has just downloaded a voice it fills
     again. Re-pick only while nothing is being read, or the voice would
     change under a reader mid-sentence. */
  if (synth && typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', () => { if (!playing) pickVoice(); });
  }

  /* Idle, the player is invisible but still laid out, which is what lets
     states.mjs force .is-reading and measure it. inert and aria-hidden keep
     it out of the tab order and off a screen reader until it is real. */
  const setIdle = (idle) => {
    root.classList.toggle('is-reading', !idle);
    player.inert = idle;
    player.setAttribute('aria-hidden', String(idle));
  };
  setIdle(true);

  /* SECTIONS. A section starts at an h2, or at the label set over it, and
     the page's opening is one too. `starts` holds the piece each begins on. */
  let starts = [0];
  const sections = () => {
    const out = [0];
    for (let i = 1; i < segs.length; i++) {
      if (segs[i].el.tagName !== 'H2' || segs[i - 1].el === segs[i].el) continue;
      let s = i;
      while (s > 0 && isLabel(segs[s - 1].el)) s--;
      if (s > out[out.length - 1]) out.push(s);
    }
    return out;
  };
  const sectionAt = (n) => {
    let k = 0;
    while (k + 1 < starts.length && starts[k + 1] <= n) k++;
    return k;
  };
  /* The heading a section is known by: its h2, past any label over it. */
  const nameOf = (k) => {
    let i = starts[k];
    while (i < segs.length && isLabel(segs[i].el)) i++;
    const el = segs[i] && segs[i].el;
    return el && isHead(el) ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  };
  /* Previous is a music player's: back to the top of this section, or, from
     its first two pieces, to the section before. */
  const NEAR = 2;
  const prevTarget = () => {
    const k = sectionAt(at);
    return at - starts[k] < NEAR && k > 0 ? k - 1 : k;
  };
  const setJump = (btn, word, k) => {
    const off = k < 0;
    const name = off ? '' : nameOf(k);
    const label = off ? 'No ' + word.toLowerCase() + ' section'
                      : word + ' section' + (name ? ': ' + name : '');
    if (btn.getAttribute('aria-label') === label) return;
    btn.setAttribute('aria-label', label);
    btn.title = label;
    /* aria-disabled and not disabled: a disabled button drops the focus it
       holds, and a reader who pressed Next into the last section would be
       sent to the top of the document for it. */
    btn.setAttribute('aria-disabled', String(off));
  };

  const report = () => {
    count.textContent = segs.length ? (at + 1) + ' of ' + segs.length : '';
    if (!segs.length) return;
    const k = sectionAt(at);
    setJump(prevBtn, 'Previous', prevTarget());
    setJump(nextBtn, 'Next', k + 1 < starts.length ? k + 1 : -1);
  };

  /* The icon is replaced only when it changes: rewriting the whole button on
     every press decodes the picture again, and it blinks. */
  let icon = null;
  const setListen = (on) => {
    const want = own ? ME : SPEAKER;
    if (icon !== want) { listen.innerHTML = want + '<span></span>'; icon = want; }
    listen.lastElementChild.textContent =
      on ? 'Stop reading' : own ? 'Listen in my voice (AI)' : 'Listen to this page';
    listen.classList.toggle('ra-listen--own', own);
    listen.setAttribute('aria-pressed', String(on));
    /* It is a clone, so the pill says so, before the press. Until 2026-12-17
       the bar said it instead, as "My voice (AI)" beside the count. */
  };
  const setPaused = (paused) => {
    toggle.innerHTML = paused ? PLAY : PAUSE;
    toggle.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    toggle.title = paused ? 'Resume' : 'Pause';
  };

  /* The recording's clock drives the marks: the piece is the last one that
     has started, the word the last one in it that has. Read once a frame
     while the page is on screen, and from timeupdate as well, because frames
     stop in a background tab and the audio does not. */
  /* The timings name a word's start a little after the ear does: measured
     against the silences in the first recording, 80ms is the usual lag. */
  const LEAD = 0.08;
  let wordAt = -1;
  const tick = () => {
    if (!playing || !useRecording) return;
    const t = audio.currentTime + LEAD;
    let n = at;
    while (n + 1 < segs.length && t >= segs[n + 1].rec.from) n++;
    while (n > 0 && t < segs[n].rec.from) n--;
    const rec = segs[n].rec;
    /* Past the end of this piece and not yet at the next: what plays here is
       in the recording and not on the page. */
    if (t >= rec.to) {
      if (n + 1 >= segs.length) { stop(); return; }
      audio.currentTime = segs[n + 1].rec.from;
      return;
    }
    if (n !== at || wordAt < 0) {
      at = n;
      wordAt = -1;
      report();
      markSegment(segs[n]);
      follow(segs[n]);
    }
    let w = 0;
    while (w + 1 < rec.w.length && t >= rec.w[w + 1]) w++;
    if (w !== wordAt && rec.words[w]) {
      wordAt = w;
      markWord(segs[n], { charIndex: rec.words[w][0], charLength: rec.words[w][1] });
    }
  };
  const loop = () => {
    cancelAnimationFrame(frame);
    if (!playing || !useRecording || paused) return;
    tick();
    frame = requestAnimationFrame(loop);
  };

  /* The file would not play: finish the reading in the browser's voice, from
     the piece it had reached. */
  const giveUp = () => {
    if (!useRecording) return;
    disown();
    if (!synth) { stop(); listen.remove(); return; }
    if (playing) restart();
  };
  const disown = () => {
    recording = null;
    useRecording = own = false;
    setListen(playing);
  };

  /* Made in the press itself, with a load(): Safari lets an element play later
     without another press only if it was first loaded in answer to one, and a
     press can arrive before the recording has (below). */
  const ready = () => {
    if (audio) return;
    audio = new Audio();
    audio.addEventListener('timeupdate', tick);
    audio.addEventListener('ended', () => { if (playing && useRecording) stop(); });
    audio.addEventListener('error', giveUp);
    /* A headset or a lock screen pauses the file without asking this
       script, so the button follows the audio rather than the press. */
    audio.addEventListener('pause', () => {
      if (!playing || !useRecording || audio.ended) return;
      paused = true;
      setPaused(true);
    });
    audio.addEventListener('play', () => {
      if (!playing || !useRecording) return;
      paused = false;
      setPaused(false);
      loop();
    });
    audio.load();
  };

  const playFrom = (n) => {
    at = n;
    wordAt = -1;
    report();
    ready();
    if (audio.src !== recording.audio) audio.src = recording.audio;
    audio.playbackRate = RATES[rateIx];
    audio.currentTime = segs[n].rec.from;
    const started = audio.play();
    if (started) started.catch((e) => { if (e.name !== 'AbortError') giveUp(); });
  };

  const speakAt = (n, tries = 0) => {
    if (n >= segs.length) { stop(); return; }
    if (useRecording) { playFrom(n); return; }
    if (!synth) { stop(); return; }
    at = n;
    report();
    const mine = run;
    const seg = segs[n];
    const u = new SpeechSynthesisUtterance(seg.text);
    u.rate = RATES[rateIx] * BASE_RATE;
    u.lang = (voice && voice.lang) || 'en-US';
    if (voice) u.voice = voice;
    u.onstart = () => { if (mine === run) { markSegment(seg); follow(seg); } };
    u.onboundary = (e) => { if (mine === run && e.name !== 'sentence') markWord(seg, e); };
    u.onend = () => {
      if (mine !== run || !playing) return;
      /* The verdict on word boundaries is taken once, when the first thing
         spoken has finished without one. Taking it at the start instead
         showed a flash of the strong fill in Chrome, which fires its first
         boundary a few milliseconds in. */
      if (HAS_HL && at === 0 && !sawWords) root.classList.add('ra-no-words');
      advance(at + 1, seg.gap, mine);
    };
    u.onerror = (e) => {
      if (mine !== run || !playing) return;
      /* Every cancel() in this file raises the token first, so an utterance
         that is still the current one and reports being interrupted was not
         stopped by this script: the synthesiser dropped it, which Chrome
         does to a piece queued while it is still clearing the one before.
         Returning here, as this did until 2026-11-17, left the reading
         standing on that piece for good. Say it again, a bounded number of
         times, and move on if the synthesiser will not have it. */
      if (e.error === 'interrupted' || e.error === 'canceled') {
        if (tries < RETRIES) again(n, tries + 1, mine);
        else advance(at + 1, seg.gap, mine);
        return;
      }
      advance(at + 1, seg.gap, mine);
    };
    synth.speak(u);
  };

  /* Speak piece `n` once the synthesiser has had a moment to finish
     cancelling. cancel() is asynchronous in every engine: speak() called in
     the same task can be swallowed with the piece it replaces, most reliably
     with Chrome's network voices, and then nothing is speaking and nothing
     will ever fire to say so. The wait is a silence like any other, so it
     runs on the gap timer and obeys pause and stop the same way. */
  const SETTLE = 80, RETRIES = 2;
  const again = (n, tries, token) => {
    clearGap();
    gapTimer = setTimeout(() => {
      gapTimer = null;
      if (token !== run || !playing) return;
      if (paused) { resumeAt = n; return; }
      speakAt(n, tries);
    }, SETTLE);
  };

  /* Re-speak the piece being read, for a change of speed. The
     synthesiser's own pause outlives cancel() in Chrome and Safari, so a
     reader who paused and then changed the speed had every later piece
     queued behind a pause nothing would lift; resume() clears it, and is
     nothing at all when the synthesiser was not paused. */
  const restart = () => {
    const n = at;
    const token = ++run;
    clearGap();
    hush();
    if (synth) synth.resume();
    paused = false;
    resumeAt = null;
    setPaused(false);
    again(n, 0, token);
  };

  const start = () => {
    run++;
    hush();
    segs = build();
    if (!segs.length) return;
    if (recording && !align(segs)) disown();
    starts = sections();
    /* A page with no h2 has nowhere to jump to, and its bar has no jumps. */
    player.classList.toggle('ra-flat', starts.length < 2);
    /* Room for the widest the count will get, so the bar does not grow as it
       passes 9 and 99. */
    count.style.minWidth = '';
    count.textContent = segs.length + ' of ' + segs.length;
    count.style.minWidth = Math.ceil(count.getBoundingClientRect().width) + 'px';
    sawWords = false;
    root.classList.remove('ra-no-words');
    clearGap();
    paused = false;
    resumeAt = null;
    playing = true;
    setIdle(false);
    setPaused(false);
    setListen(true);
    /* The player is the last thing in the document, so a keyboard reader who
       has just pressed Listen would have to tab the whole article to reach
       Pause. Focus follows the controls the press produced. */
    toggle.focus({ preventScroll: true });
    speakAt(0);
  };

  /* `byHand` is a reader pressing stop, and only then does focus go back to
     the trigger; a reading that simply reached the bottom of the page should
     not yank the focus ring back to the top of it. */
  const stop = (byHand) => {
    run++;
    playing = false;
    clearGap();
    paused = false;
    resumeAt = null;
    hush();
    if (audio) audio.pause();
    cancelAnimationFrame(frame);
    unmark();
    /* Focus has to leave the player BEFORE it goes inert, or the browser
       drops it on the body and a keyboard reader is returned to the top of
       the document with no way back to where they were. */
    const held = player.contains(document.activeElement);
    setIdle(true);
    root.classList.remove('ra-no-words');
    setListen(false);
    if (byHand || held) listen.focus({ preventScroll: true });
  };

  setListen(false);
  listen.addEventListener('click', () => {
    if (playing) { stop(true); return; }
    if (recordingAt) ready();
    /* Pressed before the timings arrived: wait for them rather than start in
       the wrong voice, but not for long. */
    if (arriving) { wanted = true; setTimeout(landed, 3000); return; }
    start();
  });
  stopBtn.addEventListener('click', () => stop(true));

  /* Go to piece `n` and carry on from it, or wait on it if the reading is
     paused. A press is a reader asking to be taken there, so it overrules
     the four seconds a hand on the scrollbar buys. */
  const jump = (n) => {
    if (!playing || n < 0 || n >= segs.length) return;
    handScrolledAt = 0;
    if (useRecording) {
      at = n;
      wordAt = -1;
      report();
      audio.currentTime = segs[n].rec.from;
      markSegment(segs[n]);
      follow(segs[n]);
      return;
    }
    const token = ++run;
    clearGap();
    hush();
    if (paused) {
      at = n;
      resumeAt = n;
      report();
      markSegment(segs[n]);
      follow(segs[n]);
      return;
    }
    again(n, 0, token);
  };
  prevBtn.addEventListener('click', () => jump(starts[prevTarget()]));
  nextBtn.addEventListener('click', () => {
    const k = sectionAt(at) + 1;
    if (k < starts.length) jump(starts[k]);
  });

  toggle.addEventListener('click', () => {
    if (useRecording) {
      if (audio.paused) audio.play().catch(giveUp); else audio.pause();
      return;
    }
    if (paused) {
      paused = false;
      setPaused(false);
      /* Paused inside a silence: there is nothing for the synthesiser to
         resume, so the next piece is started here instead. */
      synth.resume();
      if (resumeAt !== null) { const n = resumeAt; resumeAt = null; speakAt(n); }
    } else {
      paused = true;
      setPaused(true);
      synth.pause();
    }
  });

  /* Rate cannot be changed on an utterance already speaking, so the current
     sentence is re-spoken at the new speed from its beginning. */
  rateBtn.addEventListener('click', () => {
    rateIx = (rateIx + 1) % RATES.length;
    rateBtn.textContent = RATES[rateIx] + '\u00d7';
    if (useRecording) { if (audio) audio.playbackRate = RATES[rateIx]; return; }
    if (!playing) return;
    restart();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && playing) stop(true);
  });

  /* A reader who takes the scrollbar wants to be where they put themselves. */
  window.addEventListener('wheel', () => { handScrolledAt = Date.now(); }, { passive: true });
  window.addEventListener('touchmove', () => { handScrolledAt = Date.now(); }, { passive: true });

  /* Speech outlives the document in Chrome and Safari: leave the page
     mid-sentence and the voice carries on over the next one. */
  window.addEventListener('pagehide', () => {
    run++; playing = false; clearGap(); hush();
    if (audio) audio.pause();
  });

  /* The timings are fetched at load rather than at the press: a browser lets
     a page start sound only in direct answer to a press, and waiting on the
     network first can lose that. The audio itself waits for the press.

     Whether the recording still says what the page says is settled here too,
     so a page edited since it was recorded stops promising Adam's voice before
     anyone presses. `landed` runs once, whichever way it goes. */
  let arriving = !!recordingAt, wanted = false;
  const landed = () => {
    if (!arriving) return;
    arriving = false;
    if (recording && align(build())) {
      useRecording = true;
      if (!synth) offer();
    } else {
      disown();
    }
    if (wanted && (synth || useRecording)) start();
  };
  if (recordingAt) {
    const url = new URL(recordingAt, location.href);
    fetch(url).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (j && arriving) recording = { ...j, audio: new URL(j.audio, url).href };
    }).catch(() => {}).then(landed);
  }
})();
