/* The paper lanterns of the night of the 31st, all in two drawings: the near ones, made of paper, and the light around
   each one, which is also all there is of the far ones. Each frame says where each one is and how big; the rest, like its
   shape, its color and what is cut out of the paper, always comes out the same for the same number.
   They are the same lanterns as the wishes in wishes.js. When those are merged, the drawing can live in one place */
import * as THREE from "three";

/* Lanterns up close, made of paper */
const NEAR = 60;
const SHAPES = 5;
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

/* Always the same number for the same lantern */
export const chance = (n, k) => {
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
  float a = pow(max(0., 1. - d), 2.6) * .62 + pow(max(0., 1. - d), 9.) * .3;
  // from far away: a little body, taller than wide
  vec2 b = abs(q * vec2(1.25, 1.)) - .05;
  float body = smoothstep(.05, .0, length(max(b, 0.)) - .035) * k.x * (.75 + .5 * smoothstep(-.1, .1, q.y));
  gl_FragColor = vec4(c.rgb * a * c.a * (1. - .55 * k.x) + mix(c.rgb, vec3(1., .93, .75), .4 + .5 * smoothstep(-.06, .1, q.y)) * body, a * c.a * (.55 - .3 * k.x) + body);
}`;

export class Lanterns {
  constructor(scene, count) {
    this.scene = scene;
    this.count = count;
    const sheet = new THREE.PlaneGeometry(1, 1, 30, 12),
      g = new THREE.InstancedBufferGeometry();
    g.index = sheet.index;
    g.setAttribute("position", sheet.attributes.position);
    g.setAttribute("uv", sheet.attributes.uv);
    const own = (name, n) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(NEAR * n), n);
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
    this.papers = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: THREE.DoubleSide,
        uniforms: {
          sheet: { value: new THREE.Vector2(1.5, 0.86) },
          ink: { value: null },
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
      h.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * n), n));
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
    g.instanceCount = Math.min(count, NEAR);
    this.list = Array.from({ length: count }, (_, i) => {
      const hue = HUES[Math.floor(chance(i, 3) * HUES.length)],
        one = {
          shape: Math.min(SHAPES - 1, Math.floor(chance(i, 1) * (SHAPES - 0.45))), // fewer stars, so they stay special
          hue,
          size: 1.15 + chance(i, 4) * 0.56,
          beat: chance(i, 5) * 6.28,
          put: [chance(i, 6), chance(i, 7)],
        };
      if (i < NEAR) {
        this.a.look.setXYZW(i, one.shape, Math.floor(chance(i, 2) * 6), 0, 0);
        this.a.core.setXYZ(i, hue[1].r, hue[1].g, hue[1].b);
      }
      return one;
    });
    this.group = new THREE.Group();
    this.group.visible = false;
    this.group.add(this.papers, this.halos);
    for (const o of [this.papers, this.halos]) o.frustumCulled = false; // they move, and three.js only measures them once
    scene.s.add(this.group);
  }
  /* `where(one, i, into)` puts in `into` where the lantern is, and returns how big. `t` moves their flames, and `lit` is
     how much they shine */
  update(t, where, lit = 1) {
    const { a, scene, spot = new THREE.Vector3() } = this,
      still = scene.reduced ? 0 : 1,
      { position: p, tint, light } = this.halos.geometry.attributes;
    this.spot = spot;
    this.list.forEach((one, i) => {
      const size = where(one, i, spot),
        beat = t * 0.55 + one.beat,
        near = i < NEAR,
        flicker = lit * (1 + still * 0.07 * Math.sin(t * 7.3 + one.beat * 9) * Math.sin(t * 3.1 + one.beat * 5)),
        [hue] = one.hue;
      spot.x += Math.sin(beat * 0.9) * 0.09 * size * still;
      spot.y += Math.sin(beat * 1.3 + 1) * 0.11 * size * still;
      if (near) {
        a.spot.setXYZW(i, spot.x, spot.y, spot.z, size);
        a.state.setXYZW(i, 1, 1, 1, 0);
        a.hue.setXYZ(i, hue.r * flicker, hue.g * flicker, hue.b * flicker);
        a.turn.setXYZ(
          i,
          Math.sin(beat) * 0.05 * still,
          Math.sin(beat * 0.7) * 0.35 + (one.shape === 4 ? 0.2 : one.beat),
          Math.sin(beat * 1.1) * 0.07 * still,
        );
      }
      p.setXYZ(i, spot.x, spot.y - 0.04 * size, spot.z - (near ? 0.3 * size : 0));
      tint.setXYZW(i, hue.r, hue.g * 0.92, hue.b * 0.8, flicker * 0.62);
      light.setXYZ(i, size * (near ? 3.3 : 3.7), near ? 0 : 1, 0);
    });
    const e = scene.size ? scene.size[1] * scene.size[2] : 1;
    this.halos.material.uniforms.dots.value = e / (2 * Math.tan((scene.cam.fov * Math.PI) / 360));
    for (const k of ["spot", "state", "hue", "turn"]) a[k].needsUpdate = true;
    p.needsUpdate = tint.needsUpdate = light.needsUpdate = true;
  }
}
