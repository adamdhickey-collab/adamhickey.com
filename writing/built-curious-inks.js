/* The Faunaform print's two scenes, under one window: the four cups the inks
   are mixed in, and the squeegee that prints them. Each gives back a function
   that draws one frame, or null where the browser can't draw it well: the
   print then goes down without them.

   bcCups(canvas)      -> draw(t), t from 0 to 1
   bcSqueegee(canvas)  -> draw({ at, n, color, left, ahead, tilt })

   Every frame is worked out from what it is given alone, so both can be
   scrubbed either way by the scroll. The ink in the cups is carried by a flow that can be run backwards:
   to color a point, the shader undoes the stirring and asks whether that bit
   of ink was in the drop. Each turn keeps areas as they were, so a drop draws
   out into thinner and thinner folds, the way stirred ink does. */
(function () {
  /* The studio's own recipes for the hare, in the order they print. A step is
     a jar, how wide its drop spreads, and the color the cup has turned once it
     is stirred in. */
  var JARS = { white: [250, 248, 243], yellow: [250, 201, 20], orange: [240, 106, 30], blue: [40, 56, 150], magenta: [208, 24, 122], black: [24, 24, 28] };
  var CUPS = [
    { base: 'white', add: [['magenta', 0.36, [222, 156, 190]], ['blue', 0.27, [190, 146, 184]], ['black', 0.18, [185, 138, 173]]] },
    { base: 'white', add: [['yellow', 0.46, [246, 220, 138]], ['orange', 0.35, [242, 194, 122]]] },
    { base: 'white', add: [['blue', 0.5, [88, 106, 178]], ['black', 0.26, [69, 82, 132]]] },
    { base: 'blue', add: [['black', 0.46, [18, 23, 46]]] }
  ];
  /* The ink in front of the blade: a few round heaps run together, no two inks
     the same. A heap is [middle, half its width, how far it reaches]. */
  var HEAPS = [
    [[.13, .1, 34], [.27, .13, 58], [.43, .1, 40], [.56, .09, 50], [.7, .12, 36], [.85, .09, 46], [.92, .045, 26]],
    [[.08, .05, 26], [.18, .1, 44], [.35, .12, 36], [.5, .08, 48], [.66, .14, 60], [.82, .09, 38], [.91, .05, 30]],
    [[.1, .07, 42], [.22, .09, 32], [.38, .13, 46], [.54, .09, 34], [.69, .11, 62], [.83, .1, 48], [.93, .04, 24]],
    [[.09, .06, 30], [.23, .13, 60], [.4, .1, 38], [.53, .07, 48], [.65, .09, 34], [.79, .11, 52], [.91, .06, 34]]
  ];
  var VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform int uAA;
uniform vec3 uWet[4], uAdd[4];
uniform vec4 uA[4]; // how far stirred, the stick's angle, the stick's presence, the drop's spread
uniform vec4 uB[4]; // the drop's height, or -1; time since it landed; the angle it landed at; the level
out vec4 outColor;
const float H = 1.42, RB = .84, RT = 1.; // a cup: its height, and its radius at foot and rim
const vec3 L = vec3(-.46, .80, -.38);    // toward the window
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec2 seat(int i) { return vec2((i % 2 == 0) ? -1.32 : 1.32, (i < 2) ? -1.62 : 1.5); }
float wall(float y) { return mix(RB, RT, y / H); }
vec2 landed(int i) { float a = uB[i].z; return .46 * vec2(cos(a), sin(a)); }
vec2 unturn(vec2 p, vec2 c, float a) {
  vec2 q = p - c; float f = a * (1. - smoothstep(.05, .98 - length(c), length(q))), s = sin(f), k = cos(f);
  return c + vec2(k * q.x + s * q.y, -s * q.x + k * q.y);
}
float dye(int i, vec2 p) {
  float s = uA[i].x, rad = uA[i].w; if (rad < .005 || uB[i].x > 0.) return 0.;
  p = unturn(p, vec2(-.10, .13), 5.0 * clamp((s - .62) / .38, 0., 1.));
  p = unturn(p, vec2(.17, -.06), 5.4 * clamp((s - .30) / .40, 0., 1.));
  p = unturn(p, vec2(-.03, -.05), 5.2 * clamp(s / .42, 0., 1.));
  vec2 q = p - landed(i); float a = atan(q.y, q.x);
  float r = rad * (1. + .07 * sin(a * 3. + float(i)) + .04 * sin(a * 5. - 1.3));
  float e = .018 + .10 * s;
  return 1. - smoothstep(r - e, r + e, length(q));
}
vec2 tip(int i) { float a = uA[i].y; return .47 * vec2(cos(a), sin(a)); }
float swell(int i, vec2 p) {
  float s = uA[i].x, go = 4. * s * (1. - s), h = .045 * dye(i, p) * (1. - s) * (1. - s);
  h -= .13 * go * exp(-3.2 * dot(p, p));
  float d = length(p - landed(i)), t = uB[i].y;
  h += .030 * sin(d * 19. - t * 15.) * exp(-d * 2.2) * t * exp(-3.4 * t) * 2.7;
  vec2 w = p - tip(i); h += .05 * uA[i].z * exp(-dot(w, w) * 42.);
  return h;
}
/* the stick: which way it leans, and a point in its own terms */
void lean(int i, out vec3 foot, out mat3 m) {
  vec2 c = seat(i), t = tip(i); float up = (1. - uA[i].z) * 1.1;
  foot = vec3(c.x + t.x, .24, c.y + t.y);
  vec3 head = vec3(c.x + .62 + .10 * t.x, 3.05, c.y - .50 + .10 * t.y), u = normalize(head - foot);
  float r = .35 + .30 * sin(uA[i].y); vec3 w = normalize(cross(u, vec3(r, .30, 1.)));
  m = mat3(w, u, cross(w, u)); foot += u * up;
}
const float WIDE = .098, THIN = .021, LONG = 2.24;
float stick(vec3 q) {
  float a = length(vec2(q.x, q.y - clamp(q.y, WIDE, LONG - WIDE))) - WIDE; vec2 e = vec2(a, abs(q.z) - THIN);
  return length(max(e + .010, 0.)) + min(max(e.x, e.y) + .010, 0.) - .010;
}
float lineGap(vec3 o, vec3 d, vec3 f, vec3 u, out float along) {
  vec3 w = o - f; float b = dot(d, u), D = max(1. - b * b, 1e-4), p = dot(d, w), q = dot(u, w), s = max((b * q - p) / D, 0.);
  along = clamp(dot(o + d * s - f, u), 0., LONG); return length(o + d * s - f - u * along);
}
/* a tall window with a bar across it, reflected at a point of a cup */
float window(vec3 p, vec3 r) {
  if (r.y < .05) return 0.;
  vec2 q = (p + r * (3.4 / r.y)).xz - vec2(-.62, -2.52);
  float x = smoothstep(.40, .33, abs(q.x)), y = smoothstep(.34, .28, abs(q.y));
  return x * y * (1. - .75 * smoothstep(.045, .02, abs(q.x - .02)));
}
vec3 inkTop(int i, vec3 p, vec3 rd, float lev) {
  vec2 c = seat(i), q = (p.xz - c) / wall(lev); float rr = length(q), e = .012;
  float h = swell(i, q); vec3 n = normalize(vec3(-(swell(i, q + vec2(e, 0)) - h) / e, 1., -(swell(i, q + vec2(0, e)) - h) / e));
  vec3 col = mix(uWet[i], uAdd[i], dye(i, q) * (1. - uA[i].x * uA[i].x));
  float lit = .985 + .55 * (dot(n, L) - L.y);
  /* the rim's own shade, on the side of the window */
  vec2 toward = normalize(L.xz); float sh = smoothstep(.55, 1.05, dot(q, toward) * .75 + rr * .42);
  lit *= 1. - .17 * sh; lit *= 1. - .20 * smoothstep(.86, 1., rr);
  col *= clamp(lit, .55, 1.12);
  vec3 f; mat3 m; lean(i, f, m);
  if (uA[i].z > .01) {
    float al, g = lineGap(p + vec3(0, .002, 0), L, f, m[1], al), up = max(f.y + m[1].y * al - lev, 0.);
    col *= 1. - .40 * uA[i].z * (1. - smoothstep(WIDE * .35, WIDE * 1.0 + .10 * up, g)) * exp(-up * .55);
    vec2 w = (p.xz - c) - tip(i); col *= 1. - .22 * uA[i].z * exp(-dot(w, w) * 60.);
  }
  vec3 r = reflect(rd, n); float F = .035 + .965 * pow(1. - max(dot(-rd, n), 0.), 5.);
  col += F * vec3(.55) * (1. - col);
  col = mix(col, vec3(1.), .50 * window(vec3(q.x, 0., q.y), r));
  if (uA[i].z > .01) { float al, g = lineGap(p, r, f, m[1], al); col = mix(col, vec3(.80, .66, .47), .20 * uA[i].z * (1. - smoothstep(WIDE * .5, WIDE * .95, g)) * step(.02, al)); }
  return col;
}
vec3 wood(int i, vec3 q, vec3 n, float y, float lev, vec3 rd) {
  float g = noise(vec2(q.x * 46. + 2.2 * noise(vec2(q.x * 6., q.y * 1.3 + float(i) * 7.)), q.y * 1.7 + float(i) * 11.));
  float fine = noise(vec2(q.x * 150., q.y * 5.));
  vec3 col = mix(vec3(.965, .870, .715), vec3(.880, .745, .555), g * .62 + fine * .20);
  if (abs(q.z) < THIN * .55) col *= .84;
  float d = clamp(dot(n, L), 0., 1.); col *= .88 + .26 * d;
  /* the ink it has been standing in */
  float line = lev + .10 + .05 * noise(vec2(q.x * 28., float(i) * 3.)), wet = 1. - smoothstep(line, line + .018, y);
  vec3 ink = mix(uWet[i], uAdd[i], .18 * (1. - uA[i].x)) * (.70 + .38 * d);
  float sp = pow(max(dot(reflect(rd, n), L), 0.), 40.);
  return mix(col, ink + sp * .5, wet * .94);
}
float bead(vec3 p, float r, float tall) {
  float h = clamp(p.y / tall, 0., 1.); return length(p - vec3(0., tall * h, 0.)) - r * mix(1., .05, smoothstep(0., 1., h) * .55 + h * .45);
}
vec3 scene(vec3 o, vec3 d) {
  /* the paper, and what falls on it */
  float tp = -o.y / d.y; vec3 p = o + d * tp, col = vec3(1.); vec2 fall = -L.xz / L.y;
  for (int i = 0; i < 4; i++) {
    vec2 q = p.xz - seat(i); float h = clamp(dot(q, fall) / dot(fall, fall), 0., H), g = length(q - fall * h) - wall(h), lev = uB[i].w;
    float soft = .10 + .34 * h / H, k = mix(.35, 1., smoothstep(RB - .15, RB + .05, length(q))) * (1. - smoothstep(-soft, soft, g)) * mix(.34, .12, smoothstep(lev * .7, lev + .25, h));
    vec3 tone = mix(vec3(.30, .30, .33), uWet[i], .42);
    col = mix(col, col * tone, k * smoothstep(0., .12, lev));
    col = mix(col, col * vec3(.60), .13 * (1. - smoothstep(-soft, soft, g)) * (1. - smoothstep(0., .12, lev)));
    col *= 1. - .26 * exp(-max(length(q) - RB, 0.) * 13.) * smoothstep(RB - .10, RB + .01, length(q));
  }
  for (int i = 0; i < 4; i++) {
    vec2 c = seat(i); vec3 oc = o - vec3(c.x, 1.4, c.y); float b0 = dot(oc, d);
    if (dot(oc, oc) - b0 * b0 > 4.4) continue;
    float lev = uB[i].w, depth = tp, k = (RT - RB) / H; vec3 e = o - vec3(c.x, 0., c.y);
    float r0 = RB + k * e.y, A = dot(d.xz, d.xz) - k * k * d.y * d.y, B = dot(e.xz, d.xz) - k * d.y * r0, C = dot(e.xz, e.xz) - r0 * r0, D = B * B - A * C;
    bool in0 = D > 0.; float q = sqrt(max(D, 0.)), t1 = (-B - q) / A, t2 = (-B + q) / A, y1 = o.y + d.y * t1, y2 = o.y + d.y * t2;
    bool front = in0 && y1 < H && y1 > 0., back = in0 && y2 < H && y2 > 0.;
    vec3 inkCol = uWet[i]; float base = .07;
    if (in0) {
      float tl = (lev - o.y) / d.y;
      if (lev > base && tl > t1 && tl < t2) { col = inkTop(i, o + d * tl, d, lev); depth = tl; }
      else if (lev > base && front && y1 <= lev) {
        /* the body of the ink, through the side */
        vec3 s = o + d * t1; vec2 n = normalize(s.xz - c); float az = dot(n, normalize(vec2(-.62, .78)));
        vec3 body = mix(inkCol, uAdd[i], .75 * dye(i, n * .97) * (1. - uA[i].x) * smoothstep(lev - .42, lev, y1));
        body *= .80 + .17 * az + .05 * smoothstep(0., lev, y1);
        body *= mix(.80, 1., smoothstep(base, base + .16, y1));
        col = mix(mix(col, vec3(.90, .915, .92), .5), body, smoothstep(base - .012, base + .012, y1)); depth = t1;
        col = mix(col, vec3(1.), .30 * (smoothstep(.022, .0, abs(y1 - lev + .012))));
      } else if (back) {
        /* bare glass, with the film the ink has left above its level */
        vec3 s = o + d * t2; vec2 n = normalize(s.xz - c); float a = atan(n.y, n.x), film = .05 + .06 * noise(vec2(a * 3.1, float(i))) + .02 * noise(vec2(a * 11., 3.));
        col = mix(col, vec3(.80, .83, .845), .22);
        if (lev > base) col = mix(col, inkCol * .93, .72 * (1. - smoothstep(film * .75, film, y2 - lev)) * step(lev, y2) * smoothstep(0., .1, uA[i].x + step(.5, uA[i].w)));
        col = mix(col, vec3(1.), .55 * smoothstep(.10, .0, abs(a + 2.02)) * smoothstep(H, H - .2, y2) * smoothstep(lev, lev + .15, y2));
      }
    }
    if (uA[i].z > .01) {
      vec3 f; mat3 m; lean(i, f, m); float al;
      if (lineGap(o, d, f, m[1], al) < WIDE + .03) {
        vec3 a = (o - f) * m, v = d * m; float t = max(dot(f + m[1] * al - o, d) - .5, 0.), s = 1.;
        for (int j = 0; j < 40; j++) { s = stick(a + v * t); if (s < .0012) break; t += s; }
        if (s < .004 && t < depth) {
          vec3 h = a + v * t; vec2 z = vec2(.002, 0.);
          vec3 n = m * normalize(vec3(stick(h + z.xyy), stick(h + z.yxy), stick(h + z.yyx)) - stick(h));
          float y = o.y + d.y * t; col = mix(col, wood(i, h, n, y, lev, d), smoothstep(0., .45, uA[i].z));
        }
      }
    }
    if (front) {
      vec3 s = o + d * t1; vec2 n = normalize(s.xz - c); float face = max(dot(normalize(vec3(n.x, -k, n.y)), -d), 0.), F = pow(1. - face, 3.2);
      col = mix(col, vec3(.66, .70, .72), .05 + .46 * F);
      float a = atan(n.y, n.x), v = smoothstep(.04, .16, y1) * smoothstep(H - .02, H - .14, y1);
      col = mix(col, vec3(1.), v * (.62 * smoothstep(.085, .05, abs(a - 2.30)) + .30 * smoothstep(.03, .012, abs(a - 2.08)) + .16 * smoothstep(.10, .04, abs(a - .62))));
    }
    /* the rim, a rounded ring */
    float tr = (H - o.y) / d.y; vec2 z = (o + d * tr).xz - c; float g = length(z) - RT + .018, a = atan(z.y, z.x);
    float ring = smoothstep(.034, .022, abs(g));
    vec3 lip = mix(vec3(.70, .735, .75), vec3(.90, .915, .92), smoothstep(-.03, .03, g * sign(z.y)));
    lip = mix(lip, vec3(1.), .9 * smoothstep(.55, .1, abs(a + 2.25)) + .7 * smoothstep(.34, .05, abs(a - 1.0)));
    if (tr < depth + 2.) {
      /* the stick stands inside the rim, so it covers only the far side of it */
      float hide = 0.; if (uA[i].z > .01 && z.y < 0.) { vec3 f; mat3 m; lean(i, f, m); float al, gp = lineGap(o, d, f, m[1], al); hide = uA[i].z * (1. - smoothstep(WIDE - .02, WIDE, gp)); }
      col = mix(col, lip, ring * .86 * (1. - hide));
    }
    if (uB[i].x > 0.) {
      /* the drop, on its way down: a bead with a thread of ink behind it */
      vec2 g = c + landed(i); float r = (.40 * uA[i].w + .02) * smoothstep(3.3, 2.9, uB[i].x), tall = r * 3.3; vec3 at = vec3(g.x, uB[i].x + r, g.y), a = o - at;
      float t = max(-dot(a, d) - tall * 1.1, 0.), z = 1.;
      if (r > .01 && length(a + d * -dot(a, d)) < tall) {
        for (int j = 0; j < 36; j++) { z = bead(a + d * t, r, tall); if (z < .002) break; t += z * .7; }
        if (z < .006 && t < depth) {
          vec3 h = a + d * t; vec2 e = vec2(.004, 0.); vec3 n = normalize(vec3(bead(h + e.xyy, r, tall), bead(h + e.yxy, r, tall), bead(h + e.yyx, r, tall)) - bead(h, r, tall)), rr = reflect(d, n);
          col = uAdd[i] * (.74 + .34 * max(dot(n, L), 0.)) + .03 + .65 * smoothstep(.88, .94, dot(rr, L));
        }
      }
    }
  }
  return col;
}
void main() {
  vec3 at = vec3(0., .62, 0.), eye = at + 15.5 * vec3(0., sin(.96), cos(.96)), f = normalize(at - eye), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f), col = vec3(0.);
  for (int j = 0; j < uAA; j++) {
    vec2 s = uAA == 1 ? vec2(0.) : vec2(fract(float(j) * .5 + .25 * float(j / 2) + .125), (float(j) + .5) / float(uAA)) - .5;
    vec2 p = (2. * (gl_FragCoord.xy + s) - uRes) / uRes.y;
    col += scene(eye, normalize(f * 4.95 + p.x * r + (p.y + .035) * u));
  }
  outColor = vec4(clamp(col / float(uAA), 0., 1.), 1.);
}`;
  /* The squeegee over the sheet. The paper is seen flat, since the print has
     to land true, and height leans away up the picture, as it does in the
     cups. Lengths are hundredths of the sheet. */
  var PULL = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform int uAA;
uniform float uAt, uAhead, uLeft, uSeed, uTilt;
uniform vec3 uInk, uHeaps[7];
out vec4 outColor;
const vec3 L = vec3(-.46, .80, -.38); // the same window
const float LEAN = .58, X0 = 5.5, X1 = 94.5;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
/* how far the ink reaches in front of the blade, across the sheet */
float reach(float x) {
  float s = 0., u = (x - X0) / (X1 - X0);
  for (int j = 0; j < 7; j++) { float a = (u - uHeaps[j].x) / (uHeaps[j].y * 1.22); if (abs(a) < 1. && uHeaps[j].z > 0.) s += pow(uHeaps[j].z, 3.) * pow(1. - a * a, 2.4); }
  return pow(s, 1. / 3.);
}
float pool(vec2 p) {
  float w = reach(p.x), u = (p.y - uAt) * uAhead; if (w < .15 || u > w || u < -.6) return 0.;
  float v = clamp(u / w, 0., 1.), h = min(w * .46, 2.4) * pow(1. - v * v * v, .62);
  /* it rolls as it is pushed */
  return h + min(w, 3.) * .07 * sin(u * 1.1 + 4. * noise(vec2(p.x * .13, uAt * .10 + uSeed)) - uAt * uAhead * .5) * (1. - v) * smoothstep(0., .8, u);
}
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
/* wood above, rubber below; the grip is narrower than the shoulder */
float grip(vec3 p) {
  float top = smoothstep(4., 7.6, p.y), d = box(p - vec3(0., 6.1, 0.), vec3((X1 - X0) * .5, 2.0, mix(1.55, 1.10, top)), .8);
  return d * .9;
}
float rubber(vec3 p) { return box(p - vec3(0., 2.4, 0.), vec3((X1 - X0) * .5 - .8, 2.4, .5), .16); }
/* pulled, it stands up; pushed away, it is tipped back toward the printer */
vec3 stood(vec3 p) { p.z -= uTilt * p.y; return p; }
float solid(vec3 p) { p = stood(p); return min(grip(p), rubber(p)) * .88; }
float window(vec3 r) {
  if (r.y < .05) return 0.;
  vec2 q = r.xz / r.y - vec2(-.42, -.62);
  return smoothstep(.36, .29, abs(q.x)) * smoothstep(.36, .29, abs(q.y)) * (1. - .75 * smoothstep(.05, .02, abs(q.x)));
}
float shade(vec3 p, float from) {
  /* the soft shadow of the handle and the blade at a point below them */
  float k = 0.;
  for (int j = 0; j < 14; j++) {
    float y = from + (float(j) + .5) * (7.8 - from) / 14.; vec2 q = p.xz + L.xz / L.y * max(y - p.y, 0.) - vec2(50., uAt + uTilt * y);
    float half_ = y < 3.8 ? .5 : 1.4, soft = .35 + .42 * (y - p.y);
    k += pow((1. - smoothstep(-soft, soft, abs(q.y) - half_)) * (1. - smoothstep(-soft, soft, abs(q.x) - (X1 - X0) * .5)) * mix(1., .62, y / 7.8), 5.);
  }
  return min(pow(k * .5, .2), 1.);
}
vec4 scene(vec2 s) {
  vec3 d = normalize(vec3(0., -1., -LEAN)), o = vec3(s.x, 9., s.y + LEAN * 9.);
  /* the squeegee first */
  vec3 q = o - vec3(50., 0., uAt); float t = 0., g = 1.;
  if (abs(q.z + d.z / -d.y * 5.) < 8.) for (int j = 0; j < 56; j++) { g = solid(q + d * t); if (g < .004 || t > 11.) break; t += g; }
  bool hit = g < .02;
  /* the ink's surface under this point, found by sinking to it */
  vec2 p = s; float h = 0.; for (int j = 0; j < 7; j++) { h = mix(h, pool(vec2(s.x, s.y + LEAN * h)), .7); }
  p.y += LEAN * h; float under = (9. - h) / -d.y;
  if (hit && (h < .05 || t < under)) {
    vec3 a = q + d * t; vec2 e = vec2(.02, 0.); vec3 n = normalize(vec3(solid(a + e.xyy), solid(a + e.yxy), solid(a + e.yyx)) - g), r = reflect(d, n); float lit = clamp(dot(n, L), 0., 1.); vec3 c; a = stood(a);
    if (grip(a) < rubber(a)) {
      vec2 w = vec2(a.x * .11, a.z * .9 + a.y * .55);
      float grain = noise(vec2(w.x + 1.7, w.y * 2.3 + 1.6 * noise(w * vec2(1.6, .5)))), fine = noise(vec2(a.x * .55, (a.z + a.y * .6) * 9.));
      c = mix(vec3(.965, .870, .715), vec3(.880, .745, .555), grain * .62 + fine * .22);
      c *= .82 + .30 * lit; c += .10 * window(r);
      c *= 1. - .22 * smoothstep(4.9, 4.1, a.y);
    } else {
      c = mix(vec3(.33, .37, .37), vec3(.48, .52, .51), lit) * (1. - .40 * smoothstep(2.8, 4.3, a.y));
      c = mix(c, uInk * (.72 + .4 * lit), smoothstep(1.30, 1.05, a.y + .7 * noise(vec2(a.x * .4, uSeed)))); c += .14 * window(r);
    }
    return vec4(c, 1.);
  }
  float edge = smoothstep(.02, .16, h);
  if (h > .02) {
    vec2 e = vec2(.09, 0.); float hx = pool(p + e) - pool(p - e), hz = pool(p + e.yx) - pool(p - e.yx);
    vec3 n = normalize(vec3(-hx, .18 * 1.15, -hz)), r = reflect(d, n); float lit = .97 + .42 * (dot(n, L) - L.y), F = .035 + .5 * pow(1. - max(dot(-d, n), 0.), 5.);
    vec3 c = uInk * clamp(lit, .90, 1.10); c *= 1. - .10 * shade(vec3(p.x, h, p.y), 3.);
    c += F * .55 * (1. - c); c = mix(c, vec3(1.), .58 * window(r));
    return vec4(c, edge);
  }
  /* the paper: only what falls on it */
  float k = .30 * shade(vec3(s.x, 0., s.y), 0.);
  vec2 off = -L.xz / L.y; float near = 0.; for (int j = 1; j < 5; j++) near += step(.05, pool(s - off * float(j) * .42)); k = max(k, near * .055);
  return vec4(vec3(.10, .10, .13), k);
}
void main() {
  vec4 col = vec4(0.);
  for (int j = 0; j < uAA; j++) {
    vec2 s = vec2(fract(float(j) * .5 + .25 * float(j / 2) + .125), (float(j) + .5) / float(uAA)) - .5;
    vec2 p = (gl_FragCoord.xy + s) / uRes; vec4 c = scene(vec2(p.x, 1. - p.y) * 100.); col += vec4(c.rgb * c.a, c.a);
  }
  outColor = clamp(col / float(uAA), 0., 1.);
}`;
  function clamp(n) { return Math.max(0, Math.min(1, n)); }
  function ease(n) { return n * n * (3 - 2 * n); }
  function mix(a, b, p) { return a.map(function (v, j) { return (v + (b[j] - v) * p) / 255; }); }

  /* one triangle over the canvas, and a program to color it */
  function painter(cv, frag, names, clear) {
    var gl = cv.getContext('webgl2', { alpha: clear, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true }), k = { gl: gl, at: {} };
    if (!gl) return null;
    function make() {
      var pr = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]].forEach(function (s) { var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh); gl.attachShader(pr, sh); });
      gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      names.forEach(function (n) { k.at[n] = gl.getUniformLocation(pr, n); });
      return true;
    }
    if (!make()) return null;
    /* false when there is nothing to draw on; otherwise the canvas is its right size */
    k.ready = function () {
      var w = cv.clientWidth, px = Math.min(1500, Math.round(w * Math.min(2, window.devicePixelRatio || 1)));
      if (!w || gl.isContextLost()) return false;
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
    var k = painter(cv, FRAG, ['uRes', 'uAA', 'uWet', 'uAdd', 'uA', 'uB'], false);
    if (!k) return null;
    var gl = k.gl, at = k.at;
    function draw(t) {
      var wet = [], add = [], a = [], b = [];
      k.again = function () { draw(t); };
      if (!k.ready()) return;
      CUPS.forEach(function (cup, i) {
        var u = clamp((t - 0.035 * i) / 0.88), n = cup.add.length, fill = ease(clamp(u / 0.14));
        var step = clamp((u - 0.1) / 0.9) * n, j = Math.min(n - 1, Math.floor(step)), into = step >= n ? 1 : step - j, jar = cup.add[j];
        var fall = clamp(into / 0.2), since = Math.max(0, into - 0.2), stir = clamp((into - 0.26) / 0.7), turned = ease(stir);
        var from = i * 1.3 + 0.6 + j * 2.1, held = Math.min(ease(clamp((u - 0.1) / 0.1)), ease(clamp((1 - u) / 0.05)));
        var level = 0.07 + fill * 0.68 + 0.05 * (j + clamp(since / 0.15));
        wet.push.apply(wet, mix(j ? cup.add[j - 1][2] : JARS[cup.base], jar[2], ease(clamp((stir - 0.08) / 0.85))));
        add.push.apply(add, mix(JARS[jar[0]], JARS[jar[0]], 0));
        /* the stick waits across the cup from the drop, then goes around */
        a.push(turned, from + 2.5 + turned * 12.57 - (1 - fall) * 0.4, held, jar[1] * (since > 0 || fall === 1 ? ease(clamp(since / 0.07)) : 1));
        b.push(fall > 0 && fall < 1 ? 3.2 - (3.2 - level) * fall * fall : -1, since * 5, from, level);
        if (fall < 1) a[a.length - 1] = jar[1];
      });
      /* until it lands, the drop is above the ink and not in it */
      for (var i = 0; i < 4; i++) if (b[i * 4 + 1] === 0) a[i * 4 + 3] = b[i * 4] > 0 ? a[i * 4 + 3] : 0;
      gl.uniform3fv(at.uWet, wet); gl.uniform3fv(at.uAdd, add); gl.uniform4fv(at.uA, a); gl.uniform4fv(at.uB, b);
      k.paint();
    }
    return draw;
  };

  window.bcSqueegee = function (cv) {
    var k = painter(cv, PULL, ['uRes', 'uAA', 'uAt', 'uAhead', 'uLeft', 'uSeed', 'uTilt', 'uInk', 'uHeaps'], true);
    if (!k) return null;
    var gl = k.gl, at = k.at;
    return function draw(q) {
      k.again = function () { draw(q); };
      if (!k.ready()) return;
      gl.uniform1f(at.uAt, q.at); gl.uniform1f(at.uAhead, q.ahead); gl.uniform1f(at.uTilt, q.tilt); gl.uniform1f(at.uLeft, q.left); gl.uniform1f(at.uSeed, q.n * 5.3);
      gl.uniform3fv(at.uInk, q.color.map(function (c) { return c / 255; }));
      /* heaps swell and sink as they are pushed, and the last of the ink breaks into patches */
      gl.uniform3fv(at.uHeaps, [].concat.apply([], HEAPS[q.n].map(function (h, i) {
        return [h[0] + 0.006 * Math.sin(q.at * 0.05 + i * 2.1), h[1], (h[2] * (1 + 0.14 * Math.sin(q.at * 0.07 + i * 1.7 + q.n)) * q.left - (1 - q.left) * 7) * 0.108];
      })));
      k.paint();
    };
  };
})();
