/* El viejo en 3D: lo viste, lo alumbra y lo hace explotar. Las piezas están en pieces.js y la pólvora en powder.js */
import * as THREE from "three";
import { Effects } from "./effects.js";
import { BACK, build, DRAPE, gloves, HAT_Y, HEAD, head, sign, straw, stuffing, torso } from "./pieces.js";
import { byWeight, POWDER } from "./powder.js";
import { both, mix, part, satin, store, turned, V } from "./shapes.js";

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
  },
};

/* Dónde se para cada pólvora a su alrededor */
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
/* Cuánta pólvora le cabe a la vista. Después de esta ya no se ve, pero igual truena */
export const FULL = SPOTS.length;

/* Dónde se apoya cada parte, para la sombra de contacto: [x, y, z, radio] */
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

/* Cómo vuela cada pieza al explotar: hacia afuera, hacia arriba y cuánto gira */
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

/* Quita algo de la escena y suelta su memoria */
function free(o) {
  o.traverse((x) => {
    x.geometry?.dispose();
    x.userData.map?.dispose();
  });
  o.removeFromParent();
}

/* Sombra de contacto: se calcula una vez por vértice contra unas bolas, y dibujarla no cuesta nada */
function shade(root, balls) {
  const p = V(),
    n = V(),
    to = V(),
    nm = new THREE.Matrix3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.plain) return;
    const g = o.geometry,
      a = g.attributes.position,
      b = g.attributes.normal,
      old = g.attributes.color,
      c = old ? old.array : new Float32Array(a.count * 3);
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld);
      n.fromBufferAttribute(b, i).applyMatrix3(nm).normalize();
      let k = 1;
      for (const [x, y, z, r] of balls) {
        to.set(x, y, z).sub(p);
        const l = to.length(),
          h = l / r;
        if (h < 1.03) continue;
        k *= 1 - (Math.max(0, n.dot(to) / l) / (h * h)) * 0.85;
      }
      k *= 1 - 0.5 * Math.max(0, -n.y * 0.5 + 0.3) * Math.max(0, 1 - p.y / 0.7);
      c[i * 3] = k ** 0.85;
      c[i * 3 + 1] = k ** 1.05;
      c[i * 3 + 2] = k ** 1.12;
    }
    if (old)
      old.needsUpdate = true; // el mismo espacio: cambiarlo después del primer cuadro lo puede dejar negro
    else g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  });
}
/* Las luces de estudio que se reflejan en la cerámica */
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

/* Junta lo que se mueve junto y tiene el mismo acabado, para que el teléfono dibuje muchas menos cosas */
function weld(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(),
    sets = new Map(),
    gone = [],
    n3 = new THREE.Matrix3(),
    m4 = new THREE.Matrix4(),
    v = V();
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
    const P = [],
      N = [],
      C = [],
      I = [];
    for (const o of list) {
      const a = o.geometry,
        base = P.length / 3;
      m4.multiplyMatrices(inv, o.matrixWorld);
      n3.getNormalMatrix(m4);
      for (let i = 0; i < a.attributes.position.count; i++) {
        v.fromBufferAttribute(a.attributes.position, i).applyMatrix4(m4);
        P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(a.attributes.normal, i).applyMatrix3(n3).normalize();
        N.push(v.x, v.y, v.z);
        v.fromBufferAttribute(a.attributes.color, i);
        C.push(v.x, v.y, v.z);
      }
      if (a.index) for (const i of a.index.array) I.push(base + i);
      else for (let i = 0; i < a.attributes.position.count; i++) I.push(base + i);
      gone.push(o);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    q.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    q.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    q.setIndex(I);
    g.add(part(q, m));
  }
  gone.forEach((o) => {
    o.geometry.dispose();
    o.removeFromParent();
  });
}

// Los materiales son los mismos para todas las escenas de la página: quien dibuja los pone a su modo
let lastDrawn = null;

