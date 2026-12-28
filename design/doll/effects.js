/* Sparks, paper, straw, smoke and light. It is all made once, up front: nothing loads at midnight */
import * as THREE from "three";
import { nextSeed, random, seeded } from "./random.js";

const at = (x, y, z) => new THREE.Vector3(x, y, z);
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
const any = (n) => (random() - 0.5) * n;

/* Reading "#ffd27a" thousands of times per second takes longer than moving the sparks: each color is read once */
const tints = new Map();
const tintOf = (color) => {
  let k = tints.get(color);
  if (!k) {
    const { r, g, b } = new THREE.Color(color);
    k = [r, g, b];
    tints.set(color, k);
  }
  return k;
};

export class Effects {
  constructor(scene, o = {}) {
    this.amount = 1; // less of everything on a modest phone
    this.calm = o.calm ? 0.25 : 1; // with reduced motion, a quarter of everything
    this.t = 0;
    this.w = 0;
    this.mat = new THREE.Matrix4();
    this.quat = new THREE.Quaternion();
    this.one = at(1, 1, 1);
    this.queue = [];
    this.flash = 0;
    this.shake = 0;
    this.pilot = { p: at(0, 0, 0), k: 0 }; // a light that stays on when nothing is going off: the fuse, or what is inside him
    this.mute = false; // catching up with a show that already started: time goes by, and nothing is drawn
    this.floor = o.floor ?? 0.01;
    this.n = 6000;
    const { n } = this,
      g = new THREE.BufferGeometry();
    this.p = new Float32Array(n * 3);
    this.v = new Float32Array(n * 3);
    this.c = new Float32Array(n * 3);
    this.a = new Float32Array(n * 2);
    this.life = new Float32Array(n);
    this.max = new Float32Array(n).fill(1);
    this.g = new Float32Array(n);
    this.i = 0;
    g.setAttribute("position", new THREE.BufferAttribute(this.p, 3));
    g.setAttribute("tint", new THREE.BufferAttribute(this.c, 3));
    g.setAttribute("a", new THREE.BufferAttribute(this.a, 2));
    this.dots = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { e: { value: 1 } },
        vertexShader:
          "attribute vec3 tint;attribute vec2 a;uniform float e;varying vec3 c;varying float o;void main(){c=tint;o=a.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=a.y>0.?a.x*e/-m.z:0.;gl_Position=projectionMatrix*m;}",
        fragmentShader:
          "varying vec3 c;varying float o;void main(){float d=length(gl_PointCoord-.5);float x=smoothstep(.5,.0,d);gl_FragColor=vec4(c*x*o*1.5+vec3(1.)*pow(x,6.)*o,x*o);}",
      }),
    );
    this.dots.frustumCulled = false;
    const loose = (n, geometry, material, colors) => {
      const o = {
          mesh: new THREE.InstancedMesh(geometry, material, n),
          k: 0,
          list: Array.from({ length: n }, () => ({
            on: 0,
            p: at(0, 0, 0),
            v: at(0, 0, 0),
            r: new THREE.Euler(),
            w: at(0, 0, 0),
          })),
        },
        tint = new THREE.Color();
      o.mesh.frustumCulled = false;
      o.list.forEach((_, i) => {
        o.mesh.setColorAt(i, tint.set(colors[i % colors.length]));
      });
      return o;
    };
    this.papers = loose(
      260,
      new THREE.PlaneGeometry(0.1, 0.062),
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }),
      ["#b3402f", "#e2ae54", "#efe3cb", "#c98084", "#4f9285"],
    );
    // the golden straw he is stuffed with
    this.straw = loose(
      150,
      new THREE.CylinderGeometry(0.009, 0.012, 0.3, 6),
      new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.9 }),
      ["#e2ae54", "#f0c878"],
    );
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"),
      q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, "rgba(255,255,255,.75)");
    q.addColorStop(0.5, "rgba(255,255,255,.28)");
    q.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = q;
    x.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    // smoke with volume: many soft little balls in a cloud, lighter at the top
    const cloud = document.createElement("canvas"),
      w = 128,
      y = cloud.getContext("2d");
    cloud.width = w;
    cloud.height = w;
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        d = Math.sqrt(i / 46) * 34,
        r = 14 + ((i * 7) % 13),
        X = w / 2 + Math.cos(a) * d,
        Y = w / 2 + Math.sin(a) * d,
        s = y.createRadialGradient(X, Y - r * 0.25, 0, X, Y, r),
        k = Math.round(168 + (1 - Y / w) * 150 - ((i * 11) % 40));
      s.addColorStop(0, `rgba(${k},${k},${k},.34)`);
      s.addColorStop(1, `rgba(${k},${k},${k},0)`);
      y.fillStyle = s;
      y.fillRect(0, 0, w, w);
    }
    const puff = new THREE.CanvasTexture(cloud);
    this.smokes = Array.from({ length: 34 }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: 0, depthWrite: false }),
      );
      s.visible = false;
      return s;
    });
    this.comets = [];
    // the light of each bang, on him and on the base
    this.lamp = new THREE.PointLight("#ffb066", 0, 0, 1.6);
    // and the one of the pilot, apart: with only one, each bang would put it out for an instant
    this.steady = this.lamp.clone();
    const glowRing = new THREE.RingGeometry(0.55, 1, 64, 3).rotateX(-Math.PI / 2),
      shine = [];
    for (let i = 0; i < glowRing.attributes.position.count; i++) {
      const k = [0, 0.25, 1, 0][Math.floor(i / 65)];
      shine.push(k, k, k);
    }
    glowRing.setAttribute("color", new THREE.Float32BufferAttribute(shine, 3));
    this.rings = Array.from({ length: 4 }, () => {
      const o = new THREE.Mesh(
        glowRing,
        new THREE.MeshBasicMaterial({
          color: "#ffd9a0",
          vertexColors: true,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      );
      o.visible = false;
      return o;
    });
    this.m = 0;
    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        color: "#ffb257",
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.warmth = this.halo.clone();
    this.warmth.material = this.halo.material.clone();
    this.all = [this.dots, this.papers.mesh, this.straw.mesh, this.halo, this.warmth, ...this.rings, ...this.smokes];
    scene.add(...this.all, this.lamp, this.steady);
    this.clear();
  }
  clear() {
    this.queue = [];
    this.comets = [];
    this.strong = [];
    this.flash = this.shake = this.pilot.k = 0;
    this.mute = false;
    this.rings.forEach((o) => {
      o.visible = false;
    });
    this.life.fill(0);
    this.a.fill(0);
    for (const o of [this.papers, this.straw]) {
      o.list.forEach((p, i) => {
        p.on = 0;
        o.mesh.setMatrixAt(i, NONE);
      });
      o.mesh.instanceMatrix.needsUpdate = true;
    }
    this.smokes.forEach((s) => {
      s.visible = false;
    });
    this.busy = true;
  }
  /* Each thing that waits takes its own chance with it, so it comes out the same whatever happens in between */
  later(s, f) {
    this.queue.push([(this.now ?? this.t) + s, f, nextSeed()]);
  }
  spark(x, y, z, vx, vy, vz, color, size, life, g = 3.4) {
    if (this.mute) return;
    this.i = (this.i + 1) % this.n;
    const i = this.i,
      j = i * 3,
      k = tintOf(color),
      { p, v, c } = this;
    p[j] = x;
    p[j + 1] = y;
    p[j + 2] = z;
    v[j] = vx;
    v[j + 1] = vy;
    v[j + 2] = vz;
    c[j] = k[0];
    c[j + 1] = k[1];
    c[j + 2] = k[2];
    this.a[i * 2] = size;
    this.life[i] = this.max[i] = life;
    this.g[i] = g;
  }
  throw(set, p, f) {
    set.k = (set.k + 1) % set.list.length;
    const o = set.list[set.k],
      a = random() * 6.28,
      e = random();
    o.on = 1;
    o.p.copy(p);
    o.v.set(Math.cos(a) * f * e, f * (0.4 + random() * 0.8), Math.sin(a) * f * e);
    o.r.set(random() * 6, random() * 6, random() * 6);
    o.w.set(any(9), any(9), 0);
  }
  smoke(p, size, op = 0.4, rise = 1) {
    if (this.mute) return null;
    if (this.amount < 0.5 && random() > this.amount * 1.4) return null;
    this.m = (this.m + 1) % this.smokes.length;
    const s = this.smokes[this.m];
    s.visible = true;
    s.position.copy(p);
    s.material.rotation = random() * 6.28;
    s.userData = {
      t: 0,
      life: 2.4 + random() * 1.8,
      size: size * 1.35,
      op: op * 1.5,
      spin: any(0.7),
      v: at(any(0.8), (0.35 + random() * 0.7) * rise, any(0.6)),
    };
    return s;
  }
  /* Never more than three strong flashes per second: the rest stay soft, because of photosensitive epilepsy */
  light(p, k, size) {
    if (this.mute) return;
    if (k > 0.45) {
      this.strong = this.strong.filter((t) => this.t - t < 1);
      if (this.strong.length >= 3) k = 0.3;
      else this.strong.push(this.t);
    }
    if (this.calm < 1) k = Math.min(k, 0.2);
    if (k <= this.flash) return;
    this.flash = k;
    this.halo.position.copy(p);
    this.halo.scale.setScalar(size);
    this.lamp.position.copy(p);
    this.lamp.position.y = Math.max(0.55, p.y + 0.25);
    this.lamp.position.z += 0.35;
  }
  burst(p, n, f, colors, paper = 0, size = 9, light = 1) {
    for (let i = 0; i < n * this.calm * this.amount; i++) {
      const a = random() * 6.283,
        b = Math.acos(2 * random() - 1),
        r = f * (0.35 + random() * 0.75);
      this.spark(
        p.x,
        p.y,
        p.z,
        Math.sin(b) * Math.cos(a) * r,
        Math.cos(b) * r + f * 0.15,
        Math.sin(b) * Math.sin(a) * r,
        colors[i % colors.length],
        size * (0.5 + random()),
        0.5 + random() * 0.9,
      );
    }
    for (let i = 0; i < paper * this.calm * this.amount; i++) this.throw(this.papers, p, f * 0.75);
    this.light(p, Math.min(1, f * 0.2 * light), 1.5 + f * 0.8);
  }
  /* A steady glow, for what burns instead of banging */
  warm(p, k) {
    this.light(p, k, 2.2);
  }
  /* A ball of light with a trail. `end` runs where it goes out */
  comet(p, v, color, o = {}) {
    if (this.comets.length < 170)
      this.comets.push({
        p: p.clone(),
        v: v.clone(),
        color,
        life: o.life || 0.9,
        max: o.life || 0.9,
        g: o.g ?? 1.6,
        size: o.size || 9,
        drag: o.drag ?? 1.9,
        tail: o.tail || 0.45,
        end: o.end,
        due: 0,
      });
  }
  /* A rocket that opens in the sky: petals with trails, a bright center and small sparkles at the end */
  shell(p, f, colors, o = {}) {
    const n = Math.max(8, Math.round((o.n || 34) * this.calm * this.amount));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996,
        k = f * (0.92 + random() * 0.16);
      this.comet(p, at(Math.cos(a) * r * k, y * k + f * 0.12, Math.sin(a) * r * k), colors[i % colors.length], {
        life: (o.life || 0.85) * (1 + random() * 0.4),
        g: o.g ?? 1.5,
        drag: o.drag,
        tail: o.tail || 0.6,
        size: o.size || 9,
        end:
          o.glitter === false
            ? null
            : (q) => {
                for (let j = 0; j < 3; j++)
                  this.later(j * 0.09 + random() * 0.2, () =>
                    this.spark(q.x + any(0.25), q.y + any(0.25), q.z + any(0.25), 0, -0.2, 0, "#fff4d8", 8, 0.16, 0.5),
                  );
              },
      });
    }
    this.burst(p, 70, f * 0.55, [colors[0], "#fff0c8"], o.paper || 0, 9, 0);
    this.light(p, o.light ?? 0.42, 2.4 + f * 0.9);
  }
  /* A willow: golden rain that opens slowly and hangs in the sky */
  willow(p, f, o = {}) {
    this.shell(p, f, o.colors || ["#ffc46a", "#ffdf9a", "#ff9f4a"], {
      n: 24,
      life: 1.5,
      g: 1.9,
      drag: 1.5,
      tail: 1.25,
      size: 8,
      light: 0.36,
      ...o,
    });
  }
  /* Draws with lights: they leave `from`, find their place in `points` and twinkle there. When they let go, they fall */
  draw(points, from, { hold = 2, size = 7, colors = ["#ffe2a0", "#fff4d8", "#ffc46a"], fall = 1.5, reach = 0.9 } = {}) {
    const each = (step, f) => {
      for (let i = 0; i < points.length; i += step) f(points[i], colors[i % colors.length], i);
    };
    // air slows them down, so this speed leaves each one right in its place
    each(1, (q, color) =>
      this.spark(
        from.x,
        from.y,
        from.z,
        (q.x - from.x) * 1.72,
        (q.y - from.y) * 1.72,
        (q.z - from.z) * 1.72,
        color,
        size,
        reach * 2.6,
        0,
      ),
    );
    const beats = Math.round(hold / 0.09);
    for (let b = 0; b < beats; b++)
      this.later(reach + b * 0.09, () =>
        each(4, (_, __, i) => {
          const q = points[(i + b) % points.length];
          this.spark(
            q.x + any(0.02),
            q.y + any(0.02),
            q.z,
            0,
            0,
            0,
            colors[(i + b) % 3],
            size * (0.8 + random() * 0.9),
            0.62,
            0,
          );
        }),
      );
    this.later(reach + hold, () =>
      each(1, (q, color, i) =>
        this.spark(
          q.x,
          q.y,
          q.z,
          any(0.5),
          random() * 0.5,
          any(0.5),
          color,
          size * (0.7 + random() * 0.6),
          fall * (0.6 + random() * 0.8),
          0.9 + (i % 5) * 0.35,
        ),
      ),
    );
  }
  /* The shock wave along the ground */
  ring(p, size, color = "#ffd9a0") {
    this.w = (this.w + 1) % this.rings.length;
    const o = this.rings[this.w];
    o.visible = true;
    o.position.set(p.x, Math.max(0.05, p.y), p.z);
    o.material.color.set(color);
    o.userData = { t: 0, size };
  }
  /* Paper and straw that fly past the viewer */
  toward(p, eye, n) {
    for (let i = 0; i < n * this.calm * this.amount; i++) {
      const set = i % 3 ? this.papers : this.straw;
      this.throw(set, p, 1);
      const o = set.list[set.k],
        k = 1.5 + random() * 0.9;
      o.v
        .copy(eye)
        .sub(p)
        .multiplyScalar(k)
        .add(at(any(9), any(9) + 3, 0));
      o.w.set(any(16), any(16), 0);
    }
  }
  /* Embers that keep falling, slowly, until dawn */
  embers(seconds, n = 26) {
    for (let i = 0; i < seconds * n * this.calm * this.amount; i++)
      this.later(random() * seconds, () =>
        this.spark(
          any(5),
          2.4 + random() * 3.4,
          any(3.4) - 0.6,
          any(0.5),
          -0.1,
          any(0.3),
          i % 3 ? "#ff9a4a" : "#ffd27a",
          5 + random() * 4,
          2 + random() * 1.6,
          0.5,
        ),
      );
  }
  step(dt) {
    this.t += dt;
    for (let i = 0; i < this.queue.length; i++)
      if (this.queue[i]?.[0] <= this.t) {
        const [due, f, seed] = this.queue[i];
        this.queue[i] = null;
        this.now = due;
        seeded(seed, f);
        this.now = null;
      }
    this.queue = this.queue.filter(Boolean);
    this.flash *= Math.exp(-dt * 6);
    this.shake *= Math.exp(-dt * 5);
    if (this.shake < 0.002) this.shake = 0;
    this.comets = this.comets.filter((c) => {
      c.life -= dt;
      const d = Math.exp(-dt * c.drag);
      c.v.multiplyScalar(d);
      c.v.y -= c.g * dt;
      c.p.addScaledVector(c.v, dt);
      const k = Math.max(0, c.life / c.max);
      this.spark(c.p.x, c.p.y, c.p.z, 0, 0, 0, "#fff4d8", c.size * (0.6 + k * 0.7), 0.05, 0);
      for (c.due += dt * 46 * this.amount; c.due > 1; c.due--)
        this.spark(
          c.p.x - c.v.x * dt * random(),
          c.p.y - c.v.y * dt * random(),
          c.p.z,
          any(0.12),
          any(0.12),
          any(0.12),
          c.color,
          c.size * (0.45 + k * 0.4),
          c.tail * (0.5 + random() * 0.8),
          0.7,
        );
      if (c.life > 0) return true;
      c.end?.(c.p);
      return false;
    });
    const { pilot } = this;
    this.steady.position.copy(pilot.p);
    this.steady.intensity = pilot.k * 19;
    this.warmth.position.copy(pilot.p);
    this.warmth.scale.setScalar(pilot.size || 1.6);
    this.lamp.intensity = this.flash * 19;
    for (const o of this.rings) {
      if (!o.visible) continue;
      o.userData.t += dt;
      const x = o.userData.t / 0.7;
      o.scale.setScalar(0.2 + o.userData.size * (1 - (1 - Math.min(1, x)) ** 3));
      o.material.opacity = 0.55 * Math.max(0, 1 - x) ** 1.6;
      if (x >= 1) o.visible = false;
    }
    let alive = false;
    const drag = Math.exp(-dt * 1.7);
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) {
        this.a[i * 2 + 1] = 0;
        continue;
      }
      alive = true;
      this.life[i] -= dt;
      const j = i * 3;
      this.v[j] *= drag;
      this.v[j + 1] = this.v[j + 1] * drag - this.g[i] * dt;
      this.v[j + 2] *= drag;
      for (let q = 0; q < 3; q++) this.p[j + q] += this.v[j + q] * dt;
      this.a[i * 2 + 1] = Math.max(0, this.life[i] / this.max[i]);
    }
    if (alive || this.busy)
      for (const k of ["position", "tint", "a"]) this.dots.geometry.attributes[k].needsUpdate = true;
    this.busy = alive;
    this.dots.visible = alive;
    for (const [halo, k] of [
      [this.halo, this.flash],
      [this.warmth, pilot.k],
    ]) {
      halo.material.opacity = Math.min(0.9, k * 0.9);
      halo.visible = k > 0.02;
    }
    const { mat: m, quat: q, one } = this,
      f = Math.exp(-dt * 2.1);
    for (const set of [this.papers, this.straw]) {
      let moving = false,
        out = false;
      const heavy = set === this.straw;
      set.list.forEach((p, i) => {
        if (p.on) out = true;
        if (p.on !== 1) return;
        moving = true;
        p.v.x *= f;
        p.v.z *= f;
        p.v.y = p.v.y * f - (heavy ? 4.6 : 2.6) * dt;
        p.p.addScaledVector(p.v, dt);
        if (!heavy) p.p.x += Math.sin(this.t * 3 + i) * 0.25 * dt;
        p.r.x += p.w.x * dt;
        p.r.y += p.w.y * dt;
        const h = Math.hypot(p.p.x, p.p.z),
          low = Math.hypot(p.p.x, p.p.z + 0.46) < 1.0 ? this.floor + 0.5 : h < 2.05 ? this.floor : -0.33;
        if (p.p.y < low + 0.01) {
          p.p.y = low + (i % 9) * 0.002;
          p.r.set(heavy ? Math.PI / 2 : -Math.PI / 2 + any(0.3), heavy ? 0 : any(0.3), random() * 6);
          p.on = h < 2.75 ? 2 : 0; // further out it would end up on top of the words
        }
        set.mesh.setMatrixAt(i, p.on ? m.compose(p.p, q.setFromEuler(p.r), one) : NONE);
      });
      set.mesh.visible = out;
      if (moving) set.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const s of this.smokes) {
      if (!s.visible) continue;
      const u = s.userData;
      u.t += dt;
      const x = u.t / u.life;
      s.position.addScaledVector(u.v, dt);
      s.scale.setScalar(u.size * (0.45 + Math.sqrt(x) * 1.2));
      s.material.rotation += u.spin * dt;
      // lit from inside by whatever is burning
      const near = (halo, k) => k * 1.5 * Math.max(0, 1 - s.position.distanceTo(halo.position) / 5),
        glow = Math.min(1, near(this.halo, this.flash) + near(this.warmth, pilot.k));
      s.material.color.setRGB(0.3 + glow * 0.9, 0.36 + glow * 0.42, 0.39 + glow * 0.12);
      s.material.opacity = u.op * Math.max(0, 1 - x) * Math.min(1, x * 9);
      if (x >= 1) s.visible = false;
    }
  }
}
