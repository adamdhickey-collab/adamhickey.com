/* The Faunaform print's two scenes, drawn flat and seen from straight above:
   the four cups the inks are mixed in, and the squeegee that prints them.
   Solid colors, circles, and bars, on one grid, all in hundredths of the sheet.

   bcCups(canvas)      -> draw(t), t from 0 to 1
   bcSqueegee(canvas)  -> draw({ at, n, color, left, side })

   Every frame is worked out from what it is given alone, so both can be
   scrubbed either way by the scroll. */
(function () {
  /* The studio's own recipes for the hare, in the order they print. A step is
     a jar, how wide its drop is, and the color the cup has turned once it is
     stirred in. */
  var JARS = { white: [250, 248, 243], yellow: [250, 201, 20], orange: [240, 106, 30], blue: [40, 56, 150], magenta: [208, 24, 122], black: [24, 24, 28] };
  var CUPS = [
    { base: 'white', add: [['magenta', 0.42, [222, 156, 190]], ['blue', 0.42, [190, 146, 184]], ['black', 0.28, [185, 138, 173]]] },
    { base: 'white', add: [['yellow', 0.42, [246, 220, 138]], ['orange', 0.42, [242, 194, 122]]] },
    { base: 'white', add: [['blue', 0.42, [88, 106, 178]], ['black', 0.42, [69, 82, 132]]] },
    { base: 'blue', add: [['black', 0.42, [18, 23, 46]]] }
  ];
  var WOOD = 'rgb(222,190,144)', RUBBER = 'rgb(92,98,98)', GLASS = 'rgb(222,226,224)';
  var SEAT = [28.5, 71.5], CUP = 19.5, INK = 17.8, ARMS = 6, BEATS = 3;
  function clamp(n) { return Math.max(0, Math.min(1, n)); }
  function ease(n) { n = clamp(n); return n * n * (3 - 2 * n); }
  function mix(a, b, p) { return a.map(function (v, j) { return v + (b[j] - v) * p; }); }
  function rgb(c) { return 'rgb(' + c.map(Math.round).join() + ')'; }
  function disc(x, r, color) { x.fillStyle = color; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }

  /* the canvas at its right size, cleared, in hundredths; null if it isn't shown */
  function sheet(cv) {
    var px = Math.round(cv.clientWidth * Math.min(3, window.devicePixelRatio || 1)), x = cv.getContext('2d');
    if (!px) return null;
    if (cv.width !== px) cv.width = cv.height = px;
    x.setTransform(px / 100, 0, 0, px / 100, 0, 0);
    x.clearRect(0, 0, 100, 100);
    return x;
  }

  /* A drop is a circle. Stirred, its edge opens into even arms that wind around
     the cup and reach the rim, while the two colors become one. */
  function swirl(x, r, s) {
    var soft = Math.sqrt(s), near = r * (1 - soft), far = r + (1 - r) * soft, N = 48;
    function edge(a, k, side) {
      var w = 1 - k / N, q = near + (far - near) * (0.5 - Math.sin(Math.asin(2 * w - 1) / 3));
      var at = 7.5 * s - 4 * s * q + (a + side * 0.5 * w) * 6.2832 / ARMS;
      x.lineTo(Math.cos(at) * q * INK, Math.sin(at) * q * INK);
    }
    x.beginPath();
    for (var a = 0; a < ARMS; a++) {
      for (var k = 0; k <= N; k++) edge(a, k, -1);
      for (k = N; k >= 0; k--) edge(a, k, 1);
    }
    x.closePath(); x.fill();
  }

  window.bcCups = function (cv) {
    return function draw(t) {
      var x = sheet(cv); if (!x) return;
      var fill = ease(t / 0.1), beat = clamp((t - 0.1) / 0.84) * BEATS;
      CUPS.forEach(function (cup, i) {
        var n = cup.add.length, j = Math.min(n - 1, Math.floor(beat)), into = beat - j, jar = cup.add[j];
        var from = j ? cup.add[j - 1][2] : JARS[cup.base], stir = ease((into - 0.24) / 0.7), one = ease((stir - 0.12) / 0.8);
        x.save(); x.translate(SEAT[i % 2], SEAT[i >> 1]);
        disc(x, CUP, GLASS); disc(x, CUP - 0.8, '#fff');
        disc(x, INK * fill, rgb(mix(from, jar[2], one)));
        if (into > 0 && one < 1) { x.fillStyle = rgb(mix(JARS[jar[0]], jar[2], one)); swirl(x, jar[1] * ease(into / 0.16), stir); }
        /* the stick: in for the stirring, out by the corner once the cup is done */
        var held = Math.min(ease((beat - 0.1) / 0.16), 1 - ease((beat - n + 0.1) / 0.14));
        if (held > 0) {
          var round = -0.785 + 12.566 * stir, away = (1 - held) * 5;
          x.globalAlpha = Math.min(1, held * 2); x.translate(Math.cos(round) * 6 + away, Math.sin(round) * 6 - away); x.rotate(-0.785);
          x.fillStyle = WOOD; x.beginPath(); x.roundRect(-1.7, -1.7, 26, 3.4, 1.7); x.fill();
        }
        x.restore();
      });
    };
  };

  window.bcSqueegee = function (cv) {
    var X0 = 5.5, X1 = 94.5, WAVES = 4;
    return function draw(q) {
      var x = sheet(cv); if (!x) return;
      var way = q.side > 0 ? 1 : -1, wide = X1 - X0 - 2;
      x.translate(0, q.at);
      /* the ink in front of the blade, in one even wave, thinning as it is used */
      if (q.left > 0) {
        x.fillStyle = rgb(q.color); x.beginPath(); x.moveTo(X0 + 1, 0);
        for (var k = 0; k <= 160; k++) {
          var u = k / 160, end = Math.min(1, u * wide / 4, (1 - u) * wide / 4);
          x.lineTo(X0 + 1 + u * wide, way * (0.4 + q.left * (3.6 - 1.5 * Math.cos(u * WAVES * 6.2832)) * Math.sqrt(end * (2 - end))));
        }
        x.lineTo(X1 - 1, 0); x.fill();
      }
      /* the blade shows on the side it is printing toward, and the handle covers it */
      x.fillStyle = RUBBER; x.fillRect(X0 + 1, Math.min(0, q.side * 1.2), X1 - X0 - 2, Math.abs(q.side * 1.2));
      x.fillStyle = WOOD; x.beginPath(); x.roundRect(X0, -2.2 - q.side * 2.2, X1 - X0, 4.4, 0.9); x.fill();
    };
  };
})();
