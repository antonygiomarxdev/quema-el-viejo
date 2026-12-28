/* The viejo in 3D: dresses him, lights him and blows him up. Pieces are in pieces.js and gunpowder in powder.js */
import * as THREE from "three";
import { Effects } from "./effects.js";
import { Motion } from "./motion.js";
import { Night } from "./night.js";
import { BACK, build, DRAPE, gloves, HAT_Y, HEAD, head, sign, straw, stuffing, torso } from "./pieces.js";
import { POWDER } from "./powder.js";
import { programOf, SHOW } from "./program.js";
import { random, seeded } from "./random.js";
import { both, mix, part, satin, store, turned, V } from "./shapes.js";
import { cuesOf } from "./show.js";

export const LIGHTS = {
  night: {
    page: "#0f2d35",
    base: "#1d4a53",
    key: "#ffe3c2",
    power: 3.1,
    fill: 0.5,
    env: 0.62,
    shadow: 0.42,
    rim: 2.4,
    rimColor: "#a9dbe6",
    glow: 0.95,
  },
  // the last minute: the night closes in, and the fuse is what lights him
  hush: {
    page: "#0a2028",
    base: "#17404a",
    key: "#ffd9b0",
    power: 1.25,
    fill: 0.24,
    env: 0.3,
    shadow: 0.5,
    rim: 2,
    rimColor: "#8cc4d8",
    glow: 1,
  },
  // the second when nothing is heard
  black: {
    page: "#061419",
    base: "#0f2f37",
    key: "#ffd0a0",
    power: 0.4,
    fill: 0.12,
    env: 0.12,
    shadow: 0.55,
    rim: 1.3,
    rimColor: "#8cc4d8",
    glow: 0,
  },
  // just before the sun
  violet: {
    page: "#4b4a6b",
    base: "#3f4a6a",
    key: "#ffc0b0",
    power: 2.2,
    fill: 0.5,
    env: 0.55,
    shadow: 0.36,
    rim: 3,
    rimColor: "#ffb59a",
    glow: 0.5,
  },
  dawn: {
    page: "#f0b99a",
    base: "#cf9a86",
    key: "#ffb27a",
    power: 2.9,
    fill: 0.6,
    env: 0.6,
    shadow: 0.3,
    rim: 2.6,
    rimColor: "#ffd9a0",
    glow: 0.5,
  },
  day: {
    page: "#ebe5d8",
    base: "#f6f1e6",
    key: "#fff3e2",
    power: 2.7,
    fill: 0.85,
    env: 0.95,
    shadow: 0.2,
    rim: 0.9,
    rimColor: "#ffffff",
    glow: 0.55,
  },
};

/* Where each gunpowder stands around him */
const SPOTS = [
  [-1.5, 0.1],
  [1.5, 0.0],
  [-1.35, 0.62],
  [1.42, 0.56],
  [-1.5, -0.45],
  [1.5, -0.55],
  [0.08, 1.45],
  [-0.2, 1.72],
  [-1.2, -1.0],
  [1.2, -1.05],
  [0.3, 1.7],
  [-1.68, 0.38],
  [1.7, 0.3],
  [-0.45, 1.5],
  [0, -1.72],
  [1.28, 0.95],
];
/* How much gunpowder fits in view. Past this it can't be seen, but still goes off */
export const FULL = SPOTS.length;

/* Where each part rests, for the contact shadow: [x, y, z, radius] */
const CONTACT = [
  [0, 0.95, BACK, 0.9],
  [0, 1.55, BACK, 0.78],
  [0, 2.86, BACK + 0.05, 0.56],
  [0, 0.1, -0.46, 0.8],
  ...both((s) => [
    [s * 1.0, 1.3, BACK + 0.25, 0.2],
    [s * 0.56, 0.62, 0.5, 0.24],
    [s * 0.8, 0.24, 1.35, 0.22],
    [s * 0.6, 0.93, 0.74, 0.15],
  ]),
  [0, 3.3, BACK + 0.05, 0.5],
];

/* How each piece flies in the explosion: outwards, upwards and how much it spins */
const FLIGHT = {
  cloth: [3.6, 4.4, 3.4],
  sleeve: [4.6, 5.2, 6],
  glove: [4.2, 6.4, 11],
  leg: [4.2, 3.4, 4.6],
  shoe: [3.4, 5.6, 9],
  glasses: [1.6, 7.4, 8],
  hair: [2.2, 6.2, 5],
  prop: [3, 5.6, 5],
};

/* How much a value gets closer to another in `dt` seconds, the same at any speed */
const near = (dt, speed) => 1 - Math.exp(-dt * speed);

/* What is left of him: a soft little mound, with coals that still glow */
function ashes() {
  const g = new THREE.Group(),
    grey = satin("#5d5654", 0.95),
    mound = turned(
      [
        [1.06, 0],
        [0.94, 0.05],
        [0.7, 0.14],
        [0.4, 0.27],
        [0.16, 0.345],
        [0, 0.36],
      ],
      grey,
      64,
    );
  // not a perfect mound: lumps
  const p = mound.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      n = Math.sin(x * 9 + 1) * Math.cos(z * 8) * 0.045 + Math.sin(x * 21 + z * 17) * 0.018;
    p.setY(i, Math.max(0, p.getY(i) + n * Math.min(1, p.getY(i) * 12)));
  }
  mound.geometry.computeVertexNormals();
  const coals = new THREE.MeshBasicMaterial({ color: "#ff6a2a", toneMapped: false }),
    dots = [];
  for (let i = 0; i < 44; i++) {
    const a = i * 2.4,
      r = 0.2 + Math.sqrt(i / 44) * 0.74,
      o = new THREE.Mesh(new THREE.SphereGeometry(0.012 + (i % 4) * 0.006, 8, 6), coals);
    o.position.set(Math.cos(a) * r, Math.max(0.015, 0.36 - r * 0.33 - 0.01), Math.sin(a) * r);
    o.scale.y = 0.6;
    o.userData.plain = 1;
    dots.push(o);
  }
  g.add(mound, ...dots);
  g.position.set(0, 0.5, -0.42);
  g.userData.coals = coals;
  return g;
}

/* Removes something from the scene and frees its memory */
function free(o) {
  o.traverse((x) => {
    x.geometry?.dispose();
    x.userData.map?.dispose();
  });
  o.removeFromParent();
}

/* Something between two lights: `k` goes from 0 to 1 */
function between(a, b, k) {
  const o = {};
  for (const q in a)
    o[q] = typeof a[q] === "number" ? mix(a[q], b[q], k) : new THREE.Color(a[q]).lerp(new THREE.Color(b[q]), k);
  return o;
}

/* Contact shadow: computed once per vertex against a few balls, and free to draw */
function shade(root, balls) {
  const nm = new THREE.Matrix3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.plain) return;
    const g = o.geometry,
      a = g.attributes.position.array,
      b = g.attributes.normal.array,
      old = g.attributes.color,
      c = old ? old.array : new Float32Array(a.length),
      e = o.matrixWorld.elements,
      m = nm.getNormalMatrix(o.matrixWorld).elements;
    for (let i = 0; i < a.length; i += 3) {
      const x = e[0] * a[i] + e[4] * a[i + 1] + e[8] * a[i + 2] + e[12],
        y = e[1] * a[i] + e[5] * a[i + 1] + e[9] * a[i + 2] + e[13],
        z = e[2] * a[i] + e[6] * a[i + 1] + e[10] * a[i + 2] + e[14];
      let u = m[0] * b[i] + m[3] * b[i + 1] + m[6] * b[i + 2],
        v = m[1] * b[i] + m[4] * b[i + 1] + m[7] * b[i + 2],
        w = m[2] * b[i] + m[5] * b[i + 1] + m[8] * b[i + 2],
        k = 1;
      const long = Math.sqrt(u * u + v * v + w * w) || 1;
      u /= long;
      v /= long;
      w /= long;
      for (let j = 0; j < balls.length; j++) {
        const q = balls[j],
          dx = q[0] - x,
          dy = q[1] - y,
          dz = q[2] - z,
          facing = u * dx + v * dy + w * dz;
        if (facing <= 0) continue;
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz),
          h = l / q[3];
        if (h >= 1.03) k *= 1 - (facing / l / (h * h)) * 0.85;
      }
      k *= 1 - 0.5 * Math.max(0, -v * 0.5 + 0.3) * Math.max(0, 1 - y / 0.7);
      c[i] = k ** 0.85;
      c[i + 1] = k ** 1.05;
      c[i + 2] = k ** 1.12;
    }
    if (old)
      old.needsUpdate = true; // the same space: changing it after the first frame can turn it black
    else g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  });
}
/* The studio lights reflected on the ceramic */
function studio(r) {
  const s = new THREE.Scene(),
    add = (c, k, w, h, x, y, z) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.background = new THREE.Color("#6d7674");
  add("#fff1de", 7, 6, 7, -6, 4, 5);
  add("#ffffff", 3, 2.4, 8, 7, 2, 2);
  add("#fff6ea", 3.4, 9, 6, 0, 8, 0);
  add("#8a6a58", 1, 24, 24, 0, -7, 0);
  const g = new THREE.PMREMGenerator(r),
    t = g.fromScene(s, 0.04).texture;
  g.dispose();
  return t;
}

