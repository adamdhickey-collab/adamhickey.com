/* The Faunaform print's two scenes, drawn flat and seen from straight above:
   the four cups the inks are mixed in, and the squeegee that prints them.
   Solid colors and no shadows. The wood has a flat grain, and the ink is the
   one thing that isn't a plain shape: it folds and pools unevenly, and a window's reflection bends in it.

   bcCups(canvas)      -> draw(t), t from 0 to 1
   bcSqueegee(canvas)  -> draw({ at, n, color, left, side })

   Either is null where the browser can't draw it well, and the print then goes
   down without them. Every frame is worked out from what it is given alone, so
   both can be scrubbed either way by the scroll. The ink in the cups is carried
   by a flow that can be run backwards: to color a point, the shader undoes the
   stirring and asks whether that bit of ink was in the drop. Each turn keeps
   areas as they were, so a drop draws out into thinner and thinner folds, the
   way stirred ink does. */
(function () {
  /* The studio's own recipes for the hare, in the order they print. A step is
     a jar, how wide its drop is, and the color the cup has turned once it is
     stirred in. */
  var JARS = { white: [250, 248, 243], yellow: [250, 201, 20], orange: [240, 106, 30], blue: [40, 56, 150], magenta: [208, 24, 122], black: [24, 24, 28] };
  var CUPS = [
    { base: 'white', add: [['magenta', 0.38, [222, 156, 190]], ['blue', 0.3, [190, 146, 184]], ['black', 0.2, [185, 138, 173]]] },
    { base: 'white', add: [['yellow', 0.46, [246, 220, 138]], ['orange', 0.36, [242, 194, 122]]] },
    { base: 'white', add: [['blue', 0.48, [88, 106, 178]], ['black', 0.28, [69, 82, 132]]] },
    { base: 'blue', add: [['black', 0.46, [18, 23, 46]]] }
  ];
  /* The ink in front of the blade: a few heaps run together, no two inks the
     same. A heap is [middle, half its width, how far it reaches]. */
  var HEAPS = [
    [[.12, .07, 3.6], [.25, .12, 8.2], [.42, .08, 2.6], [.55, .07, 5.6], [.68, .1, 2.2], [.83, .1, 6], [.93, .035, 2.2]],
    [[.08, .05, 2.2], [.17, .07, 5.4], [.33, .1, 2.4], [.47, .06, 4.4], [.66, .15, 8.4], [.82, .06, 2.8], [.91, .05, 4]],
    [[.09, .06, 5.4], [.22, .08, 2.3], [.37, .12, 6.2], [.53, .07, 2.4], [.72, .1, 8], [.84, .07, 4.6], [.93, .04, 1.8]],
    [[.08, .05, 2.6], [.21, .13, 7.8], [.39, .07, 3], [.51, .05, 5], [.63, .08, 2.2], [.79, .12, 6.8], [.92, .05, 2.6]]
  ];
  var BEATS = 3;

  var VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  /* Both scenes measure in hundredths of the sheet, from its top left. */
  var HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform int uAA;
out vec4 outColor;
const vec3 WOOD = vec3(222, 190, 144) / 255., GRAIN = vec3(186, 145, 96) / 255., RUBBER = vec3(92, 98, 98) / 255., GLASS = vec3(222, 226, 224) / 255.;
float px;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
/* 1 inside a shape and 0 outside it, from the distance to its edge */
float fill(float d) { return clamp(.5 - d / px, 0., 1.); }
float bar(vec2 p, vec2 half_, float r) { vec2 q = abs(p) - half_ + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
/* the grain of a popsicle stick, flat: thin lines the length of the wood, each
   its own width, wandering a little and fading in and out. p is measured from
   the middle of the piece, x along it, so the grain moves and turns with the
   wood and is the same size on a stick and on the squeegee's handle. */
vec3 wood(vec2 p, float seed) {
  float y = p.y + .55 * noise(vec2(p.x * .07, seed)) + .12 * noise(vec2(p.x * .31, seed + 9.)), row = floor(y / .62);
  float one = hash(vec2(row, seed)), two = hash(vec2(seed, row + 5.)), d = abs(y - (row + .35 + .3 * one) * .62);
  float here = smoothstep(.22, .55, noise(vec2(p.x * .12 + one * 40., row * 3. + seed)));
  return mix(WOOD, GRAIN, fill(d - .035 - .065 * two) * here * (.55 + .45 * one));
}
vec4 scene(vec2 p);
void main() {
  vec4 col = vec4(0.); px = 100. / uRes.x;
  for (int j = 0; j < uAA; j++) {
    vec2 s = vec2(fract(float(j) * .5 + .25 * float(j / 2) + .125), (float(j) + .5) / float(uAA)) - .5, p = (gl_FragCoord.xy + s) / uRes;
    vec4 c = scene(vec2(p.x, 1. - p.y) * 100.); col += vec4(c.rgb * c.a, c.a);
  }
  outColor = col / float(uAA);
}
`;
  var MIX = HEAD + `
uniform vec3 uWet[4], uAdd[4];
uniform vec4 uA[4]; // how far stirred, the stick's angle, the stick's presence, the drop's size
uniform vec3 uB[4]; // time since the drop landed, the angle it landed at, how full the cup is
const float CUP = 19.5, INK = 17.8;
vec2 seat(int i) { return vec2(i % 2 == 0 ? 28.5 : 71.5, i < 2 ? 28.5 : 71.5); }
vec2 landed(int i) { return .44 * vec2(cos(uB[i].y), sin(uB[i].y)); }
vec2 unturn(vec2 p, vec2 c, float a) {
  vec2 q = p - c; float f = a * (1. - smoothstep(.05, .98 - length(c), length(q))), s = sin(f), k = cos(f);
  return c + vec2(k * q.x + s * q.y, -s * q.x + k * q.y);
}
/* how much of the drop is at a point of the cup, whose rim is at 1 */
float dye(int i, vec2 p) {
  float s = uA[i].x, rad = uA[i].w; if (rad < .005) return 0.;
  p = unturn(p, vec2(-.10, .13), 4.6 * clamp((s - .62) / .38, 0., 1.));
  p = unturn(p, vec2(.21, -.08), 5.2 * clamp((s - .30) / .40, 0., 1.));
  p = unturn(p, vec2(-.06, -.09), 5.0 * clamp(s / .42, 0., 1.));
  vec2 q = p - landed(i); float a = atan(q.y, q.x), n = float(i) * 1.9 + uB[i].y;
  float r = rad * (1. + .12 * sin(a * 2. + n) + .07 * sin(a * 3. - n * 1.7) + .04 * sin(a * 5. + n)), e = .008 + .10 * s * s;
  return 1. - smoothstep(r - e, r + e, length(q));
}
/* the ink's surface, which is only ever seen in what it does to the window */
float swell(int i, vec2 p) {
  float s = uA[i].x, go = 4. * s * (1. - s), d = length(p - landed(i)), t = uB[i].x;
  float h = .030 * dye(i, p) * pow(1. - s, 4.) - .12 * go * exp(-3.2 * dot(p, p));
  h += .08 * sin(d * 17. - t * 15.) * exp(-d * 2.2) * t * exp(-3.4 * t);
  vec2 w = p - .34 * vec2(cos(uA[i].y), sin(uA[i].y));
  return h + .05 * uA[i].z * exp(-dot(w, w) * 30.) + .010 * go * noise(p * 3. + s * 4.);
}
/* a window up and to the left, bent to the cup: its two panes, uneven */
float window(vec2 p) {
  float r = length(p), a = atan(-p.y, -p.x) - .80; vec2 q = vec2(a * .72, r - .69 - .05 * a);
  return smoothstep(.014, -.014, bar(q, vec2(.30, .085 - .10 * q.x), .05)) * smoothstep(.010, .024, abs(q.x - .10 + q.y * .3));
}
vec4 scene(vec2 at) {
  vec3 col = vec3(1.);
  int i = (at.x > 50. ? 1 : 0) + (at.y > 50. ? 2 : 0);
  vec2 q = at - seat(i), p = q / INK; float r = length(q), a = atan(q.y, q.x), full = uB[i].z;
  col = mix(col, GLASS, fill(r - CUP)); col = mix(col, vec3(1.), fill(r - CUP + .8));
  /* the first jar spreads to the rim unevenly */
  float edge = INK * full * (1. + (1. - full) * (.16 * sin(a * 2. + float(i) * 2.3) + .10 * sin(a * 3. - float(i)) - .08));
  if (r < edge + 1.) {
    float s = uA[i].x, e = .012, h = swell(i, p);
    vec2 n = vec2(swell(i, p + vec2(e, 0.)) - h, swell(i, p + vec2(0., e)) - h) / e;
    /* stirring drags the window out of shape, and the hollow it makes catches a crescent of it */
    float tilt = dot(n, vec2(.64, .77)), light = max(window(p + n * 1.5), .7 * smoothstep(.115, .13, tilt) * smoothstep(.20, .165, tilt));
    vec3 ink = mix(uWet[i], uAdd[i], dye(i, p) * (1. - s * s));
    ink = mix(ink, vec3(1.), REFLECT * light);
    col = mix(col, ink, fill(r - edge));
  }
  /* the sticks: in for the stirring, out by the corner once a cup is done */
  for (int j = 0; j < 4; j++) if (uA[j].z > 0.) {
    float k = uA[j].z; vec2 w = at - seat(j) - 6. * vec2(cos(uA[j].y), sin(uA[j].y) * .82) - (1. - k) * vec2(5., -5.);
    float lean = -.785 + .10 * cos(uA[j].y), c = cos(lean), s = sin(lean); w = vec2(c * w.x + s * w.y, -s * w.x + c * w.y);
    w.x -= 11.3;
    /* the stick goes in at a slant, so the ink cuts it off at one: under that line it shows through a little and is gone.
       The line stays put on the ink, so a stick on its way out draws its own rounded end up through it. */
    float under = (-11.3 - (1. - k) * 7.07 + .55 * w.y - w.x) / 1.14, on = fill(under);
    on = max(on, .30 * (1. - smoothstep(0., 2.6, under)));
    col = mix(col, wood(w, float(j) * 7. + 3.), fill(bar(w, vec2(14.5, 1.7), 1.7)) * on * min(1., k * 2.));
  }
  return vec4(col, 1.);
}`.replace('REFLECT', '.42');
  var PULL = HEAD + `
uniform float uAt, uSide, uSeed;
uniform vec3 uInk, uHeaps[7];
const float X0 = 6.5, X1 = 93.5;
/* how far the ink reaches in front of the blade, across the sheet */
float reach(float x) {
  float s = 0., u = (x - X0) / (X1 - X0) + .010 * (noise(vec2(x * .22, uSeed + uAt * .03)) - .5);
  for (int j = 0; j < 7; j++) { float a = (u - uHeaps[j].x) / (uHeaps[j].y * 1.22); if (abs(a) < 1. && uHeaps[j].z > 0.) s += pow(uHeaps[j].z, 3.) * pow(1. - a * a, 2.4); }
  return pow(s, 1. / 3.);
}
float pool(vec2 p) {
  float w = reach(p.x), u = p.y; if (w < .15 || u > w || u < -.6) return 0.;
  float v = clamp(u / w, 0., 1.), h = min(w * .46, 2.4) * pow(1. - v * v * v, .62);
  /* it rolls as it is pushed */
  return h + min(w, 3.) * .10 * sin(u * 1.1 + 4. * noise(vec2(p.x * .13, uAt * .10 + uSeed)) - uAt * .5) * (1. - v) * smoothstep(0., .8, u);
}
vec4 over(vec4 a, vec3 c, float k) { float o = k + a.a * (1. - k); return vec4(o > 0. ? (c * k + a.rgb * a.a * (1. - k)) / o : c, o); }
vec4 scene(vec2 at) {
  float way = uSide > 0. ? 1. : -1.; vec2 p = vec2(at.x, (at.y - uAt) * way); vec4 col = vec4(0.);
  if (abs(p.y) > 12.) return col;
  float w = reach(p.x);
  if (w > .15 && p.y > -.5 && p.y < w + 1.) {
    float slope = (reach(p.x + .1) - reach(p.x - .1)) / .2, d = (p.y - w) / sqrt(1. + slope * slope);
    vec2 e = vec2(.12, 0.), n = -vec2(pool(p + e) - pool(p - e), pool(p + e.yx) - pool(p - e.yx)) / .24;
    /* the window, caught along the shoulder of the bigger heaps */
    float some = smoothstep(.50, .78, noise(vec2(p.x * .16 + uSeed * 3., uAt * .035))), thick = .30 * some * smoothstep(1.8, 3.4, w);
    float shine = smoothstep(0., .05, thick - abs(n.y - .50 - .25 * n.x)) * fill(d + .6);
    col = over(col, mix(uInk, vec3(1.), .42 * shine), fill(d));
  }
  /* the blade shows on the side it is printing toward, and the handle covers it */
  float s = abs(uSide); col = over(col, RUBBER, fill(bar(p - vec2(50., s * .6), vec2(43.5, s * .6), 0.)) * step(.01, s));
  /* the grain is read in the sheet's own direction, so it doesn't jump as the blade turns over */
  return over(col, wood(vec2(at.x - 50., at.y - uAt + uSide * 2.2), 31.), fill(bar(p - vec2(50., -s * 2.2), vec2(44.5, 2.2), .9)));
}`;
  function clamp(n) { return Math.max(0, Math.min(1, n)); }
  function ease(n) { n = clamp(n); return n * n * (3 - 2 * n); }
  function mix(a, b, p) { return a.map(function (v, j) { return (v + (b[j] - v) * p) / 255; }); }

  /* one triangle over the canvas, and a program to color it */
  function painter(cv, frag, names) {
    var gl = cv.getContext('webgl2', { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }), k = { gl: gl, at: {} };
    if (!gl) return null;
    function make() {
      var pr = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(pr, sh); });
      gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      ['uRes', 'uAA'].concat(names).forEach(function (n) { k.at[n] = gl.getUniformLocation(pr, n); });
      return true;
    }
    if (!make()) return null;
    /* false when there is nothing to draw on; otherwise the canvas is its right size */
    k.ready = function () {
      var px = Math.min(1500, Math.round(cv.clientWidth * Math.min(3, window.devicePixelRatio || 1)));
      if (!px || gl.isContextLost()) return false;
      if (cv.width !== px) cv.width = cv.height = px;
      gl.viewport(0, 0, px, px); gl.uniform2f(k.at.uRes, px, px); gl.uniform1i(k.at.uAA, px > 1100 ? 2 : 4);
      return true;
    };
    k.paint = function () { gl.drawArrays(gl.TRIANGLES, 0, 3); };
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    cv.addEventListener('webglcontextrestored', function () { if (make() && k.again) k.again(); });
    return k;
  }

  window.bcCups = function (cv) {
    var k = painter(cv, MIX, ['uWet', 'uAdd', 'uA', 'uB']);
    if (!k) return null;
    var gl = k.gl, at = k.at;
    return function draw(t) {
      k.again = function () { draw(t); };
      if (!k.ready()) return;
      var wet = [], add = [], a = [], b = [], beat = clamp((t - 0.1) / 0.84) * BEATS;
      CUPS.forEach(function (cup, i) {
        var n = cup.add.length, j = Math.min(n - 1, Math.floor(beat)), into = Math.min(1, beat - j), jar = cup.add[j];
        var stir = ease((into - 0.2) / 0.76), held = Math.min(ease((beat - 0.1) / 0.16), 1 - ease((beat - n + 0.1) / 0.14));
        wet.push.apply(wet, mix(j ? cup.add[j - 1][2] : JARS[cup.base], jar[2], ease((stir - 0.08) / 0.85)));
        add.push.apply(add, mix(JARS[jar[0]], jar[2], 0));
        a.push(stir, i * 1.3 + 12.566 * stir, held, jar[1] * ease(into / 0.16));
        b.push(into * 5, i * 1.3 + 2.4 + j * 2.1, ease(t / 0.1));
      });
      gl.uniform3fv(at.uWet, wet); gl.uniform3fv(at.uAdd, add); gl.uniform4fv(at.uA, a); gl.uniform3fv(at.uB, b);
      k.paint();
    };
  };

  window.bcSqueegee = function (cv) {
    var k = painter(cv, PULL, ['uAt', 'uSide', 'uSeed', 'uInk', 'uHeaps']);
    if (!k) return null;
    var gl = k.gl, at = k.at;
    return function draw(q) {
      k.again = function () { draw(q); };
      if (!k.ready()) return;
      gl.uniform1f(at.uAt, q.at); gl.uniform1f(at.uSide, q.side); gl.uniform1f(at.uSeed, q.n * 5.3);
      gl.uniform3fv(at.uInk, q.color.map(function (c) { return c / 255; }));
      /* heaps swell and sink as they are pushed, and the last of the ink breaks into patches */
      gl.uniform3fv(at.uHeaps, [].concat.apply([], HEAPS[q.n].map(function (h, i) {
        return [h[0] + 0.006 * Math.sin(q.at * 0.05 + i * 2.1), h[1], h[2] * (1 + 0.14 * Math.sin(q.at * 0.07 + i * 1.7 + q.n)) * q.left - (1 - q.left) * 0.75];
      })));
      k.paint();
    };
  };
})();