export class DollScene {
  constructor(canvas, o = {}) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!o.photo });
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.toneMappingExposure = 0.98;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.VSMShadowMap;
    this.r.shadowMap.autoUpdate = false;
    this.s = new THREE.Scene();
    this.s.environment = this.studio = studio(this.r);
    this.level = 0;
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
    // la base, con la mecha alrededor como una línea de oro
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
    shade(this.world, []);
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
    this.body = new THREE.Group(); // se mece entero
    this.world.add(this.body);
    this.gifts = new THREE.Group();
    this.world.add(this.gifts);
    this.fx = new Effects(this.s, { calm: matchMedia("(prefers-reduced-motion: reduce)").matches });
    this.fx.near = (p, n) => this.fx.toward(p, this.cam.position, n);
    this.flying = [];
    this.t = 0;
    this.spin = this.spinTarget = -0.38;
    this.tip = 0;
    this.sway = 0;
    this.blink = 2;
    this.look = { x: 0, y: 0 };
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.frame = { tall: 5.2, wide: 4.75, y: 1.55 };
    this.wideFrame = { tall: 6.9, wide: 5.1, y: 2.35 };
    this.setFuse(0.4);
    const memory = navigator.deviceMemory || 8;
    let level = memory <= 4 || (navigator.hardwareConcurrency || 8) <= 4 ? 2 : 0;
    try {
      level = Math.max(level, +localStorage.getItem("level") || 0);
    } catch {}
    this.lightName = "night";
    this.setLevel(o.photo ? 0 : level);
  }
  setLight(n) {
    this.lightName = n;
    this.mood = LIGHTS[n];
    const c = this.mood;
    this.base.color.set(c.base);
    this.key.color.set(c.key);
    this.key.intensity = c.power;
    this.fill.intensity = this.sky = c.fill + (this.level > 1 ? c.env * 3.6 : 0);
    this.fill.groundColor.set(this.level > 1 ? "#cdb7a4" : "#b08a70");
    this.rim.intensity = c.rim;
    this.rim.color.set(c.rimColor);
    this.floor.material.opacity = c.shadow;
    this.env = c.env;
    for (const k in store) store[k].envMapIntensity = c.env * (store[k].metalness ? 1.5 : 1);
    this.base.envMapIntensity = c.env * 0.7;
    this.glow.material.opacity = n === "night" ? 0.95 : 0.55;
  }
  /* Cuánto le pide al teléfono. Baja solo, de uno en uno, mientras los cuadros lleguen tarde:
     0 todo, 1 menos resolución, 2 sin reflejos menos en lo dorado, 3 lo mismo a 30 cuadros */
  setLevel(n) {
    this.level = n = Math.max(0, Math.min(3, n));
    this.maxDpr = [2, 1.4, 1.15, 1][n];
    this.shadowEach = [3, 3, 6, 12][n];
    this.fx.amount = [1, 0.8, 0.55, 0.4][n];
    this.reflect();
    this.setLight(this.lightName);
    if (this.size) this.resize(this.size[0], this.size[1]);
  }
  /* Los reflejos cuestan la mitad de cada cuadro. Sin ellos, lo dorado guarda los suyos y la luz del cielo compensa */
  reflect() {
    const on = this.level < 2;
    this.s.environment = on ? this.studio : null;
    for (const m of [...Object.values(store), this.fuse[0]]) {
      const map = !on && m.metalness ? this.studio : null;
      if (m.envMap !== map) {
        m.envMap = map;
        m.needsUpdate = true;
      }
    }
  }
  /* Cuánto se ha quemado la mecha, de 0 a 1 */
  setFuse(p) {
    if (p < 1) this.fuseAt = p;
    const turn = Math.PI * 2,
      n = 200,
      k = 8 * 6;
    const cut = Math.round(p * n);
    this.lines[1].geometry.setDrawRange(0, 0);
    // la rueda se dibuja por anillos: hasta aquí quemada, y de aquí en adelante nueva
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
  /* Deja sueltas las piezas para la explosión. Llamala unos segundos antes, porque lo viste otra vez */
  ready() {
    if (this.loose) return;
    this.loose = true;
    this.setDoll(this.doll, false);
  }
  /* Viste al viejo. Los nombres de las piezas son los de PIECES, y `gifts` es la pólvora: [{ type }] */
  setDoll(d, bounce = true) {
    if (this.burned) this.reset();
    this.doll = d;
    for (const o of [...this.body.children, ...this.gifts.children]) free(o);
    const own = [],
      group = (kind, parent, meshes, y = 0) => {
        const g = new THREE.Group();
        if (meshes.length) g.add(...meshes);
        g.position.y = y;
        g.userData.kind = kind;
        own.push(g);
        parent.add(g);
        return g;
      };
    this.torso = new THREE.Group();
    this.head = new THREE.Group();
    this.head.position.set(...HEAD);
    this.body.add(this.torso, this.head);
    this.pieces = [];
    group("gone", this.torso, torso());
    group("gone", this.head, head());

    const face = build("face", d.face),
      eyes = face.filter((o) => o.userData.blinks);
    group(
      "gone",
      this.head,
      face.filter((o) => !o.userData.blinks),
    );
    this.eyes = eyes;
    if (eyes.length) this.head.add(...eyes);
    this.hat = group(
      "hat",
      this.head,
      d.hat === "none" ? [straw(0.5, 26)] : build("hat", d.hat, d.hatColor),
      d.hat === "none" ? 1.2 : HAT_Y,
    );
    this.hat.userData.y = this.hat.position.y;
    this.beard = group("hair", this.head, d.hair === "none" ? [] : build("hair", d.hair));
    if (d.hair !== "none") this.pieces.push(this.beard);
    this.sign = d.sign ? group("sign", this.torso, [sign(d.sign)]) : null;

    // el resto se junta en pocos grupos; para la medianoche, cada pieza queda suelta
    const parts = [
      ["cloth", this.torso, build("shirt", d.shirt, d.shirtColor)],
      ["glove", this.torso, gloves()],
      ["leg", this.body, build("pants", d.pants, d.pantsColor)],
      ["shoe", this.body, build("shoes", d.shoes)],
      ...d.props.map((k) => ["prop", this.torso, build("props", k)]),
    ];
    const together = new Map();
    for (const [name, home, meshes] of parts) {
      for (const o of meshes) {
        const parent = o.userData.onHead ? this.head : home,
          key = this.loose ? `${name}-${o.userData.chunk || "all"}` : parent;
        if (!together.has(key))
          together.set(key, {
            kind: o.userData.kind || name,
            side: o.userData.chunk?.endsWith("-1") ? -1 : 1,
            parent,
            meshes: [],
          });
        together.get(key).meshes.push(o);
      }
    }
    for (const { kind, side, parent, meshes } of together.values()) {
      if (this.loose && (kind === "sleeve" || kind === "leg")) meshes.push(stuffing(kind, side));
      const g = group(kind, parent, meshes);
      if (this.loose) this.pieces.push(g);
    }

    this.powder = [];
    let laid = 0;
    (d.gifts || []).slice(0, FULL).forEach(({ type }, i) => {
      const w = POWDER[type] || POWDER.crackle;
      if (w.laid && !laid++) {
        // la primera carga cerrada le cuelga del cuello, como a los de verdad
        const g = group("powder", this.torso, w.laid(w.color, DRAPE));
        g.userData.path = (k) => this.torso.localToWorld(DRAPE.getPointAt(k));
        this.powder.push(g);
        return;
      }
      const g = group("powder", this.gifts, w.piece(w.color));
      g.position.set(SPOTS[i][0], 0, SPOTS[i][1]);
      g.rotation.y = i * 2.1;
      g.scale.setScalar(1.12);
      this.powder.push(g);
    });

    // la sombra de contacto se calcula de frente y quieto
    const lean = [this.torso.rotation.z, this.world.rotation.y];
    this.world.rotation.y = 0;
    shade(this.world, CONTACT);
    own.forEach(weld);
    [this.torso.rotation.z, this.world.rotation.y] = lean;
    this.reflect();
    this.setLight(this.lightName);
    if (bounce) this.pop = 0;
  }
  resize(w, h, dpr = Math.min(this.maxDpr || 2, devicePixelRatio || 1)) {
    if (!w || !h) return;
    this.size = [w, h, dpr];
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    this.fx.dots.material.uniforms.e.value = h * dpr * 0.045;
    this.cam.aspect = w / h;
    this.place(1);
  }
  place(k) {
    this.eye ||= { ...this.frame };
    const f = this.eye;
    for (const q in this.frame) f[q] += (this.frame[q] - f[q]) * k;
    const t = Math.tan((this.cam.fov * Math.PI) / 360) * 2,
      d = Math.max(f.tall / t, f.wide / t / this.cam.aspect);
    this.cam.position.set(0, f.y + d * 0.2, d);
    this.cam.lookAt(0, f.y, 0);
    this.cam.updateProjectionMatrix();
  }
  /* Una prueba de una pólvora, sin quemar nada */
  show(type, sound = () => {}) {
    this.fx.clear();
    POWDER[type].play(this.fx, this.world.localToWorld(V(0.75, 0.35, 1.0)), sound);
  }
  /* Las doce: primero la pólvora de cada quien, y después él. Devuelve cuántos segundos dura.
     Avisa para que la página muestre los mensajes: onGift, boom, dawn y end */
  explode(gifts = this.doll.gifts || [], o = {}) {
    if (this.burned) return 0;
    this.ready();
    this.burned = true;
    this.swell = this.swellTo = 0;
    this.setLight("night");
    this.setFuse(1);
    this.ember.visible = this.glow.visible = false;
    this.trembling = 1;
    this.frame = { ...this.frame, ...this.wideFrame };
    const fx = this.fx,
      sound = o.sound || (() => {}),
      each = gifts.length > 8 ? 0.55 : 1,
      order = gifts.map((g, i) => ({ g, i })).sort((a, b) => byWeight(a.g.type) - byWeight(b.g.type)); // de menor a mayor, metan lo que metan
    let t = 0.5;
    for (const { g, i } of order) {
      const w = POWDER[g.type] || Object.values(POWDER)[0];
      fx.later(t, () => {
        const m = this.powder[i % FULL],
          p = m && !m.userData.path ? m.getWorldPosition(V()).add(V(0, 0.3, 0)) : V(0, 2.4, 0.4);
        if (m) m.visible = false;
        w.play(fx, p, sound, m?.userData.path);
        fx.smoke(p, 0.8, 0.3);
        this.sway = 0.7;
        this.swellTo += 0.09 / Math.max(3, gifts.length); // cada una le truena adentro
        o.onGift?.(g);
      });
      t += (w.long + 0.35) * each;
    }
    // se infla, le sale luz por las costuras y ya no aguanta
    const full = t;
    t += 1.5;
    fx.later(full, () => {
      this.swellTo = 0.3;
      this.trembling = 5;
      sound("hiss");
    });
    for (let i = 0; i < 34; i++)
      fx.later(full + 0.15 + i * 0.038, () => {
        const [x, y, z, a, b] = [
            [0, 2.32, -0.1, 0, 1],
            [-0.95, 0.95, 0.5, -1, 0.3],
            [0.95, 0.95, 0.5, 1, 0.3],
            [0, 1.4, 0.45, 0, 0.6],
            [-0.5, 2.1, -0.2, -0.7, 0.8],
            [0.5, 2.1, -0.2, 0.7, 0.8],
          ][i % 6],
          q = this.world.localToWorld(V(x, y, z)),
          k = 1 + i / 14;
        for (let j = 0; j < 7 * fx.amount; j++)
          fx.spark(
            q.x,
            q.y,
            q.z,
            (a * 2 + (Math.random() - 0.5) * 1.2) * k,
            (b * 2 + Math.random()) * k,
            (0.6 + Math.random() * 0.8) * k,
            j % 2 ? "#ffd27a" : "#fff0c8",
            8,
            0.3 + Math.random() * 0.3,
            2,
          );
        if (i % 3 === 0) fx.throw(fx.straw, q, 2);
        if (i % 5 === 0) fx.smoke(q, 0.6, 0.3);
        fx.warm(this.world.localToWorld(V(0, 1.6, 0.6)), 0.12 + (i / 34) * 0.32);
      });
    fx.later(t, () => {
      this.trembling = 0;
      o.boom?.();
      const p = this.world.localToWorld(V(0, 1.7, 0.2)),
        HOT = ["#ff7a4c", "#ffd27a", "#fff0c8"];
      sound("boom");
      fx.shake = fx.calm < 1 ? 0 : 0.2;
      fx.burst(p, 420, 8, HOT, 110, 14, 2);
      for (const [x, y, z] of [
        [0, 2.8, -0.4],
        [-0.8, 1.4, 0],
        [0.8, 1.4, 0],
        [0, 1, 0.8],
      ]) {
        const q = this.world.localToWorld(V(x, y, z));
        fx.burst(q, 60, 4.6, HOT, 22, 10);
        for (let i = 0; i < 32 * fx.calm * fx.amount; i++) fx.throw(fx.straw, q, 4.6);
      }
      fx.shell(p, 6.2, HOT, { n: 54, light: 1, size: 12 });
      fx.ring(V(0, 0.05, 0), 4.6);
      fx.later(0.12, () => fx.ring(V(0, 0.05, 0), 3.2, "#ff9a5a"));
      fx.toward(p, this.cam.position, 26);
      for (let i = 0; i < 14; i++)
        fx.smoke(p.clone().add(V(((i % 5) - 2) * 0.5, Math.floor(i / 5) * 0.75 - 0.9, -0.3)), 2.1, 0.42);
      if (!this.reduced) this.slow = 1.15; // todo queda un momento en el aire
      this.launch();
      // y el cielo contesta: con más pólvora, más cohetes
      const SKY = [
          ["#ff9aa0", "#ffd27a"],
          ["#8fe0c8", "#fff0c8"],
          ["#9fb8ff", "#ffc0d8"],
          ["#ffd27a", "#ff8a5c"],
        ],
        shells = Math.round(Math.min(7, 3 + gifts.length / 2) * (fx.calm < 1 ? 0.4 : 1));
      for (let i = 0; i < shells; i++)
        fx.later(0.75 + i * 0.36, () => {
          const q = V([-1.5, 1.4, -0.3, 1.9, -1.9, 0.6, 0][i], [4.9, 5.4, 6.1, 4.4, 5.7, 4.9, 5.6][i], -2.6);
          fx.shell(q, 3.2 + (i % 3) * 0.5, SKY[i % 4], { n: 34, light: 0.34, size: 10 });
          sound(i % 2 ? "pop" : "burst");
        });
      fx.embers(3.4);
    });
    fx.later(t + 4.1, () => {
      this.setLight("day");
      o.dawn?.();
    });
    fx.later(t + 5.7, () => o.end?.());
    return t + 5.7;
  }
  launch() {
    // un muñeco de trapo que revienta: la ropa sale volando con su peso, y a él se le sale la paja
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
    if (this.doll.hat !== "none") hold(this.hat, "hat");
    if (this.sign) hold(this.sign, "sign");
    let i = 0;
    for (const g of this.pieces) {
      const name = g.userData.kind,
        q = hold(g, "piece"),
        out = q.from.clone().sub(heart),
        [far, up, turn] = FLIGHT[name] || FLIGHT.prop,
        k = 0.85 + Math.random() * 0.3;
      q.name = name;
      q.v = out
        .setY(out.y * 0.35)
        .normalize()
        .multiplyScalar(far * k)
        .add(V(0, up * k, 0));
      q.w = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      q.turn = turn * k;
      q.gone = 2.5 + i++ * 0.07;
      // un guante y un zapato vienen hacia quien mira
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
  /* Una pieza suelta: cae, rebota en la base o en el piso, queda de plano y se vuelve brasa */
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
    // se consume: se encoge y suelta brasas
    q.o.scale.setScalar(Math.max(0.001, 1 - left * left));
    if (Math.random() < 0.7 * fx.amount)
      for (let i = 0; i < 3; i++)
        fx.spark(
          p.x + (Math.random() - 0.5) * h.x * 2,
          p.y,
          p.z + (Math.random() - 0.5) * h.z * 2,
          0,
          0.5 + Math.random(),
          0,
          i % 2 ? "#ff9a4a" : "#ffd27a",
          7,
          0.7 + Math.random() * 0.7,
          -0.3,
        );
    return left < 1;
  }
  reset() {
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
    this.burned = false;
    this.trembling = this.slow = this.swell = this.swellTo = 0;
    this.loose = false;
    this.ember.visible = this.glow.visible = true;
    this.setFuse(this.fuseAt || 0);
    this.setLight("night");
  }
  /* Saluda levantando el sombrero */
  greet() {
    this.tip = 1;
    this.sway = Math.max(this.sway, 0.5);
  }
  step(dt) {
    if (this.slow > 0) {
      this.slow -= dt;
      dt *= this.slow > 0.3 ? 0.22 : mix(1, 0.22, Math.max(0, this.slow) / 0.3);
    }
    this.t += dt;
    const t = this.t,
      c = this.reduced ? 0 : 1;
    this.spin += (this.spinTarget - this.spin) * (1 - Math.exp(-dt * 6));
    this.world.rotation.y = this.spin + Math.sin(t * 0.3) * 0.06 * c;
    this.sway *= Math.exp(-dt * 0.9);
    this.torso.rotation.z = -0.045 + Math.sin(t * 2.6) * 0.05 * this.sway * c;
    this.tip = Math.max(0, this.tip - dt / 1.7);
    const u = Math.sin(Math.PI * Math.min(1, (1 - this.tip) * 1.15)) * (this.tip > 0 ? 1 : 0);
    if (this.hat) {
      this.hat.position.y = this.hat.userData.y + u * 0.3;
      this.hat.rotation.set(-0.06 - u * 0.3, 0.12, -0.05 - u * 0.1);
      this.head.rotation.set(
        0.04 + u * 0.16 - this.look.y * 0.08 + Math.sin(t * 0.8) * 0.012 * c,
        this.look.x * 0.22 + Math.sin(t * 0.5) * 0.05 * c,
        0.07 + Math.sin(t * 0.7) * 0.015 * c,
      );
      this.beard.rotation.z = Math.sin(t * 9) * 0.05 * u;
      this.blink -= dt;
      if (this.blink < -0.12) this.blink = 2 + Math.random() * 3.5;
      const e = (this.blink < 0 && c) || u > 0.35 ? 0.14 : 1.25;
      this.eyes.forEach((o) => {
        o.scale.y = e;
      });
    }
    if (this.swellTo) {
      this.swell += (this.swellTo - this.swell) * (1 - Math.exp(-dt * 3.2));
      const k = this.swell * (1 + Math.sin(t * 23) * 0.09 * c);
      this.body.scale.set(1 + k, 1 + k * 0.32, 1 + k);
      this.head.scale.set(1 / (1 + k * 0.55), 1 + k * 0.1, 1 / (1 + k * 0.55));
      this.eyes.forEach((o) => {
        o.scale.y = 1.25 + k * 2.2;
        o.scale.x = 1 + k * 1.6;
      });
    } else if (this.pop !== undefined && this.pop < 1) {
      this.pop = Math.min(1, this.pop + dt * 2);
      const k = 1 + (c ? Math.exp(-5 * this.pop) * Math.sin(this.pop * 14) * 0.05 : 0);
      this.body.scale.set(2 - k, k, 2 - k);
    }
    const f = 1 + c * (Math.sin(t * 9) * 0.1 + Math.sin(t * 14.3) * 0.08);
    this.glow.scale.setScalar(0.5 * f);
    this.fx.step(dt);
    if (this.trembling) {
      this.torso.rotation.z += Math.sin(t * 47) * 0.006 * c * this.trembling;
      if (this.hat) this.head.rotation.z += Math.sin(t * 53) * 0.008 * c * this.trembling;
    }
    const k = this.fx.flash;
    this.fill.intensity = this.sky + k * 1.5;
    this.key.intensity = this.mood.power;
    this.fill.color.setRGB(1, 1 - k * 0.28, 1 - k * 0.62);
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
        end = this.world.localToWorld(hat ? V(0.05, 0.5 - q.low, -0.3) : V(0.25, 0.39, 0.86));
      p.lerpVectors(q.from, end, s);
      p.y += (hat ? 4.4 : 2.6) * x * (1 - x);
      q.spin ??= this.world.rotation.y;
      const turn = this.world.rotation.y - q.spin;
      if (hat)
        q.o.rotation.set(
          Math.sin(q.t * 3) * 0.45 * (1 - x),
          q.t * 1.8 * (1 - x) + turn,
          Math.cos(q.t * 2.6) * 0.35 * (1 - x),
        );
      else q.o.rotation.set(-6.283 * s - 0.12 * s, turn, 0.1 * s);
      return true;
    });
    this.place(1 - Math.exp(-dt * 5));
    if (this.fx.shake)
      this.cam.position.add(V((Math.random() - 0.5) * this.fx.shake, (Math.random() - 0.5) * this.fx.shake, 0));
  }
  draw() {
    if (lastDrawn !== this) {
      lastDrawn = this;
      this.reflect();
      this.setLight(this.lightName);
    }
    this.n = ((this.n || 0) + 1) % (this.shadowEach || 3);
    this.r.shadowMap.needsUpdate = !this.n || !this.live; // la sombra se mueve despacio: con unas veces por segundo alcanza
    this.r.render(this.s, this.cam);
  }
  start() {
    if (this.live) return;
    this.live = true;
    let a = performance.now(),
      pace = 16,
      n = 0;
    const f = (now) => {
      if (!this.live) return;
      requestAnimationFrame(f);
      const d = now - a;
      if (this.level > 2 && d < 30) return;
      a = now;
      pace = pace * 0.95 + Math.min(100, d) * 0.05;
      if (++n > 45 && pace > 25 && this.level < 3) {
        n = 0;
        pace = 16;
        this.setLevel(this.level + 1);
        try {
          localStorage.setItem("level", this.level);
        } catch {} // así la medianoche empieza en el nivel que es
      }
      this.step(Math.min(0.05, d / 1000));
      this.draw();
    };
    requestAnimationFrame(f);
  }
  stop() {
    this.live = false;
  }
  /* Se gira con el dedo sobre `el`; un toque corto llama a `tap` */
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
      this.look = {
        x: Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width - 0.5) * 2)),
        y: Math.max(-1, Math.min(1, (0.4 - (e.clientY - b.top) / b.height) * 2)),
      };
      if (x === null) return;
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
  }
  /* La foto de un viejo entero: lo viste, la toma y lo deja como estaba */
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
  /* La foto de una sola pieza, para escogerla */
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