/* Merges what moves together and shares a finish, so the phone draws far fewer things */
function weld(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(),
    sets = new Map(),
    gone = [],
    n3 = new THREE.Matrix3(),
    m4 = new THREE.Matrix4();
  const walk = (o) => {
    for (const c of o.children) {
      if (c.isMesh && !c.isInstancedMesh && !c.userData.plain && c.geometry.attributes.color) {
        if (!sets.has(c.material)) sets.set(c.material, []);
        sets.get(c.material).push(c);
      }
      walk(c);
    }
  };
  walk(g);
  for (const [m, list] of sets) {
    if (list.length < 2) continue;
    let points = 0,
      corners = 0;
    for (const { geometry: a } of list) {
      points += a.attributes.position.count;
      corners += a.index ? a.index.count : a.attributes.position.count;
    }
    const P = new Float32Array(points * 3),
      N = new Float32Array(points * 3),
      C = new Float32Array(points * 3),
      I = new Uint32Array(corners);
    let base = 0,
      next = 0;
    for (const o of list) {
      const { index, attributes: a } = o.geometry,
        p = a.position.array,
        q = a.normal.array,
        n = a.position.count,
        e = m4.multiplyMatrices(inv, o.matrixWorld).elements,
        f = n3.getNormalMatrix(m4).elements;
      for (let i = 0, j = base * 3; i < n * 3; i += 3, j += 3) {
        P[j] = e[0] * p[i] + e[4] * p[i + 1] + e[8] * p[i + 2] + e[12];
        P[j + 1] = e[1] * p[i] + e[5] * p[i + 1] + e[9] * p[i + 2] + e[13];
        P[j + 2] = e[2] * p[i] + e[6] * p[i + 1] + e[10] * p[i + 2] + e[14];
        const x = f[0] * q[i] + f[3] * q[i + 1] + f[6] * q[i + 2],
          y = f[1] * q[i] + f[4] * q[i + 1] + f[7] * q[i + 2],
          z = f[2] * q[i] + f[5] * q[i + 1] + f[8] * q[i + 2],
          long = Math.sqrt(x * x + y * y + z * z) || 1;
        N[j] = x / long;
        N[j + 1] = y / long;
        N[j + 2] = z / long;
      }
      C.set(a.color.array, base * 3);
      if (index) for (let i = 0; i < index.count; i++) I[next++] = base + index.array[i];
      else for (let i = 0; i < n; i++) I[next++] = base + i;
      base += n;
      gone.push(o);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", new THREE.BufferAttribute(P, 3));
    q.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    q.setAttribute("color", new THREE.BufferAttribute(C, 3));
    q.setIndex(new THREE.BufferAttribute(I, 1));
    g.add(part(q, m));
  }
  gone.forEach((o) => {
    o.geometry.dispose();
    o.removeFromParent();
  });
}

/* How much it asks of the phone. It moves one step at a time, and what shows the least goes first:
   sparks and shadow updates, then reflections, and resolution at the very end. `dpr` never gets low enough to see the pixels */
const QUALITY = [
  { dpr: 2.5, shadowEach: 2, amount: 1, shiny: true, frame: 1000 / 60 },
  { dpr: 2.5, shadowEach: 3, amount: 0.7, shiny: true, frame: 1000 / 60 },
  { dpr: 2, shadowEach: 4, amount: 0.55, shiny: false, frame: 1000 / 60 },
  { dpr: 1.6, shadowEach: 4, amount: 0.4, shiny: false, frame: 1000 / 30 },
];
const LOWEST = QUALITY.length - 1;
/* While he only breathes and looks around, 30 frames per second look the same and keep the phone cool */
const CALM = 1000 / 30;
/* The step is kept only while the tab is open: a bad moment must not follow anyone to the next visit */
const memory = {
  get: () => {
    try {
      localStorage.removeItem("level"); // up to 0.5.0 it stayed here forever
      return sessionStorage.getItem("quality");
    } catch {
      return null;
    }
  },
  set: (n) => {
    try {
      sessionStorage.setItem("quality", n);
    } catch {}
  },
};
/* Nobody drags in a straight line: up to some 55 degrees still counts as sideways. Whoever wants to move the page goes
   much closer to vertical. With no movement yet, there is no answer */
export const isSideways = (x, y) => (x || y ? Math.abs(x) > Math.abs(y) * 0.7 : null);
const firstLevel = () => {
  const saved = memory.get();
  if (saved !== null) return +saved || 0;
  return (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 ? 2 : 0;
};

/* What is seen of him from day to day */
const FRAME = { tall: 5.2, wide: 4.75, y: 1.55 };
const GROUND = -0.36;
const POINTS = 1.25e6;
const FLAT = new THREE.Quaternion();
/* More than this behind the clock, it catches up without drawing or sound */
const LATE = 0.5;
/* The last seconds of catching up do move the sparks, so the first frame already has the ones it should */
const WARM_UP = 4;

const WARM = new THREE.Color("#b08a70");

// Every scene on the page shares the same materials: whoever draws sets them its own way
let lastDrawn = null;

export class DollScene {
  constructor(canvas, o = {}) {
    this.onShown = null; // called once, with the first good frame
    this.followsClock = true; // the whole night goes by the second it is given, whoever arrives late
    this.countsDown = true; // the lanterns write the count, so the page doesn't have to
    this.night = null; // the town of the 31st, made shortly before it is needed
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!o.photo });
    this.r.debug.checkShaderErrors = false; // asking for errors makes the page wait for the graphics chip
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.toneMappingExposure = 0.98;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.VSMShadowMap;
    this.r.shadowMap.autoUpdate = false;
    this.s = new THREE.Scene();
    this.s.environment = this.studio = studio(this.r);
    this.level = 0;
    this.sync = !!o.photo; // photos can't wait for the next frame
    this.known = new WeakSet();
    this.cam = new THREE.PerspectiveCamera(22, 1, 1, 60);
    this.key = new THREE.DirectionalLight("#fff", 3);
    this.key.position.set(-4.2, 7.5, 5.5);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(512, 512);
    Object.assign(this.key.shadow.camera, { left: -3.4, right: 3.4, top: 4.6, bottom: -2.6, near: 1, far: 20 });
    this.key.shadow.radius = 5;
    this.key.shadow.blurSamples = 9;
    this.key.shadow.bias = -0.0005;
    this.fill = new THREE.HemisphereLight("#ffffff", "#b08a70", 0.6);
    this.rim = new THREE.DirectionalLight("#fff", 1);
    this.rim.position.set(4.5, 4.5, -5);
    this.world = new THREE.Group();
    this.s.add(this.key, this.fill, this.rim, this.world);
    this.floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ opacity: 0.3 }),
    );
    this.floor.position.y = -0.34;
    this.floor.receiveShadow = true;
    this.s.add(this.floor);
    // the base, with the fuse around it like a gold line
    this.base = new THREE.MeshStandardMaterial({ roughness: 0.6, vertexColors: true });
    const b = turned(
      [
        [0, -0.34],
        [1.9, -0.34],
        [2.02, -0.32],
        [2.06, -0.26],
        [2.06, -0.08],
        [2.02, -0.02],
        [1.9, 0],
        [0, 0],
      ].map(([x, y]) => [x && x + 0.12, y]),
      this.base,
      128,
    );
    const curb = turned(
      [
        [0, 0],
        [1.08, 0],
        [1.11, 0.03],
        [1.11, 0.42],
        [1.07, 0.49],
        [0.98, 0.5],
        [0, 0.5],
      ],
      this.base,
      96,
    );
    curb.position.z = -0.46;
    this.world.add(b, curb);
    shade(this.world, CONTACT);
    this.fuse = [
      new THREE.MeshStandardMaterial({ color: "#e2ae54", roughness: 0.3, metalness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: "#5b4a3c", roughness: 0.9 }),
    ];
    this.lines = this.fuse.map((m) => {
      const o = part(
        new THREE.TorusGeometry(1.98, 0.016, 8, 200).rotateX(-Math.PI / 2).rotateY(Math.PI / 2),
        m,
        0,
        0.004,
        0,
      );
      o.userData.plain = 1;
      o.castShadow = false;
      this.world.add(o);
      return o;
    });
    this.ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 16, 12),
      new THREE.MeshBasicMaterial({ color: "#ffd08a", toneMapped: false }),
    );
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d"),
      q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, "rgba(255,190,100,1)");
    q.addColorStop(0.3, "rgba(255,140,50,.45)");
    q.addColorStop(1, "rgba(255,120,40,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, 64, 64);
    this.glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(c),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.glow.scale.setScalar(0.5);
    this.world.add(this.ember, this.glow);
    this.body = new THREE.Group(); // he sways as a whole
    this.world.add(this.body);
    this.gifts = new THREE.Group();
    this.world.add(this.gifts);
    this.fx = new Effects(this.s, { calm: matchMedia("(prefers-reduced-motion: reduce)").matches });
    this.fx.near = (p, n) => this.fx.toward(p, this.cam.position, n);
    this.flying = [];
    this.warm = 0; // how much the lights of the sky warm him, from 0 to 1
    this.extras = []; // what moves around him on its own, each with its `step`
    this.gone = this.lifted = 0; // how much of him is gone, and how far the lanterns of the wishes have risen
    this.t = 0;
    this.spin = this.spinTarget = -0.38;
    this.sway = 0;
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.motion = new Motion(this.reduced);
    this.frame = { ...FRAME };
    this.glide = 5; // how fast the camera gets there
    this.below = 0; // how much of the screen, from 0 to 1, is left free at the bottom for words
    this.nerves = 0;
    this.inside = 0; // the light he has inside
    this.ash = ashes();
    this.ash.visible = false;
    this.world.add(this.ash);
    shade(this.ash, []);
    this.setFuse(0.4);
    this.worn = new Map();
    this.limbs = {};
    this.lightName = "night";
    this.setLevel(o.photo ? 0 : firstLevel());
  }
  setLight(n) {
    this.lightName = n;
    this.turning = null;
    this.tint(LIGHTS[n]);
  }
  /* Goes from the light there is to another one, little by little */
  lightTo(n, seconds) {
    this.lightName = n;
    this.turning = { from: this.mood, to: LIGHTS[n], t: 0, long: seconds };
  }
  tint(c) {
    this.mood = c;
    this.base.color.set(c.base);
    this.key.color.set(c.key);
    this.key.intensity = c.power;
    // without reflections, the light of the sky makes up for them
    const shine = this.shine;
    this.fill.intensity = this.sky = c.fill + (1 - shine) * c.env * 3.6;
    this.fill.groundColor.set("#cdb7a4").lerp(WARM, shine);
    this.rim.intensity = c.rim;
    this.rim.color.set(c.rimColor);
    this.floor.material.opacity = c.shadow;
    this.env = c.env;
    for (const k in store) store[k].envMapIntensity = c.env * (store[k].metalness ? 1.5 : shine);
    this.base.envMapIntensity = c.env * 0.7 * shine;
    this.glow.material.opacity = c.glow;
    this.onSky?.(`#${new THREE.Color(c.page).getHexString()}`);
  }
  /* From 0, everything, to 3, the least. See QUALITY */
  setLevel(n) {
    this.level = Math.max(0, Math.min(LOWEST, n));
    const { dpr, shadowEach, amount, shiny } = QUALITY[this.level];
    this.maxDpr = dpr;
    this.shadowEach = shadowEach;
    this.fx.amount = amount;
    // once he is on screen, reflections come and go little by little: see `fade`
    if (!this.shown) {
      this.shiny = shiny;
      this.shine = Number(shiny);
    }
    this.reflect();
    this.setLight(this.lightName);
    if (this.size && this.room) this.setRoom(this.room);
    else if (this.size) this.resize(this.size[0], this.size[1]);
    this.prepare();
  }
  /* Reflections cost half of each frame. Without them, gold keeps its own and the sky light makes up for the rest */
  reflect(on = this.shiny) {
    this.s.environment = on ? this.studio : null;
    for (const m of [...Object.values(store), this.fuse[0]]) {
      const map = !on && m.metalness ? this.studio : null;
      if (m.envMap !== map) {
        m.envMap = map;
        m.needsUpdate = true;
      }
    }
  }
  /* Turns the reflections on or off without anyone noticing: they fade first, and the finishes are only swapped when
     both look the same and the graphics chip has the new ones ready */
  fade(dt) {
    const { shiny } = QUALITY[this.level];
    if (this.burned || this.swapping || (shiny === this.shiny && this.shine === Number(shiny))) return;
    const to = Number(shiny && this.shiny);
    if (this.shine !== to) {
      this.shine = to > this.shine ? Math.min(to, this.shine + dt) : Math.max(to, this.shine - dt);
      this.setLight(this.lightName);
    }
    if (shiny === this.shiny || this.shine > 0 || this.waiting) return;
    this.reflect(shiny);
    this.r.compile(this.s, this.cam);
    const made = [...this.r.info.programs];
    this.reflect();
    this.swapping = true;
    const check = () => {
      if (made.some((one) => !one.isReady())) return setTimeout(check, 30);
      this.swapping = false;
      this.shiny = shiny;
      this.reflect();
      this.steady();
    };
    setTimeout(check, 30);
  }
  /* The first time a finish is drawn, the graphics chip has to prepare it. It does so on its own while the page keeps
     responding, and the drawing waits */
  prepare() {
    if (this.sync) return;
    let news = false;
    this.s.traverse(({ material: m }) => {
      if (!m || this.known.has(m)) return;
      this.known.add(m);
      news = true;
    });
    if (!news) return;
    const mine = this.r.compileAsync(this.s, this.cam).then(() => {
      if (this.waiting !== mine) return;
      this.waiting = null;
      this.raw = [...this.r.info.programs];
      this.steady();
      if (!this.live) this.draw();
    });
    this.waiting = mine;
  }
  /* How much of the fuse has burned, from 0 to 1 */
  setFuse(p) {
    if (p < 1 && !this.nerves) this.fuseAt = p; // where to go back to if he burns again
    const turn = Math.PI * 2,
      n = 200,
      k = 8 * 6;
    const cut = Math.round(p * n);
    if (cut === this.cut) return;
    this.cut = cut;
    this.lines[1].geometry.setDrawRange(0, 0);
    // the wheel is drawn in rings: burned up to here, and new from here on
    const idx = (a, b) => {
      const o = [];
      for (let j = 1; j <= 8; j++)
        for (let i = a + 1; i <= b; i++) {
          const w = n + 1,
            q = [w * j + i - 1, w * (j - 1) + i - 1, w * (j - 1) + i, w * j + i];
          o.push(q[0], q[1], q[3], q[1], q[2], q[3]);
        }
      return o;
    };
    this.lines[0].geometry.setIndex(idx(cut, n));
    this.lines[1].geometry.setIndex(idx(0, cut));
    this.lines.forEach((l) => {
      l.geometry.setDrawRange(0, Infinity);
    });
    const a = (cut / n) * turn,
      v = V(Math.cos(a) * 1.8, 0, -Math.sin(a) * 1.8).applyAxisAngle(V(0, 1, 0), 0);
    this.ember.position.set(Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8).applyAxisAngle(V(1, 0, 0), 0);
    this.ember.position.copy(
      new THREE.Vector3(1.98 * Math.cos(a), 1.98 * Math.sin(a), 0).applyMatrix4(
        new THREE.Matrix4().makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)),
      ),
    );
    this.ember.position.y = 0.03;
    this.glow.position.copy(this.ember.position).add(V(0, 0.05, 0));
  }
  /* Gets the pieces ready to fly: the straw that comes out of the sleeves and the legs. Call it a few seconds ahead */
  ready() {
    if (this.loose) return;
    this.loose = true;
    this.night ??= new Night(this);
    this.still(() => {
      for (const g of this.pieces) {
        const { kind, side } = g.userData;
        if (g.userData.stuffed || (kind !== "sleeve" && kind !== "leg")) continue;
        g.userData.stuffed = true;
        const o = stuffing(kind, side);
        g.add(o);
        shade(o, CONTACT);
      }
    });
    this.prepare();
  }
  /* Runs `f` with him facing front and still, which is how the contact shadow is computed */
  still(f) {
    const moving = [this.world, this.torso, this.head, this.body, ...(this.pieces || [])],
      was = moving.map((o) => [o.position.clone(), o.quaternion.clone(), o.scale.clone()]);
    for (const o of moving) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
    }
    this.head.position.set(...HEAD);
    this.world.updateMatrixWorld(true);
    f();
    moving.forEach((o, i) => {
      o.position.copy(was[i][0]);
      o.quaternion.copy(was[i][1]);
      o.scale.copy(was[i][2]);
    });
  }
  /* Puts something on him. While `key` stays the same it is left alone: making a piece again takes long enough
     to freeze a phone. `make` returns groups as [kind, parent, meshes, setup] */
  wear(slot, key, make) {
    const old = this.worn.get(slot);
    if (old?.key === key) return old.groups;
    old?.groups.forEach(free);
    const groups = make().map(([kind, parent, meshes, setup]) => {
      const g = new THREE.Group();
      if (meshes.length) g.add(...meshes);
      g.userData.kind = kind;
      setup?.(g);
      parent.add(g);
      shade(g, CONTACT);
      if (kind !== "eyes") weld(g); // each eye closes on its own
      return g;
    });
    this.worn.set(slot, { key, groups });
    return groups;
  }
  /* A part made of several loose pieces: each one flies on its own */
  wearLoose(slot, key, home, name, make) {
    return this.wear(slot, key, () => {
      const chunks = new Map();
      for (const o of make()) {
        const { chunk = "all", kind = name, onHead } = o.userData;
        if (!chunks.has(chunk))
          chunks.set(chunk, [
            kind,
            onHead ? this.head : home,
            [],
            (g) => {
              g.userData.side = chunk.endsWith("-1") ? -1 : 1;
            },
          ]);
        chunks.get(chunk)[2].push(o);
      }
      return [...chunks.values()];
    });
  }
  /* Dresses the viejo. Piece names are the ones in PIECES, and `gifts` is the gunpowder: [{ type }] */
  setDoll(d, bounce = true) {
    this.undress(d);
    this.still(() => {
      for (const _ of this.dress(d));
    });
    this.dressed(bounce);
  }
  /* The same, letting the page breathe after each piece. For the first time, when everything has to be made */
  async enter(d) {
    this.undress(d);
    for (const _ of this.dress(d)) await new Promise((resolve) => setTimeout(resolve));
    this.dressed(false);
  }
  undress(d) {
    if (this.burned) this.reset();
    this.doll = d;
    this.loose = false;
    if (this.torso) return;
    this.torso = new THREE.Group();
    this.head = new THREE.Group();
    this.head.position.set(...HEAD);
    this.body.add(this.torso, this.head);
    this.world.updateMatrixWorld(true);
  }
  dressed(bounce) {
    this.motion.has = { hat: this.doll.hat !== "none", show: Boolean(this.sign) };
    // what moves on its own, by side
    const side = (kind, s) => this.pieces.filter(({ userData: u }) => u.kind === kind && u.side === s);
    for (const kind of ["sleeve", "glove", "shoe"]) this.limbs[kind] = { "-1": side(kind, -1), 1: side(kind, 1) };
    this.reflect();
    this.setLight(this.lightName);
    this.prepare();
    this.steady();
    this.stir();
    if (bounce) this.pop = 0;
  }
  *dress(d) {
    const { torso: chest, head: skull, body } = this;
    this.wear("body", "", () => [
      ["gone", chest, torso()],
      ["gone", skull, head()],
    ]);
    yield;
    const [, eyes] = this.wear("face", d.face, () => {
      const face = build("face", d.face);
      return [
        ["gone", skull, face.filter((o) => !o.userData.blinks)],
        ["eyes", skull, face.filter((o) => o.userData.blinks)],
      ];
    });
    this.eyes = eyes.children;
    yield;
    const bald = d.hat === "none";
    [this.hat] = this.wear("hat", `${d.hat} ${d.hatColor}`, () => [
      [
        "hat",
        skull,
        bald ? [straw(0.5, 26)] : build("hat", d.hat, d.hatColor),
        (g) => {
          g.position.y = g.userData.y = bald ? 1.2 : HAT_Y;
        },
      ],
    ]);
    yield;
    [this.beard] = this.wear("hair", d.hair, () => [["hair", skull, d.hair === "none" ? [] : build("hair", d.hair)]]);
    yield;
    [this.sign] = this.wear("sign", d.sign, () => (d.sign ? [["sign", chest, [sign(d.sign)]]] : []));

    const loose = [
      ["shirt", `${d.shirt} ${d.shirtColor}`, chest, "cloth", () => build("shirt", d.shirt, d.shirtColor)],
      ["gloves", "", chest, "glove", gloves],
      ["pants", `${d.pants} ${d.pantsColor}`, body, "leg", () => build("pants", d.pants, d.pantsColor)],
      ["shoes", d.shoes, body, "shoe", () => build("shoes", d.shoes)],
      ...d.props.map((k) => [`prop ${k}`, "", chest, "prop", () => build("props", k)]),
    ];
    this.pieces = [];
    for (const one of loose) {
      yield;
      this.pieces.push(...this.wearLoose(...one));
    }
    if (d.hair !== "none") this.pieces.unshift(this.beard);

    yield;
    let laid = 0;
    const gifts = (d.gifts || []).slice(0, FULL);
    this.powder = gifts.map(({ type }, i) => {
      const w = POWDER[type] || POWDER.crackle,
        // the first carga cerrada hangs from his neck, like on the real ones
        hangs = w.laid && !laid++;
      return this.wear(`gift ${i}`, `${type} ${hangs}`, () =>
        hangs
          ? [
              [
                "powder",
                chest,
                w.laid(w.color, DRAPE),
                (g) => {
                  g.userData.path = (k) => chest.localToWorld(DRAPE.getPointAt(k));
                },
              ],
            ]
          : [
              [
                "powder",
                this.gifts,
                w.piece(w.color),
                (g) => {
                  g.position.set(SPOTS[i][0], 0, SPOTS[i][1]);
                  g.rotation.y = i * 2.1;
                  g.scale.setScalar(1.12);
                },
              ],
            ],
      )[0];
    });
    // what he no longer wears
    for (const [slot, { groups }] of this.worn) {
      const [name, k] = slot.split(" ");
      if ((name === "prop" && !d.props.includes(k)) || (name === "gift" && +k >= gifts.length)) {
        groups.forEach(free);
        this.worn.delete(slot);
      }
    }
  }
  resize(w, h, dpr = Math.min(this.maxDpr || 2, devicePixelRatio || 1)) {
    if (!w || !h) return;
    if (this.room) return this.setRoom(this.room); // whoever gave him the room says when it changes
    // the burn fills the whole screen: it draws as many points as the everyday canvas, so it costs the same
    if (this.below) dpr = Math.min(dpr, Math.sqrt(POINTS / (w * h)));
    this.size = [w, h, dpr]; // the canvas changes in `draw`: doing it here would leave it empty until then
    this.grain();
    this.cam.aspect = w / h;
    this.place(1);
  }
  /* How big the sparks are: in the burn they show more */
  grain() {
    const [, h, dpr] = this.size;
    this.fx.dots.material.uniforms.e.value = h * dpr * (this.burned ? 0.06 : 0.045);
  }
  /* The lanterns of the wishes let go and rise to write the count: from 0, floating around him, to 1, gone */
  lift(k) {
    if (k === this.lifted) return;
    this.lifted = k;
    for (const { papers, halos } of this.extras)
      for (const o of papers && halos ? [papers, halos] : []) {
        o.position.y = this.reduced ? 0 : 24 * k ** 2.4;
        o.visible = k < 1;
      }
  }
  /* Draws beyond his own spot: `room` is the whole drawing, `w` by `h` is the spot he fits in, and x and y are where it
     starts */
  setRoom(room) {
    this.room = room;
    if (!room) return this.cam.clearViewOffset(); // back to his own spot, with the size of the next `resize`
    // the sky takes more pixels, so a modest phone gives up a few that nobody misses
    const dpr = Math.min((this.maxDpr || 2) * (this.level > 1 ? 0.9 : 1), devicePixelRatio || 1);
    this.size = [room.w, room.h, dpr];
    this.grain();
    this.cam.aspect = room.w / room.h;
    this.place(0);
  }
  place(k) {
    if (this.shot) {
      this.cam.fov = this.night.lens[2];
      this.cam.up.set(0, 1, 0);
    }
    const t = Math.tan((this.cam.fov * Math.PI) / 360) * 2,
      to = this.frame;
    // `foot` is how much room is left below the base, in any shape of screen. Without it, the center is `y`
    if (to.foot !== undefined) {
      const foot = this.below + to.foot * (1 - this.below);
      to.y = Math.max(to.tall, to.wide / this.cam.aspect) * (0.5 - foot) + GROUND;
    }
    this.eye ||= { ...to };
    const f = this.eye;
    for (const q of ["tall", "wide", "y"]) f[q] += (to[q] - f[q]) * k;
    const d = Math.max(f.tall / t, f.wide / t / this.cam.aspect);
    this.cam.position.set(0, f.y + d * 0.2, d);
    this.cam.lookAt(0, f.y, 0);
    const o = this.room;
    if (o && this.size) this.cam.setViewOffset(this.size[0], this.size[1], -o.x, -o.y, o.width, o.height);
    this.shot?.(this.cam);
    this.cam.updateProjectionMatrix();
  }
  /* Moves the camera to see `wide` across, with `foot` of the screen below the base. The bigger `pace`, the faster */
  look({ wide, foot, tall = wide * 1.3 }, pace = 2) {
    if (this.reduced && this.burned && wide < 4.7) return; // it doesn't come closer
    this.frame = { tall, wide, foot, y: this.frame.y };
    this.glide = pace;
    this.place(0);
  }
  /* What is seen where he sits: how wide, how tall and from which height */
  view() {
    const { frame: f } = this,
      tall = Math.max(f.tall, f.wide / this.cam.aspect);
    return { wide: tall * this.cam.aspect, tall: tall * (1 - this.below), low: f.y - tall * (0.5 - this.below) };
  }
  /* A preview of one gunpowder, without burning anything */
  show(type, sound = () => {}) {
    this.fx.clear();
    this.stir(POWDER[type].long + 1.5);
    POWDER[type].play(this.fx, this.world.localToWorld(V(0.75, 0.35, 1.0)), sound);
  }
  /* The last minute. `k` goes from 0, when it starts, to 1, at midnight: the night closes in, he follows the fire of the
     fuse with his eyes, and he gets more and more nervous */
  anticipate(k) {
    if (this.burned) return;
    if (!this.nerves) this.look({ wide: 4.75, foot: 0.14 }, 0.8);
    this.nerves = Math.max(0.001, Math.min(1, k));
    this.tint(between(LIGHTS.night, LIGHTS.hush, Math.min(1, k * 1.25)));
    this.lightName = "hush";
  }
  /* The night, from the last minute to the ashes. When each thing happens comes from program.js, and what is seen, from
     show.js and night.js.
       program   the times, from `programOf`
       clock     the seconds from midnight, negative before. Without it, the last minute starts now
       year      the one that starts
       seed      the same one gives the same burn on every phone
       sound     plays a sound by name, and how loud
     Also onGift, boom, dawn and end, to know when each one happens. Returns how many seconds it lasts */
  explode(gifts = this.doll.gifts || [], o = {}) {
    if (this.burned) return 0;
    const program = o.program ?? programOf(gifts, POWDER);
    this.ready();
    this.burned = true;
    this.lift(1);
    if (this.size) this.grain();
    this.nerves = 0;
    this.motion.hush();
    this.swell = this.swellTo = this.inside = 0;
    this.cut = null;
    this.setFuse(1);
    this.ember.visible = this.glow.visible = false;
    this.ash.visible = false;
    this.night.start(program, o.year ?? nextYear());
    if (this.lightName !== "hush") this.lightTo("hush", 1);
    const show = { at: SHOW, clock: o.clock, quiet: false },
      sound = o.sound ?? (() => {});
    show.cues = cuesOf(this, gifts, program, {
      ...o,
      sound: (name, loud) => {
        if (!show.quiet) sound(name, loud);
      },
    });
    this.burning = show;
    if (o.clock && o.clock() >= program.end) this.toAshes();
    return program.end;
  }
  /* Straight to the end, for whoever arrives later: the ashes, his hat and his sign */
  toAshes() {
    this.burning = null;
    this.night?.stop();
    this.fx.clear();
    this.trembling = this.slow = this.swell = this.swellTo = this.inside = 0;
    this.gone = 1;
    this.body.scale.set(1, 1, 1);
    this.launch();
    for (const q of this.flying) q.t = 60;
    for (const gift of this.powder) gift.visible = false;
    this.setLight("day");
    this.look({ wide: 4.75, foot: 0.2 });
    this.place(1);
    this.step(0.001);
    this.ash.scale.setScalar(1);
    this.fx.clear();
  }
  launch() {
    this.ash.visible = true;
    this.ash.scale.setScalar(0.001);
    // a bursting rag doll: the clothes fly off with their weight, and his straw comes out
    this.world.updateMatrixWorld(true);
    const box = new THREE.Box3(),
      heart = this.world.localToWorld(V(0, 1.25, -0.45)),
      eye = this.cam.position;
    const hold = (g, kind) => {
      box.setFromObject(g);
      const mid = box.getCenter(V()),
        o = new THREE.Group();
      o.position.copy(mid);
      this.s.add(o);
      o.updateMatrixWorld();
      if (kind === "gone") for (const x of g.children.slice()) o.attach(x);
      else o.attach(g);
      const q = {
        o,
        kind,
        t: 0,
        from: mid.clone(),
        low: box.min.y - mid.y,
        half: box.getSize(V()).multiplyScalar(0.5),
      };
      this.flying.push(q);
      return q;
    };
    if (this.doll.hat !== "none") {
      // he was wearing it tilted, and it has to land flat
      const up = V(0, 1, 0).applyQuaternion(this.hat.getWorldQuaternion(new THREE.Quaternion())),
        q = hold(this.hat, "hat");
      q.flat = new THREE.Quaternion().setFromUnitVectors(up, V(0, 1, 0));
      q.o.quaternion.copy(q.flat);
      q.low = box.setFromObject(q.o, true).min.y - q.from.y;
      q.o.quaternion.identity();
    }
    if (this.sign) hold(this.sign, "sign");
    let i = 0;
    for (const g of this.pieces) {
      const name = g.userData.kind,
        q = hold(g, "piece"),
        out = q.from.clone().sub(heart),
        [far, up, turn] = FLIGHT[name] || FLIGHT.prop,
        k = 0.85 + random() * 0.3;
      q.name = name;
      q.v = out
        .setY(out.y * 0.35)
        .normalize()
        .multiplyScalar(far * k)
        .add(V(0, up * k, 0));
      q.w = V(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
      q.turn = turn * k;
      q.gone = 2.5 + i++ * 0.07;
      // a glove and a shoe come at the viewer
      if ((name === "glove" || name === "shoe") && q.from.x * (name === "glove" ? 1 : -1) > 0) {
        q.v = eye
          .clone()
          .sub(q.from)
          .multiplyScalar(0.78)
          .add(V(q.from.x * 0.9, 3.4, 0));
        q.past = true;
      }
      if (this.reduced) q.v.multiplyScalar(0.6);
    }
    hold(this.body, "gone");
    this.eyes = [];
    this.hat = null;
  }
  /* A loose piece: falls, bounces on the base or the ground, lies flat and turns to embers */
  tumble(q, dt) {
    const p = q.o.position,
      r = q.o.quaternion,
      fx = this.fx;
    q.v.y -= 9.2 * dt;
    q.v.multiplyScalar(Math.exp(-dt * 0.35));
    p.addScaledVector(q.v, dt);
    r.premultiply(new THREE.Quaternion().setFromAxisAngle(q.w, q.turn * dt));
    if (q.past && p.z > this.cam.position.z - 0.8) return false;
    const e = new THREE.Matrix4().makeRotationFromQuaternion(r).elements,
      h = q.half,
      reach = Math.abs(e[1]) * h.x + Math.abs(e[5]) * h.y + Math.abs(e[9]) * h.z;
    const ground = Math.hypot(p.x, p.z + 0.46) < 1.05 ? 0.5 : Math.hypot(p.x, p.z) < 2.1 ? 0 : -0.34;
    if (p.y - reach * 0.86 < ground && q.v.y < 0) {
      p.y = ground + reach * 0.86;
      if (q.v.y < -1.6 && !q.past) {
        for (let i = 0; i < 3; i++) fx.throw(fx.straw, p, 1.3);
        if (q.v.y < -3) fx.shake = Math.max(fx.shake, 0.02);
      }
      q.v.y *= -0.36;
      if (q.v.y < 0.5) q.v.y = 0;
      q.v.x *= 0.62;
      q.v.z *= 0.62;
      q.turn *= 0.5;
      q.down = (q.down || 0) + 1;
    }
    if (q.down) {
      const { x, y, z } = h,
        flat = x < y && x < z ? V(1, 0, 0) : y < z ? V(0, 1, 0) : V(0, 0, 1),
        now = flat.applyQuaternion(r),
        to = V(0, Math.sign(now.y) || 1, 0);
      r.slerp(new THREE.Quaternion().setFromUnitVectors(now, to).multiply(r), 1 - Math.exp(-dt * 4.5));
    }
    const left = (q.t - q.gone) / 0.7;
    if (left < 0) return true;
    // burns away: shrinks and drops embers
    q.o.scale.setScalar(Math.max(0.001, 1 - left * left));
    if (random() < 0.7 * fx.amount)
      for (let i = 0; i < 3; i++)
        fx.spark(
          p.x + (random() - 0.5) * h.x * 2,
          p.y,
          p.z + (random() - 0.5) * h.z * 2,
          0,
          0.5 + random(),
          0,
          i % 2 ? "#ff9a4a" : "#ffd27a",
          7,
          0.7 + random() * 0.7,
          -0.3,
        );
    return left < 1;
  }
  reset() {
    this.night?.stop();
    this.fx.clear();
    this.body.scale.set(1, 1, 1);
    for (const f of this.flying) {
      f.o.traverse((x) => {
        x.geometry?.dispose();
        x.userData.map?.dispose();
      });
      f.o.removeFromParent();
    }
    this.flying = [];
    // nothing he wore is left: the next time he dresses from scratch
    for (const o of [...this.body.children, ...this.gifts.children]) free(o);
    this.worn.clear();
    this.torso = null;
    this.motion.reset();
    this.burned = false;
    if (this.size) this.grain();
    this.burning = null;
    this.nerves = this.inside = this.gone = 0;
    this.lift(0);
    this.ash.visible = false;
    this.frame = { ...FRAME };
    this.glide = 5;
    this.trembling = this.slow = this.swell = this.swellTo = 0;
    this.loose = false;
    this.ember.visible = this.glow.visible = true;
    this.cut = null;
    this.setFuse(this.fuseAt || 0);
    this.setLight("night");
  }
  /* Answers a tap: lifts his hat, jumps, waves, laughs or shows his sign */
  greet() {
    if (this.burned) return;
    this.motion.answer();
  }
  /* Each frame of the last minute: his eyes go with the fire, and what lights him is the fuse */
  fret() {
    const { nerves: k, fx } = this,
      fire = this.world.localToWorld(this.ember.position.clone()),
      last = Math.max(0, (k - 0.83) / 0.17); // the last ten seconds
    fx.pilot.p.copy(fire).setY(0.35);
    fx.pilot.k = 0.1 + k * 0.2;
    fx.pilot.size = 0.9 + k;
    this.trembling = k > 0.985 ? 0 : 0.4 * k + last * 2.6;
    this.motion.stare = k > 0.985 ? 1 : last * 0.45;
    if (k > 0.985) this.motion.follow(0, 0);
    // he can't take his eyes off it, except when he looks at you for help
    else if (Math.sin(this.t * 1.1) > -0.55) this.watch(fire.setY(0.9));
    else this.motion.follow(0, 0.05);
    this.motion.clutch = last > 0 && k < 0.985 ? Math.min(1, last * 4) : 0;
  }
  /* The ashes: they pile up as everything falls, and they still glow and smoke */
  smolder(dt) {
    const { ash, fx } = this,
      s = ash.scale.x + (1 - ash.scale.x) * near(dt, 1.1);
    ash.scale.set(s, s, s);
    const beat = 0.75 + Math.sin(this.t * 2.3) * 0.18 + Math.sin(this.t * 5.1) * 0.07;
    ash.userData.coals.color.setRGB(1.5 * beat, 0.42 * beat, 0.1 * beat);
    this.idle = (this.idle ?? 1) - dt;
    if (this.idle > 0 || this.burning?.quiet) return;
    this.idle = 0.35 + Math.random() * 0.4;
    const p = this.world.localToWorld(V((Math.random() - 0.5) * 0.9, 0.62, -0.4 + Math.random() * 0.5));
    fx.spark(p.x, p.y, p.z, 0, 0.5 + Math.random() * 0.5, 0, "#ff9a4a", 5, 1.2 + Math.random(), -0.25);
    if (Math.random() < 0.45 * fx.calm) fx.smoke(p, 0.36, 0.2, 0.7);
  }
  /* The fuse spits a spark now and then */
  crackle(dt) {
    if (this.burned || this.reduced || !this.ember.visible) return;
    this.spit = (this.spit ?? 0.3) - dt;
    if (this.spit > 0) return;
    this.spit = Math.random() < 0.6 ? 0.05 + Math.random() * 0.1 : 0.4 + Math.random() * 0.9;
    const { x, y, z } = this.world.localToWorld(this.ember.position.clone());
    const a = Math.random() * 6.28,
      f = 0.25 + Math.random() * 0.45;
    this.fx.spark(x, y + 0.03, z, Math.cos(a) * f, 0.7 + Math.random() * 0.9, Math.sin(a) * f, "#ffd27a", 3.4, 0.45);
  }
  /* Moves everything `dt` seconds. In the burn the clock rules: if it runs late, it takes the steps it missed at once */
  step(dt) {
    const { burning } = this;
    if (!burning) return this.advance(dt);
    const to = burning.clock ? burning.clock() : burning.at + dt;
    if (to - burning.at > LATE) {
      burning.quiet = true;
      while (this.burning && to - burning.at > 1 / 30) {
        this.fx.mute = to - burning.at > WARM_UP;
        this.advance(1 / 30);
      }
      this.fx.mute = burning.quiet = false;
      if (!this.burning) return;
    }
    // a late frame takes several short steps, so nothing jumps
    do this.advance(Math.max(0, Math.min(0.05, to - burning.at)));
    while (this.burning && to - burning.at > 0.001);
  }
  /* The cues whose time has come */
  follow(dt) {
    const { burning, fx } = this;
    burning.at += dt;
    while (burning.cues.length && burning.cues[0][0] <= burning.at) {
      const [due, f, seed] = burning.cues.shift();
      fx.now = fx.t - (burning.at - due);
      seeded(seed, f);
      fx.now = null;
    }
    if (!burning.cues.length) this.burning = null;
  }
  /* He starts at the noise, on the side it comes from */
  jolt(x, k) {
    this.motion.jolt(Math.sign(Math.round(x * 2)), k * (this.reduced ? 0.3 : 1));
  }
  /* He looks at a point of the scene, or back at whoever is in front */
  watch(p) {
    if (!p) return this.motion.follow(0, 0);
    this.motion.follow(Math.max(-1, Math.min(1, p.x / 1.5)), Math.max(-1, Math.min(1, (p.y - 1.9) / 1.6)));
  }
  /* For a moment, the edge of his figure takes the color of a light behind him */
  tintRim(color, k) {
    if (this.fx.mute) return;
    this.rim.color.set(color);
    this.rimmed = k;
  }
  advance(dt) {
    if (this.burning) this.follow(dt);
    if (this.turning) {
      this.turning.t += dt;
      const { from, to, long, t } = this.turning,
        k = Math.min(1, t / long);
      this.tint(k < 1 ? between(from, to, k * k * (3 - 2 * k)) : to);
      if (k === 1) this.turning = null;
    }
    if (this.slow > 0) {
      this.slow -= dt;
      dt *= this.slow > 0.3 ? 0.22 : mix(1, 0.22, Math.max(0, this.slow) / 0.3);
    }
    dt *= this.tempo ?? 1;
    this.t += dt;
    const t = this.t,
      c = this.reduced ? 0 : 1;
    this.spin += (this.spinTarget - this.spin) * (1 - Math.exp(-dt * 6));
    const facing = this.world.rotation.y;
    this.world.rotation.y = this.spin + Math.sin(t * 0.3) * 0.06 * c;
    this.swift = Math.abs(this.world.rotation.y - facing) > dt * 0.12 || this.motion.busy || this.flying.length > 0;
    this.sway *= Math.exp(-dt * 0.9);
    this.fade(dt);
    if (this.nerves) this.fret(dt);
    if (this.hat) {
      this.motion.step(this, dt, this.sway, this.burned);
      this.crackle(dt);
    }
    if (this.swellTo) {
      this.swell += (this.swellTo - this.swell) * (1 - Math.exp(-dt * 3.2));
      const k = this.swell * (1 + Math.sin(t * 23) * 0.09 * c);
      this.body.scale.set(1 + k, 1 + k * 0.32, 1 + k);
      this.fx.pilot.p.copy(this.world.localToWorld(V(0, 1.5, 0.75)));
      this.fx.pilot.size = 3.4;
      this.head.scale.set(1 / (1 + k * 0.55), 1 + k * 0.1, 1 / (1 + k * 0.55));
      this.eyes.forEach((o) => {
        o.scale.y = 1.25 + k * 2.2;
        o.scale.x = 1 + k * 1.6;
      });
    } else if (this.pop !== undefined && this.pop < 1) {
      this.pop = Math.min(1, this.pop + dt * 2);
      const k = 1 + (c ? Math.exp(-5 * this.pop) * Math.sin(this.pop * 14) * 0.05 : 0);
      this.body.scale.multiply(V(2 - k, k, 2 - k));
    }
    const f = 1 + c * (Math.sin(t * 9) * 0.1 + Math.sin(t * 14.3) * 0.08);
    this.glow.scale.setScalar(0.5 * f);
    if (this.burned)
      this.fx.pilot.k += (this.inside * (1 + Math.sin(t * 19) * 0.12 * c) - this.fx.pilot.k) * near(dt, 9);
    this.fx.step(dt);
    // in the burn there is only the night of the 31st, with lanterns of its own
    for (const one of this.extras) if (!this.burned || one === this.night) one.step(dt);
    if (this.trembling && this.hat) {
      this.torso.rotation.z += Math.sin(t * 47) * 0.006 * c * this.trembling;
      if (this.hat) this.head.rotation.z += Math.sin(t * 53) * 0.008 * c * this.trembling;
    }
    const k = this.fx.flash,
      warm = this.warm * (1 - this.lifted);
    this.fill.intensity = this.sky + k * 1.5 + warm * 0.9;
    if (this.rimmed > 0) {
      this.rimmed *= Math.exp(-dt * 4);
      if (this.rimmed < 0.05) {
        this.rimmed = 0;
        this.rim.color.set(this.mood.rimColor);
      }
      this.rim.intensity = this.mood.rim + this.rimmed * 2;
    }
    this.fill.color.setRGB(1, 1 - k * 0.28 - warm * 0.14, 1 - k * 0.62 - warm * 0.3);
    this.flying = this.flying.filter((q) => {
      q.t += dt;
      const p = q.o.position,
        free = () => {
          q.o.traverse((x) => {
            x.geometry?.dispose();
            x.userData.map?.dispose();
          });
          q.o.removeFromParent();
        };
      if (q.act) {
        if (q.act(q, dt)) return true;
        free();
        return false;
      }
      if (q.kind === "piece") {
        if (this.tumble(q, dt)) return true;
        free();
        return false;
      }
      if (q.kind === "gone") {
        q.o.scale.setScalar(Math.max(0.001, 1 + q.t * 0.8 - (q.t / 0.2) ** 3));
        if (q.t < 0.2) return true;
        q.o.traverse((x) => {
          x.geometry?.dispose();
          x.userData.map?.dispose();
        });
        q.o.removeFromParent();
        return false;
      }
      const hat = q.kind === "hat",
        x = Math.min(1, q.t / (hat ? 3.1 : 1.5)),
        s = x * x * (3 - 2 * x),
        end = this.world.localToWorld(hat ? V(0.04, 0.59 - q.low, -0.44) : V(-0.72, 0.36, 0.98));
      p.lerpVectors(q.from, end, s);
      p.y += (hat ? 4.4 : 2.6) * x * (1 - x);
      q.spin ??= this.world.rotation.y;
      const turn = this.world.rotation.y - q.spin;
      if (hat) {
        q.o.rotation.set(
          Math.sin(q.t * 3) * 0.45 * (1 - x) + 0.05 * s,
          q.t * 1.8 * (1 - x) + turn,
          Math.cos(q.t * 2.6) * 0.35 * (1 - x) - 0.04 * s,
        );
        q.o.quaternion.multiply(FLAT.identity().slerp(q.flat, s));
      } else q.o.rotation.set(-6.283 * s - 0.2 * s, turn - 0.25 * s, 0.1 * s);
      return true;
    });
    if (this.ash.visible) this.smolder(dt);
    this.place(near(dt, this.glide));
    if (this.fx.shake)
      this.cam.position.add(V((Math.random() - 0.5) * this.fx.shake, (Math.random() - 0.5) * this.fx.shake, 0));
  }
  draw() {
    if (this.waiting || !this.size) return; // whatever is on screen stays there
    this.fit();
    if (lastDrawn !== this) {
      lastDrawn = this;
      this.reflect();
      this.setLight(this.lightName);
    }
    this.n = ((this.n || 0) + 1) % (this.shadowEach || 3);
    // breathing barely moves the shadow, so an old one still fits. When he turns or makes a gesture, an old one lands
    // on the wrong place and the edges flicker
    this.r.shadowMap.needsUpdate = this.rest ? !this.n : !this.n || !this.live || this.swift;
    if (this.frozen) this.frozen();
    else this.r.render(this.s, this.cam);
    // the first time a finish is used its parts are looked up, which a slow phone notices: one per picture, ahead of time
    const next = this.raw?.pop();
    next?.getUniforms();
    next?.getAttributes();
    if (this.shown) return;
    this.shown = true;
    this.onShown?.();
  }
  /* Changing the size of a canvas erases it, so it happens only when it has to and right before drawing */
  fit() {
    const [, , dpr] = this.size,
      { width: w, height: h } = this.room ?? { width: this.size[0], height: this.size[1] },
      c = this.r.domElement;
    if (c.width === Math.floor(w * dpr) && c.height === Math.floor(h * dpr) && this.r.getPixelRatio() === dpr) return;
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
  }
  /* Something is going on: draw at full speed for a moment */
  stir(seconds = 0.6) {
    this.stirred = Math.max(this.stirred || 0, this.t + seconds);
  }
  get busy() {
    return (
      this.t < (this.stirred || 0) ||
      this.burned ||
      this.trembling > 0 ||
      this.motion.busy ||
      this.fx.queue.length > 0 ||
      Math.abs(this.spinTarget - this.spin) > 0.002 ||
      Math.abs(this.frame.y - (this.eye?.y ?? this.frame.y)) > 0.004
    );
  }
  /* Starts measuring again. Whatever just happened (new pieces, a new size, coming back to the tab) says nothing about
     how fast the phone draws */
  steady() {
    this.pace = { drawn: 0, late: 0, bad: 0, good: 0 };
    this.skip = 8;
  }
  /* Counts the frames that come late and moves the quality one step only when it keeps happening. One long pause is a
     single late frame, so it changes nothing */
  measure(gap, frame) {
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    const p = this.pace;
    p.drawn++;
    if (gap > frame * 1.5) p.late++;
    if (p.drawn < 40) return;
    const slow = p.late > 16,
      fine = p.late < 4;
    p.drawn = p.late = 0;
    p.bad = slow ? p.bad + 1 : 0;
    p.good = fine ? p.good + 1 : 0;
    if (p.bad >= 2) this.owed = true;
    // in the middle of a gesture the change would show: it waits until he is calm
    if (this.owed && (this.burned || !this.busy || p.bad >= 6)) {
      this.owed = false;
      p.bad = 0;
      // mid-explosion, preparing other finishes would freeze it: fewer sparks instead
      if (this.burned) this.fx.amount = Math.max(0.3, this.fx.amount * 0.7);
      else if (this.level < LOWEST) {
        if (this.climbed) this.top = this.level + 1; // it had gone up and couldn't keep up: don't insist
        this.climb(this.level + 1);
      }
    } else if (p.good >= 8 && !this.burned && !this.busy && this.level > (this.top || 0)) {
      this.climb(this.level - 1);
      this.climbed = true;
    }
  }
  climb(level) {
    this.climbed = false;
    this.setLevel(level);
    this.steady();
    memory.set(this.level); // so the next page starts here
  }
  start() {
    if (this.live) return;
    this.live = true;
    this.steady();
    let last = performance.now();
    const f = (now) => {
      if (!this.live) return;
      requestAnimationFrame(f);
      const gap = now - last,
        frame = Math.max(QUALITY[this.level].frame, this.busy ? 0 : CALM);
      // a 120 Hz screen asks for twice the frames, and drawing them all only heats the phone
      if (gap < frame - 6) return;
      last = now;
      this.gap = gap;
      this.measure(gap, frame);
      this.step(Math.min(0.05, gap / 1000));
      this.draw();
    };
    requestAnimationFrame(f);
  }
  stop() {
    this.live = false;
  }
  /* Turns with a finger on `el`; a short tap calls `tap` */
  turnWith(el, tap) {
    let x = null,
      moved = 0;
    el.addEventListener("pointerdown", (e) => {
      x = e.clientX;
      moved = 0;
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      const b = el.getBoundingClientRect();
      this.motion.follow(
        Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width - 0.5) * 2)),
        Math.max(-1, Math.min(1, (0.4 - (e.clientY - b.top) / b.height) * 2)),
      );
      if (x === null) return;
      this.stir();
      this.spinTarget += (e.clientX - x) * 0.009;
      moved += Math.abs(e.clientX - x);
      x = e.clientX;
    });
    const end = (e) => {
      if (x !== null && moved < 6 && e.type === "pointerup") tap?.();
      x = null;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    // a sideways drag turns him and the page stays put; any other one moves the page, as everywhere
    let from = null,
      turning = null;
    el.addEventListener(
      "touchstart",
      ({ touches }) => {
        from = touches.length === 1 ? touches[0] : null;
        turning = null;
      },
      { passive: true },
    );
    el.addEventListener(
      "touchmove",
      (e) => {
        if (!from || e.touches.length > 1) return;
        const { clientX, clientY } = e.touches[0];
        turning ??= isSideways(clientX - from.clientX, clientY - from.clientY);
        if (turning && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
  }
  /* The photo of a whole viejo: dresses him, takes it and leaves him as he was */
  portrait(d, back, w = 220, h = 260) {
    const was = this.size,
      keep = [this.eye, this.world.rotation.y, this.pop];
    this.setDoll(d);
    this.world.rotation.y = -0.38;
    this.eye = { tall: 4.6, wide: 3.7, y: 1.75 };
    const frame = this.frame,
      moving = this.fx.all.map((o) => o.visible);
    this.frame = this.eye;
    this.fx.all.forEach((o) => {
      o.visible = false;
    });
    this.floor.visible = false;
    this.r.setPixelRatio(1);
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.place(1);
    this.r.shadowMap.needsUpdate = true;
    this.r.render(this.s, this.cam);
    const url = this.r.domElement.toDataURL("image/png");
    this.floor.visible = true;
    this.fx.all.forEach((o, i) => {
      o.visible = moving[i];
    });
    this.frame = frame;
    [this.eye, this.world.rotation.y, this.pop] = keep;
    this.setDoll(back);
    if (was) this.resize(...was);
    if (keep[0]) this.eye = keep[0];
    return url;
  }
  /* The photo of a single piece, to pick it */
  photo(partName, piece, color, size = 144) {
    const hide = [this.world, this.floor, ...this.fx.all],
      g = new THREE.Group(),
      was = this.size,
      c = this.r.domElement,
      bg = hide.map((o) => o.visible);
    const list = partName === "gunpowder" ? POWDER[piece].piece(POWDER[piece].color) : build(partName, piece, color);
    if (!list.length) return null;
    g.add(...list);
    hide.forEach((o) => {
      o.visible = false;
    });
    this.s.add(g);
    for (const k in store) store[k].envMapIntensity = this.env;
    shade(g, []);
    const b = new THREE.Box3().setFromObject(g),
      m = b.getCenter(V()),
      z = b.getSize(V()),
      cam = new THREE.PerspectiveCamera(18, 1, 0.1, 50),
      d = (Math.max(z.x, z.y * 1.1, z.z * 0.7) * 1.12) / (Math.tan(Math.PI / 20) * 2) + z.z / 2;
    cam.position.set(m.x - d * 0.22, m.y + d * 0.24, m.z + d);
    cam.lookAt(m);
    this.r.setPixelRatio(1);
    this.r.setSize(size, size, false);
    this.r.render(this.s, cam);
    const url = c.toDataURL("image/png");
    g.traverse((o) => o.geometry?.dispose());
    g.removeFromParent();
    hide.forEach((o, i) => {
      o.visible = bg[i];
    });
    if (was) {
      this.r.setPixelRatio(was[2]);
      this.r.setSize(was[0], was[1], false);
    }
    return url;
  }
}

/* The year that starts that night, also for whoever opens the page after midnight */
const nextYear = () => {
  const d = new Date();
  return d.getFullYear() + (d.getMonth() > 5 ? 1 : 0);
};
