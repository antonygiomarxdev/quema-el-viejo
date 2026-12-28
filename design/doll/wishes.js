/* The New Year wishes. Each one is a sheet of paper that rolls up, lights up and rises as a paper lantern, and no two
   look the same: their shape, their color and what is cut out of the paper come from the wish itself. The newest floats
   next to him, and the ones before drift away until they fill the night. The words never get to this file, except the
   ones of whoever is writing, on their own phone, while the paper is still open.
   Use: `const wishes = new Wishes(scene)`, and then `wishes.show(names)` every time the list changes */
import * as THREE from "three";
import { mix, V } from "./shapes.js";
import { CRATER } from "./sky.js";

/** How many are drawn. Past this, the oldest are already too far to see. */
export const MOST_WISHES = 320;
/** Lanterns up close, made of paper, and how big their light is, for each quality step of the scene. The rest are far
    enough to be only a light. */
const CLOSE = [44, 32, 16, 10];
const GLOW = [2.9, 2.6, 2, 1.7];
const NEAR = CLOSE[0];
/** Seconds: the open sheet stays, rolls up, takes its shape with the flame, and rises. */
const READ = 0.8,
  ROLL = 0.95,
  LIGHT = 0.6,
  RISE = 3.2;
/** Seconds between one and the next when several come together. */
const NEXT = 0.4;
/** The size of the open sheet and of a lantern, next to him. */
const SHEET = [1.5, 0.86],
  SIZE = 0.82;

const HUES = [
  ["#ff9f3d", "#ffe9b0"],
  ["#ff7650", "#ffd9a0"],
  ["#ffc24d", "#fff3c9"],
  ["#f77f96", "#ffe0c4"],
  ["#ffcf8a", "#fff6e4"],
  ["#e8553f", "#ffc27a"],
  ["#ffb066", "#fff0cf"],
  ["#ef6f9f", "#ffd9c2"],
].map((pair) => pair.map((c) => new THREE.Color(c).convertLinearToSRGB()));
const SHAPES = 5;

/** Where the three newest float next to him. On his right they stay lower, under the mouth of the volcano. */
const LEFT = [
  [1.76, 3.3, 0.25],
  [1.74, 4.1, -0.4],
  [1.4, 5.25, -1.3],
];
const RIGHT = [
  [1.8, 2.3, 0.25],
  [1.8, 3.1, -0.4],
  [2.05, 3.35, -1.3],
];
/** What they leave clear around the mouth of the volcano, in units of the 3D: to each side, over it and under it. */
const MOUTH = { side: 0.2, over: 0.45, under: 0.3 };

/** How eagerly each lantern looks for its place. */
const PULL = 1.4;
/** The camera sees a bit farther than this. */
const REACH = 52;

const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
const span = (t, from, long) => smooth(clamp((t - from) / long));
/* Always the same number for the same wish */
const chance = (n, k) => {
  const x = Math.sin((n + 1) * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const VERTEX = `
attribute vec4 spot; attribute vec4 look; attribute vec4 state; attribute vec3 hue; attribute vec3 core; attribute vec3 turn;
uniform vec2 sheet;
varying vec2 at; varying vec3 n; varying vec3 paint; varying vec3 flame; varying vec4 kind; varying vec4 now; varying vec3 eye;
const float PI = 3.14159265;
float facet(float a, float k) { float w = 2. * PI / k; return cos(w * .5) / cos(mod(a, w) - w * .5); }
vec3 formed(vec2 q) {
  float a = (q.x - .5) * 2. * PI, v = q.y, r, h;
  if (look.x < .5) { h = 1.12; float d = max(0., (v - .72) / .28); r = mix(.27, .43, smoothstep(0., .7, v)) * sqrt(max(0., 1. - d * d * .97)); }
  else if (look.x < 1.5) { h = .86; float c = v * 2. - 1.; r = .47 * sqrt(max(0., 1. - c * c * .93)) * (1. + .018 * sin(v * 56.)); }
  else if (look.x < 2.5) { h = 1.2; r = (v < .56 ? mix(.13, .47, v / .56) : mix(.47, .06, (v - .56) / .44)) * facet(a, 6.); }
  else if (look.x < 3.5) { h = 1.24; r = .27 * (1. + .07 * sin(v * 50.)) * min(1., .55 + 7. * min(v, 1. - v)); }
  else {
    float w = mod(a + PI * .5 + PI * .2, PI * .4) - PI * .2, s = sin(v * PI);
    float edge = .5 * mix(1., .44, abs(w) / (PI * .2));
    return vec3(sin(a) * edge * s, -cos(a) * edge * s, cos(v * PI) * .2 * (1. - .4 * s));
  }
  return vec3(sin(a) * r, (v - .5) * h, cos(a) * r);
}
vec3 open(vec2 q) {
  float c = max(state.x, .001) * 2. * PI, r = sheet.x / c, a = (q.x - .5) * c;
  return vec3(sin(a) * r, (q.y - .5) * sheet.y, cos(a) * r - r + r * state.x);
}
vec3 body(vec2 q) { return mix(open(q), formed(q), state.y); }
void main() {
  at = uv; kind = look; now = state; paint = hue; flame = core;
  vec3 p = body(uv), e = vec3(.012, .012, 0.);
  vec2 qx = vec2(uv.x > .5 ? uv.x - e.x : uv.x + e.x, uv.y), qy = vec2(uv.x, uv.y > .5 ? uv.y - e.y : uv.y + e.y);
  vec3 dx = (body(qx) - p) * (uv.x > .5 ? -1. : 1.), dy = (body(qy) - p) * (uv.y > .5 ? -1. : 1.);
  vec3 m = cross(dx, dy);
  float cz = cos(turn.z), sz = sin(turn.z), cy = cos(turn.y), sy = sin(turn.y), cx = cos(turn.x), sx = sin(turn.x);
  mat3 spin = mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx) * mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy);
  p = spin * p * spot.w + spot.xyz;
  vec4 view = modelViewMatrix * vec4(p, 1.);
  n = normalMatrix * spin * m; eye = -view.xyz;
  gl_Position = projectionMatrix * view;
}`;
const FRAGMENT = `
uniform sampler2D ink; uniform vec3 page;
varying vec2 at; varying vec3 n; varying vec3 paint; varying vec3 flame; varying vec4 kind; varying vec4 now; varying vec3 eye;
float cut(vec2 q) {
  // what is cut out of the paper, like papel picado
  vec2 g; float d;
  if (kind.y < .5) { g = fract(q * vec2(12., 5.)) - .5; return smoothstep(.2, .14, length(g)); }
  if (kind.y < 1.5) { g = abs(fract(q * vec2(10., 4.) + vec2(floor(q.y * 4.) * .5, 0.)) - .5); return smoothstep(.36, .3, g.x + g.y); }
  if (kind.y < 2.5) { d = abs(fract(q.x * 12.) - .5) * 2.; float y = q.y * 3.; return step(.5, fract(y)) * smoothstep(0., .1, d - fract(y * 2.)); }
  if (kind.y < 3.5) { g = fract(q * vec2(8., 3.)) - .5; float a = atan(g.y, g.x); return smoothstep(.03, 0., length(g) - .17 - .1 * cos(a * 4.)); }
  if (kind.y < 4.5) { return smoothstep(.09, .05, abs(fract(q.x * 9. + sin(q.y * 9.) * .22) - .5)); }
  return 0.;
}
void main() {
  vec3 m = normalize(n), w = normalize(eye);
  float face = abs(dot(m, w)), lit = now.z, v = at.y;
  // the open sheet, in the light of the street
  vec3 sheet = vec3(.965, .915, .8) * (.62 + .38 * face) * (gl_FrontFacing ? 1. : .8);
  float words = texture2D(ink, at).a * now.w;
  sheet = mix(sheet, vec3(.17, .2, .3), words);
  // lit from inside: the flame is low, the paper is thin in front and thick on the edges
  float star = step(3.5, kind.x);
  float tip = sin(v * 3.14159);
  float rise = star > .5 ? (1.08 - .72 * tip) * (.72 + .28 * smoothstep(.0, .22, abs(fract(at.x * 5. ) - .5))) : exp(-pow((v - .2) / .52, 2.));
  float heat = clamp(rise * (.46 + .56 * pow(face, .8)), 0., 1.);
  vec3 glow = mix(paint * (.62 + kind.w), paint, smoothstep(0., .5, heat));
  glow = mix(glow, flame, smoothstep(.42, 1.05, heat) * (1. - .45 * star));
  float seam = star > .5 ? 0. : smoothstep(.93, 1., cos((v - .02) * 6.2832 * (kind.x > .5 && kind.x < 1.5 ? 9. : 3.))) * .16;
  glow *= 1. - seam;
  float hole = star > .5 ? 0. : cut(at) * smoothstep(.04, .12, v) * smoothstep(.94, .84, v);
  glow = mix(glow, flame * 1.06, hole * (.35 + .5 * heat));
  if (!gl_FrontFacing) glow = flame;
  vec3 c = mix(sheet, glow + words * flame * .8, lit);
  gl_FragColor = vec4(mix(c, page, kind.w), 1.);
}`;

/* The light around each one, and the whole of the ones that are too far */
const HALO_VERTEX = `
attribute vec4 tint; attribute vec3 light; uniform float dots; varying vec4 c; varying vec2 k;
void main() {
  c = tint; k = light.yz;
  vec4 m = modelViewMatrix * vec4(position, 1.);
  gl_PointSize = light.x * dots / -m.z;
  gl_Position = projectionMatrix * m;
}`;
const HALO_FRAGMENT = `
varying vec4 c; varying vec2 k;
void main() {
  vec2 q = gl_PointCoord - .5;
  float d = length(q) * 2.;
  float e = max(0., 1. - d), f = e * e, a = f * (.3 + .32 * e) + f * f * f * f * .3; // no powers: a phone draws many
  // from far away: a little body, taller than wide
  vec2 b = abs(q * vec2(1.25, 1.)) - .05;
  float body = smoothstep(.05, .0, length(max(b, 0.)) - .035) * k.x * (.75 + .5 * smoothstep(-.1, .1, q.y));
  gl_FragColor = vec4(c.rgb * a * c.a * (1. - .55 * k.x) + mix(c.rgb, vec3(1., .93, .75), .4 + .5 * smoothstep(-.06, .1, q.y)) * body, a * c.a * (.55 - .3 * k.x) + body);
}`;

export class Wishes {
  constructor(scene) {
    this.scene = scene;
    this.t = 0;
    this.list = [];
    this.warmth = 0;
    this.turns = 0;
    // the words over the sky: where they end and how wide they are, both from 0 to 1
    this.top = 0;
    this.wide = 0;
    const sheet = new THREE.PlaneGeometry(1, 1, 20, 9),
      g = new THREE.InstancedBufferGeometry();
    g.index = sheet.index;
    g.setAttribute("position", sheet.attributes.position);
    g.setAttribute("uv", sheet.attributes.uv);
    const own = (name, n) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(NEAR * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.a = {
      spot: own("spot", 4),
      look: own("look", 4),
      state: own("state", 4),
      hue: own("hue", 3),
      core: own("core", 3),
      turn: own("turn", 3),
    };
    this.pen = document.createElement("canvas").getContext("2d");
    this.ink = this.pen ? new THREE.CanvasTexture(this.pen.canvas) : null;
    this.papers = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: THREE.DoubleSide,
        uniforms: {
          sheet: { value: new THREE.Vector2(...SHEET) },
          ink: { value: this.ink },
          page: { value: new THREE.Color("#12333c").convertLinearToSRGB() },
        },
      }),
    );
    const h = new THREE.BufferGeometry();
    for (const [name, n] of [
      ["position", 3],
      ["tint", 4],
      ["light", 3],
    ])
      h.setAttribute(name, new THREE.BufferAttribute(new Float32Array(MOST_WISHES * n), n));
    this.halos = new THREE.Points(
      h,
      new THREE.ShaderMaterial({
        vertexShader: HALO_VERTEX,
        fragmentShader: HALO_FRAGMENT,
        uniforms: { dots: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
      }),
    );
    g.instanceCount = 0;
    h.setDrawRange(0, 0);
    this.shine = 0; // how much the newest one lights him, with the lamp of the effects: another one costs every pixel
    this.lit = V();
    for (const o of [this.papers, this.halos]) o.frustumCulled = false; // they move, and three.js only measures them once
    scene.s.add(this.papers, this.halos);
    this.corners = [V(), V(), V(), V()];
    this.spot = V();
    this.to = V();
    this.spare = V();
    scene.extras.push(this);
    scene.prepare();
  }
  /* The wishes he has now, each with a name that doesn't change, from the oldest to the newest. The first time they are
     already up there, and after that each new one rises from the rooftops */
  show(names) {
    const first = !this.shown;
    this.shown = true;
    const kept = names.slice(-MOST_WISHES);
    this.list = this.list.filter((one) => one.name === null || kept.includes(one.name));
    let wait = 0;
    for (const name of kept) {
      const mine = this.writing && this.list.find((one) => one.name === null);
      if (this.list.some((one) => one.name === name)) continue;
      if (mine) {
        // the one this phone just wrote now has its number, and with it the shape it will always have
        const { shape, cut, hue, size, beat, put } = this.make(name, 0);
        Object.assign(mine, { name, shape, cut, hue, size, beat, put });
        this.writing = null;
        continue;
      }
      this.list.push(this.make(name, first ? null : this.t + wait));
      if (!first) wait += Math.min(NEXT, 5 / kept.length);
    }
    this.list.sort((a, b) => (a.name ?? 1 / 0) - (b.name ?? 1 / 0));
    this.scene.stir(wait + RISE + 1);
    if (first) this.step(0);
  }
  make(name, since) {
    const id = name ?? Math.floor(this.t * 1000) % 997,
      shape = Math.min(SHAPES - 1, Math.floor(chance(id, 1) * (SHAPES - 0.45))); // fewer stars, so they stay special
    return {
      name,
      since, // when it leaves, or null if it was already there
      pos: null,
      shape,
      cut: Math.floor(chance(id, 2) * 6),
      hue: HUES[Math.floor(chance(id, 3) * HUES.length)],
      size: 0.82 + chance(id, 4) * 0.4,
      side: this.turns++ % 2 ? 1 : -1, // left and right in turns, so they never cross in front of him
      beat: chance(id, 5) * 6.28,
      put: [chance(id, 6), chance(id, 7)],
    };
  }
  /* Whoever is here writes one: the sheet shows up where it was written, open, and turns into a lantern. `from` is the
     middle of the field, from 0 to 1 across the drawing. Returns how many seconds pass until it is up */
  write(text, author, from) {
    this.writing = this.make(null, this.t);
    Object.assign(this.writing, { from, open: true });
    this.list.push(this.writing);
    this.letter(text, author);
    this.scene.stir(READ + ROLL + LIGHT + RISE + 1);
    return READ + ROLL + LIGHT + RISE;
  }
  letter(text, author) {
    const { pen } = this;
    if (!pen) return;
    const [w, h] = [768, 440];
    Object.assign(pen.canvas, { width: w, height: h });
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    const lines = [];
    pen.font = '66px "Permanent Marker", "Marker Felt", sans-serif';
    for (const word of text.split(/\s+/)) {
      const last = lines.at(-1);
      if (last && pen.measureText(`${last} ${word}`).width < w * 0.82) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    const size = Math.min(66, 250 / lines.length);
    pen.font = `${size}px "Permanent Marker", "Marker Felt", sans-serif`;
    for (const [i, line] of lines.entries())
      pen.fillText(line, w / 2, h * 0.44 + (i - (lines.length - 1) / 2) * size * 1.08, w * 0.9);
    pen.font = '38px "Permanent Marker", "Marker Felt", sans-serif';
    pen.fillText(author, w / 2, h * 0.86, w * 0.8);
    this.ink.dispose(); // its size may have changed
    this.ink.needsUpdate = true;
  }
  /* Where the lantern number `rank` floats, counting from the newest. The first ones, next to him; from there on they
     share the sky, and the farther they are, the closer to the rooftops */
  home(one, rank, into) {
    if (rank < 3) {
      const [x, y, z] = (one.side > 0 ? RIGHT : LEFT)[rank];
      return into.set(x * one.side, Math.min(y, this.ceiling), z);
    }
    const r = rank - 2,
      far = this.reach(rank) / this.away,
      deep = clamp((far - 1.2) / 4.5);
    // a spread that never bunches up, with a bit of each one's own
    let x = (0.5 + r * 0.7548777 + one.put[0] * 0.06) % 1,
      y = (0.35 + r * 0.5698403 + one.put[1] * 0.06) % 1;
    y = this.low - 0.075 - (this.low - 0.09) * (0.1 + 0.9 * y ** mix(0.75, 1.9, deep));
    x = 0.03 + x * 0.94;
    const { cx, hat, half } = this.him;
    // nobody's wish ends up hidden behind him
    if (y > hat && deep > 0.35 && Math.abs(x - cx) < half && chance(r, 8) < 0.62)
      y = 0.02 + (hat - 0.03) * chance(r, 9) ** 0.8;
    else if (y > hat && Math.abs(x - cx) < half)
      x = x < cx ? (x / cx) * (cx - half) : 1 - ((1 - x) / (1 - cx)) * (1 - cx - half);
    // and none goes behind the words: the big ones step aside, and the rest go right under them
    const room = 0.11 / far;
    if (y < this.top + room && Math.abs(x - 0.5) < this.wide / 2 + room) {
      const side = (1 - this.wide) / 2 - room;
      if (deep < 0.4 && side > room) x = x < 0.5 ? mix(room, side, one.put[0]) : 1 - mix(room, side, one.put[0]);
      else y = this.top + room + Math.max(0.02, hat - this.top - room) * chance(r, 4);
    }
    // nor in front of the mouth of the volcano: they go under it
    const { mouth } = this,
      tall = room * mouth.shape;
    if (Math.abs(x - mouth.x) < mouth.side + room && y > mouth.top - tall && y < mouth.bottom + tall) {
      y = mix(mouth.bottom + tall, Math.max(mouth.bottom + tall, this.low - 0.04), chance(r, 6) * (0.15 + 0.85 * deep));
      if (y > hat) x = Math.max(x, cx + half);
    }
    return this.ray(x, y, into)
      .multiplyScalar(Math.min(REACH, far * this.away))
      .add(this.scene.cam.position);
  }
  /* How far the lantern number `rank` is from the camera */
  reach(rank) {
    return rank < 3 ? 0 : this.away * Math.min(9, 1.2 + 0.11 * (rank - 2) ** 0.93);
  }
  /* From the camera towards a point of the drawing, both from 0 to 1. One unit long in depth */
  ray(x, y, into) {
    const [a, b, c] = this.corners;
    return into.copy(a).addScaledVector(b, x).addScaledVector(c, y);
  }
  measure() {
    const { cam } = this.scene,
      [a, b, c, d] = this.corners,
      ahead = d.set(0, 0, -1).applyQuaternion(cam.quaternion).clone();
    cam.updateMatrixWorld();
    const point = (v, x, y) => {
      v.set(x, y, 0.5).unproject(cam).sub(cam.position);
      return v.divideScalar(v.dot(ahead));
    };
    point(a, -1, 1);
    point(b, 1, 1).sub(a);
    point(c, -1, -1).sub(a);
    this.away = cam.position.length();
    // how high the closest ones can go without touching the words
    this.ceiling = this.top ? this.ray(0.5, this.top, d).multiplyScalar(this.away).add(cam.position).y - 0.9 : 9;
    const on = (x, y, z) => d.set(x, y, z).project(cam);
    const cx = (on(0, 2, 0).x + 1) / 2;
    this.him = { cx, half: (on(1.45, 2, 0).x + 1) / 2 - cx, hat: (1 - on(0, 4.4, 0).y) / 2 };
    this.low = clamp((1 - on(0, 1.9, -2).y) / 2);
    // the same place where the sky has it
    const unit = this.him.half / 1.45,
      shape = b.length() / c.length(),
      y = this.low - CRATER.up * unit * shape;
    this.mouth = {
      x: cx + CRATER.right * unit,
      y,
      side: MOUTH.side * unit,
      top: y - MOUTH.over * unit * shape,
      bottom: y + MOUTH.under * unit * shape,
      shape,
    };
  }
  step(dt) {
    this.t += dt;
    const { scene, list, a, t } = this,
      still = scene.reduced ? 0 : 1,
      count = list.length;
    // everything goes towards its place little by little, and only the first time it starts there
    const near = dt && still ? 1 - Math.exp(-dt * 0.8) : 1,
      close = CLOSE[scene.level] ?? NEAR,
      glow = GLOW[scene.level] ?? GLOW[0];
    this.warmth += (1 - Math.exp(-count / 26) - this.warmth) * near;
    scene.warm = this.warmth;
    if (!count) {
      this.papers.geometry.instanceCount = 0;
      this.halos.geometry.setDrawRange(0, 0);
      return;
    }
    this.measure();
    const { position: p, tint, light } = this.halos.geometry.attributes,
      { spot, to } = this;
    let n = 0;
    for (let rank = 0; rank < count; rank++) {
      const one = list[count - 1 - rank];
      let curl = 1,
        form = 1,
        lit = 1,
        size = SIZE * one.size,
        lean = 0,
        going = 1,
        fresh = 0;
      this.home(one, rank, to);
      const age = one.since === null ? 1 / 0 : t - one.since;
      if (age < 0) continue;
      // past what the camera reaches, smaller does the same as farther
      const reach = this.reach(rank),
        deepest = clamp((reach / this.away - 1.2) / 6);
      // it starts and stops softly, however often its place changes
      one.speed ??= V();
      if (one.to && near < 1) {
        const push = 1 - Math.exp(-dt * PULL * 2);
        one.speed.addScaledVector(this.spare.copy(to).sub(one.to), (PULL / 2) * push).multiplyScalar(1 - push);
        one.to.addScaledVector(one.speed, dt);
      } else one.to = to.clone();
      one.small ??= Math.min(1, REACH / reach);
      one.small += (Math.min(1, REACH / reach) - one.small) * near;
      one.deep ??= deepest;
      one.deep += (deepest - one.deep) * near;
      one.origin ??= Math.min(REACH, Math.max(reach, this.away * 2.6));
      size *= one.small;
      const ready = one.open ? READ + ROLL + LIGHT * 0.6 : 0;
      if (age < ready + RISE + 2) {
        going = still ? smooth(clamp((age - ready) / RISE)) : 1;
        fresh = 1 - span(age, ready + RISE * 0.6, RISE * 0.4 + 2);
        if (one.open) {
          curl = span(age, READ, ROLL) ** 1.4;
          form = span(age, READ + ROLL * 0.72, LIGHT);
          lit = span(age, READ + ROLL * 0.8, LIGHT * 1.2);
          size *= mix(1.25 / one.size, 1, span(age, READ, ROLL + LIGHT));
          lean = (1 - span(age, 0.1, READ)) * -0.5;
        }
        // from where it was written, or from the rooftops, because someone else sent it from their house
        const start = one.from
          ? this.ray(...one.from, spot).multiplyScalar(this.away * 0.62)
          : this.ray(0.08 + one.put[0] * 0.84, this.low - 0.03, spot).multiplyScalar(one.origin);
        start.add(scene.cam.position);
        if (still && !one.open) size *= smooth(clamp(age / 0.7)); // someone lights it behind the roofs
        one.pos ??= V();
        one.pos.set(
          mix(start.x, one.to.x, one.open ? going ** 0.7 : going) +
            Math.sin(going * Math.PI) * 0.12 * Math.max(-1, Math.min(1, one.to.x)),
          mix(start.y, one.to.y, one.open ? going ** 1.25 : going) + (one.open ? span(age, 0, 0.6) * 0.12 : 0),
          mix(start.z, one.to.z, going),
        );
        if (still && dt && rank < 6 && lit > 0.3 && going < 0.97)
          for (let i = 0; i < 2; i++)
            scene.fx.spark(
              one.pos.x + (Math.random() - 0.5) * 0.4,
              one.pos.y - 0.45,
              one.pos.z,
              (Math.random() - 0.5) * 0.5,
              -0.5 - Math.random() * 0.5,
              0,
              i ? "#ffd27a" : "#ff9a4a",
              3.5 + Math.random() * 3,
              0.7 + Math.random() * 0.7,
              0.3,
            );
        if (one.open && lit > 0.5 && !one.burst) {
          one.burst = true;
          scene.fx.burst(one.pos, 46, 1.7, ["#ffd27a", "#fff0c8", "#ff9a4a"], 0, 7, 0.4);
        }
      } else {
        // everyone moves over, slowly, to make room for the new one
        one.pos ??= V();
        one.pos.copy(one.to);
      }
      if (!rank) {
        // the newest one lights him from where it is
        const k = dt ? 1 - Math.exp(-dt * 4) : 1;
        this.lit.lerp(spot.copy(one.pos).setZ(one.pos.z + 0.75), this.shine > 0.05 ? k : 1);
        this.shine += (lit * (one.pos.z > -3 ? 5 + 5 * fresh * going * (1 - going) * 4 : 0) - this.shine) * k;
      }
      const beat = t * 0.55 + one.beat,
        made = rank < close ? 1 : 0,
        sway = still * going;
      spot.copy(one.pos);
      spot.x += Math.sin(beat * 0.9) * 0.07 * sway;
      spot.y += Math.sin(beat * 1.3 + 1) * 0.09 * sway;
      const flicker = 1 + still * 0.07 * Math.sin(t * 7.3 + one.beat * 9) * Math.sin(t * 3.1 + one.beat * 5),
        [hue, core] = one.hue,
        { deep } = one;
      if (made) {
        a.spot.setXYZW(rank, spot.x, spot.y, spot.z, size);
        a.look.setXYZW(rank, one.shape, one.cut, 0, deep * 0.3);
        a.state.setXYZW(rank, curl, form, lit, one.open ? 1 - span(age, READ + ROLL, LIGHT * 1.6) : 0);
        a.hue.setXYZ(rank, hue.r * flicker, hue.g * flicker, hue.b * flicker);
        a.core.setXYZ(rank, core.r, core.g, core.b);
        a.turn.setXYZ(
          rank,
          lean + Math.sin(beat) * 0.05 * sway,
          (Math.sin(beat * 0.7) * 0.35 + (one.shape === 4 ? 0.2 : one.beat)) * sway * smooth(clamp(form)),
          Math.sin(beat * 1.1) * 0.07 * sway,
        );
      }
      p.setXYZ(n, spot.x, spot.y - 0.04 * size, spot.z - (made ? 0.3 : 0));
      tint.setXYZW(n, hue.r, hue.g * 0.92, hue.b * 0.8, lit * flicker * (0.62 + fresh * 0.4) * (1 - deep * 0.35));
      light.setXYZ(n, size * (made ? glow + fresh : 3.7), made ? 0 : 1, 0);
      n++;
    }
    const e = scene.size ? scene.size[1] * scene.size[2] : 1;
    this.halos.material.uniforms.dots.value = e / (2 * Math.tan((scene.cam.fov * Math.PI) / 360));
    this.papers.geometry.instanceCount = Math.min(count, close);
    this.halos.geometry.setDrawRange(0, n);
    // between one bang and the next, the lamp of the effects is free
    if (scene.fx.lamp && scene.fx.flash < 0.04) {
      scene.fx.lamp.position.copy(this.lit);
      scene.fx.lamp.intensity = this.shine;
    }
    for (const k in a) a[k].needsUpdate = true;
    p.needsUpdate = tint.needsUpdate = light.needsUpdate = true;
  }
}
