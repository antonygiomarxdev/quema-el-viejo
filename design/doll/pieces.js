/* Las piezas del viejo. Para agregar una, copiá una parecida dentro de su parte en PIECES.
   Las medidas y las reglas están en design/README.md y en docs/contract.md */
import * as THREE from "three";
import { POWDER } from "./powder.js";
import { BONE, ball, both, gold, INK, limb, mix, part, RED, round, satin, turned, V, WHITE } from "./shapes.js";

/* ---------- Medidas ---------- */

/* El cuerpo está sentado en una acera. Es redondo por delante y más plano de lado: eso es DEEP */
export const BACK = -0.5;
export const DEEP = 0.86;
export const BODY = [
  [0, 0.5],
  [0.78, 0.5],
  [0.95, 0.56],
  [1.0, 0.78],
  [0.96, 1.12],
  [0.89, 1.48],
  [0.79, 1.82],
  [0.62, 2.1],
  [0.38, 2.28],
  [0.2, 2.34],
  [0, 2.35],
];
const outline = round(BODY, 14);
const girth = (y) => {
  for (let i = 1; i < outline.length; i++) {
    if (outline[i].y < y || outline[i].x <= 0.15) continue;
    const a = outline[i - 1],
      b = outline[i],
      t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
    return mix(a.x, b.x, Math.max(0, Math.min(1, t)));
  }
  return 0.2;
};
/* Un punto sobre el cuerpo: `angle` da la vuelta desde el frente, `y` es la altura y `lift` cuánto se separa */
export const onBody = (angle, y, lift = 0) => {
  const r = girth(y) + lift;
  return V(Math.sin(angle) * r, y, Math.cos(angle) * r * DEEP + BACK);
};
/* El centro de la cabeza queda en 0, 0.58, 0 de su propio espacio, y mide 0.56 de radio */
export const HEAD = [0, 2.28, BACK + 0.05];
export const HAT_Y = 0.97;
/* La altura de los labios, para bigotes y barbas */
const LIP = 0.36;
const LIP_Z = 0.53;

/* Al explotar, lo marcado con el mismo nombre vuela junto. Lo que no tiene marca vuela con su parte */
const chunk = (kind, side, meshes) =>
  meshes.map((o) => Object.assign(o, { userData: { ...o.userData, chunk: `${kind}${side}`, kind } }));
/* Lo que va en la cabeza y no en el cuerpo, como los lentes */
const onHead = (meshes) => meshes.map((o) => Object.assign(o, { userData: { ...o.userData, onHead: true } }));

/* La paja de la que está hecho, dorada. `up` en -1 la pone hacia abajo */
export function straw(r, n, up = 1) {
  const g = new THREE.CylinderGeometry(0.009, 0.013, 1, 6).translate(0, 0.5, 0),
    o = new THREE.InstancedMesh(g, gold("lines"), n),
    q = new THREE.Quaternion(),
    m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 * 3.1,
      k = (i * 0.618) % 1,
      d = V(Math.sin(a) * k * 0.75, up, Math.cos(a) * k * 0.75).normalize();
    m.compose(
      V(Math.sin(a) * k * r * 0.45, up > 0 ? 0.02 : 0, Math.cos(a) * k * r * 0.45),
      q.setFromUnitVectors(V(0, 1, 0), d),
      V(1, 0.24 + ((i * 0.37) % 1) * 0.16, 1),
    );
    o.setMatrixAt(i, m);
  }
  o.castShadow = true;
  return o;
}

/* ---------- Cara ---------- */
const brows = (up = 0) =>
  both((s) => [
    limb(
      [
        [s * 0.06, 0.83 + up, 0.54],
        [s * 0.18, 0.88 + up, 0.55],
        [s * 0.32, 0.82 + up, 0.47],
      ],
      [0.05, 0.075, 0.03],
      satin(WHITE, 0.5),
      { rad: 18, seg: 24 },
    ),
  ]);
const mouth = () =>
  limb(
    [
      [-0.13, LIP - 0.04, LIP_Z - 0.02],
      [0, LIP - 0.09, LIP_Z + 0.01],
      [0.13, LIP - 0.04, LIP_Z - 0.02],
    ],
    [0.016, 0.02, 0.016],
    satin(INK),
    { rad: 10 },
  );
/* Un ojo que parpadea */
const eye = (s) => {
  const o = ball(0.045, satin(INK, 0.18), s * 0.185, 0.66, 0.515, [1, 1.25, 0.6], 20);
  o.userData.blinks = true;
  return o;
};
const lid = (s) =>
  limb(
    [
      [s * 0.11, 0.665, 0.545],
      [s * 0.185, 0.635, 0.545],
      [s * 0.26, 0.665, 0.51],
    ],
    [0.012, 0.016, 0.012],
    satin(INK, 0.3),
    { rad: 8, seg: 14 },
  );

/* ---------- Camisa ---------- */

/* Cuánto se abre el saco, del ruedo al cuello */
const OPENING = [
  [0.5, 0.34],
  [1.18, 0.05],
  [1.32, 0.05],
  [2.05, 0.62],
  [2.4, 0.9],
];
const gap = (y) => {
  for (let i = 1; i < OPENING.length; i++) {
    const [y0, a] = OPENING[i - 1],
      [y1, b] = OPENING[i];
    if (y > y1) continue;
    const t = (y - y0) / (y1 - y0);
    return mix(a, b, t * t * (3 - 2 * t));
  }
  return 0.9;
};
function pocket(an, y, w, m) {
  const o = limb(
      [
        [-w / 2, 0, 0],
        [0, 0.005, 0.012],
        [w / 2, 0, 0],
      ],
      [0.05, 0.052, 0.05],
      m,
      { flat: [1, 1, 0.45], rad: 14, seg: 20 },
    ),
    q = onBody(an, y, 0.11);
  o.position.copy(q);
  o.rotation.y = Math.atan2(q.x, (q.z - BACK) / DEEP);
  return o;
}
/* Media tela del saco: se cose por la espalda, y por ahí se abre cuando explota */
function halfJacket(c, s) {
  const m = satin(c),
    U = 48,
    W = 40,
    y0 = 0.47,
    y1 = 2.2,
    p = [],
    idx = [];
  const from = (a) => (s < 0 ? Math.PI : a),
    to = (a) => (s > 0 ? Math.PI : Math.PI * 2 - a);
  const flare = (y) => 0.07 + 0.05 * Math.max(0, 1 - (y - y0) / 0.5);
  for (let j = 0; j <= W; j++) {
    const y = mix(y0, y1, j / W),
      a = gap(y);
    for (let i = 0; i <= U; i++) {
      const q = onBody(mix(from(a), to(a), i / U), Math.max(0.56, y), flare(y));
      p.push(q.x, y, q.z);
    }
  }
  for (let j = 0; j < W; j++)
    for (let i = 0; i < U; i++) {
      const a = j * (U + 1) + i,
        b = a + U + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  cloth.setIndex(idx);
  cloth.computeVertexNormals();
  const line = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const edge = line(14, (t) => {
    const y = mix(y0, y1, t),
      q = onBody(s * gap(y), Math.max(0.56, y), flare(y));
    return [q.x, y, q.z];
  });
  const hem = line(40, (t) => {
    const a = gap(y0),
      q = onBody(mix(from(a), to(a), t), 0.56, 0.12);
    return [q.x, y0, q.z];
  });
  const neck = line(16, (t) => {
    const q = onBody(mix(from(0.72), to(0.72), t), 2.18, 0.05);
    return [q.x, q.y + 0.03, q.z];
  });
  const fold = [
    [1.36, 0.04],
    [1.62, 0.13],
    [1.88, 0.2],
    [2.08, 0.16],
    [2.2, 0.06],
  ].map(([y, o]) => {
    const q = onBody(s * (gap(y) + o), y, 0.105);
    return [q.x, q.y, q.z];
  });
  const seam = [0.03, 0.032, 0.03];
  return [
    part(cloth, satin(c, 0.42, 0, "two")),
    limb(edge, seam, m, { rad: 12, seg: 60 }),
    limb(hem, seam, m, { rad: 12, seg: 50 }),
    limb(neck, [0.08, 0.1, 0.1, 0.1, 0.08], m),
    limb(fold, [0.03, 0.12, 0.19, 0.17, 0.1], m, { flat: [1, 1, 0.3], rad: 28 }),
    pocket(s * 1.02, 0.92, 0.36, m),
    ...(s > 0 ? [pocket(0.72, 1.66, 0.26, m)] : []),
  ];
}
/* La manga larga, del hombro al guante. Sirve para cualquier camisa */
export const sleeve = (m, s) =>
  limb(
    [
      [s * 0.52, 2.0, BACK],
      [s * 0.88, 1.72, BACK + 0.06],
      [s * 1.08, 1.3, BACK + 0.28],
      [s * 1.02, 0.97, 0.2],
      [s * 0.84, 0.9, 0.52],
    ],
    [0.16, 0.25, 0.23, 0.215, 0.23],
    m,
  );

/* ---------- Zapatos ---------- */
function sneaker(s) {
  const g = new THREE.Group(),
    up = satin(BONE, 0.45),
    sole = satin(WHITE, 0.6);
  g.add(
    limb(
      [
        [0, 0.02, -0.12],
        [0, 0.0, 0.08],
        [0, -0.02, 0.3],
      ],
      [0.17, 0.2, 0.17],
      up,
      { flat: [1, 0.85, 1], rad: 28 },
    ),
    limb(
      [
        [0, -0.13, -0.17],
        [0, -0.14, 0.08],
        [0, -0.14, 0.36],
      ],
      [0.17, 0.2, 0.185],
      sole,
      { flat: [1, 0.36, 1], rad: 28 },
    ),
    ...[0.06, 0.14, 0.22].map((z) =>
      limb(
        [
          [-0.09, 0.135, z],
          [0, 0.16, z + 0.01],
          [0.09, 0.135, z],
        ],
        [0.013, 0.013, 0.013],
        satin(RED),
        { rad: 8, seg: 12 },
      ),
    ),
  );
  // apoyado en el talón, con la punta hacia arriba y hacia afuera
  g.rotation.set(-1.05, s * 0.42, 0, "YXZ");
  g.position.set(s * 0.91, 0.27, 1.64);
  return g;
}

/* ---------- Accesorios ---------- */

/* La vuelta de un collar: cuelga adelante y sube por la nuca */
const necklace = () =>
  new THREE.CatmullRomCurve3(
    Array.from({ length: 72 }, (_, i) => {
      const a = (i / 72) * Math.PI * 2,
        c = 0.5 + 0.5 * Math.cos(a),
        k = 1 - 0.32 * c;
      return onBody(i > 36 ? -(Math.PI * 2 - a) * k : a * k, 2.16 - 0.52 * c ** 1.6, 0.17);
    }),
    true,
  );
function firecrackers() {
  const path = necklace(),
    n = 34,
    o = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.03, 0.09, 4, 12), satin("#ffffff", 0.35, 0, "lines"), n),
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const p = path.getPointAt((i + 0.5) / n),
      out = V(p.x, 0, p.z - BACK).normalize();
    m.compose(
      p
        .clone()
        .addScaledVector(out, 0.03)
        .add(V(0, -0.055, 0)),
      q.setFromAxisAngle(out, (i % 2 ? 1 : -1) * 0.32),
      V(1, 1, 1),
    );
    o.setMatrixAt(i, m);
    o.setColorAt(i, new THREE.Color(i % 3 ? "#e8b85a" : "#c8473a"));
  }
  o.castShadow = true;
  return [part(new THREE.TubeGeometry(path, 200, 0.011, 6, true), gold()), o];
}
/* Pólvora asomada en las bolsas */
const pocketRockets = () =>
  [
    [0.68, 1.42, "romanCandle", RED, -0.12, 0.62],
    [0.8, 1.4, "romanCandle", "#d6a64c", 0.12, 0.6],
    [-1.02, 0.62, "rocket", RED, 0.16, 0.72],
  ].map(([an, y, type, c, tilt, size]) => {
    const g = new THREE.Group().add(...POWDER[type].piece(c));
    g.position.copy(onBody(an, y, 0.07));
    g.rotation.z = tilt;
    g.scale.setScalar(size);
    return g;
  });

/* El cartel, de cartón y escrito a mano en rojo y azul */
export function sign(text) {
  const c = document.createElement("canvas"),
    W = 768,
    H = 480;
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#d9c192";
  g.fillRect(0, 0, W, H);
  const words = text.split(" "),
    lines = [];
  for (const w of words) {
    const l = lines[lines.length - 1];
    if (l && (l + " " + w).length <= 9) lines[lines.length - 1] = l + " " + w;
    else lines.push(w);
  }
  let f = Math.min(210, 360 / lines.length);
  const set = () => (g.font = `${f}px "Permanent Marker", "Marker Felt", sans-serif`);
  set();
  while (Math.max(...lines.map((l) => g.measureText(l).width)) > W * 0.66) {
    f -= 4;
    set();
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  lines.forEach((l, i) => {
    g.save();
    g.translate(W / 2, H / 2 + (i - (lines.length - 1) / 2) * f * 0.98 + f * 0.04);
    g.rotate(i % 2 ? 0.015 : -0.025);
    g.fillStyle = i % 2 ? "#1f3d7a" : "#9c1f1b";
    g.fillText(l, 0, 0);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const w = 1.3,
    h = 0.82,
    k = 0.06,
    s = new THREE.Shape();
  s.moveTo(-w / 2 + k, -h / 2);
  s.lineTo(w / 2 - k, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + k);
  s.lineTo(w / 2, h / 2 - k);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - k, h / 2);
  s.lineTo(-w / 2 + k, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - k);
  s.lineTo(-w / 2, -h / 2 + k);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + k, -h / 2);
  const b = new THREE.ExtrudeGeometry(s, {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 4,
      curveSegments: 10,
    }),
    a = new THREE.ShapeGeometry(s, 10),
    uv = a.attributes.uv,
    p = a.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  const face = part(a, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0, 0.0435),
    o = new THREE.Group();
  face.castShadow = false;
  face.userData.plain = 1;
  face.userData.map = t;
  o.add(part(b, satin("#cdb285", 0.6)), face);
  o.position.set(0, 1.06, 0.64);
  o.rotation.set(-0.3, 0, 0.03);
  return o;
}

/* El sombrero de palma: el ala se dobla sola, como la de uno usado */
function strawHat(c) {
  const g = turned(
      [
        [0.0, -0.04],
        [0.52, -0.04],
        [0.8, -0.1],
        [1.0, -0.2],
        [1.08, -0.27],
        [1.1, -0.25],
        [1.02, -0.13],
        [0.82, -0.01],
        [0.64, 0.05],
        [0.585, 0.12],
        [0.56, 0.3],
        [0.47, 0.46],
        [0.28, 0.5],
        [0.12, 0.45],
        [0.0, 0.44],
      ],
      satin(c, 0.5),
      96,
    ),
    p = g.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      q = Math.hypot(x, z),
      a = Math.atan2(x, z),
      w = Math.max(0, (q - 0.6) / 0.5);
    p.setY(i, p.getY(i) + w * w * (0.13 * Math.cos(a) + 0.07 * Math.cos(2 * a + 0.5) + 0.03 * Math.sin(3 * a)));
  }
  g.geometry.computeVertexNormals();
  return [
    g,
    turned(
      [
        [0.578, 0.09],
        [0.6, 0.11],
        [0.588, 0.19],
        [0.565, 0.21],
      ],
      satin(RED),
    ),
  ];
}

/* ---------- Piezas ----------
   nombre en inglés: ["Nombre que lee la gente", (color) => [formas]] */
export const PIECES = {
  face: {
    title: "Cara",
    op: {
      calm: ["Sereno", () => [...both((s) => [eye(s)]), ...brows(), mouth()]],
      asleep: ["Dormido", () => [...both((s) => [lid(s)]), ...brows(-0.03), mouth()]],
    },
  },
  hair: {
    title: "Barba y bigote",
    op: {
      none: ["Sin nada", () => []],
      beard: [
        "Barba",
        () => [
          limb(
            [
              [0, LIP + 0.1, LIP_Z - 0.3],
              [0, LIP - 0.16, LIP_Z - 0.18],
              [0, LIP - 0.42, LIP_Z - 0.06],
              [0, LIP - 0.66, LIP_Z],
            ],
            [0.42, 0.5, 0.38, 0.05],
            satin(WHITE, 0.52),
            { flat: [1, 1, 0.6], rad: 40 },
          ),
          ...both((s) => [
            limb(
              [
                [0, LIP + 0.03, LIP_Z + 0.06],
                [s * 0.17, LIP + 0.02, LIP_Z + 0.1],
                [s * 0.34, LIP - 0.05, LIP_Z + 0.01],
                [s * 0.47, LIP - 0.02, LIP_Z - 0.1],
              ],
              [0.075, 0.125, 0.1, 0.02],
              satin(WHITE, 0.45),
            ),
          ]),
        ],
      ],
      mustache: [
        "Bigote",
        () =>
          both((s) => [
            limb(
              [
                [0, LIP, LIP_Z + 0.03],
                [s * 0.2, LIP - 0.02, LIP_Z + 0.06],
                [s * 0.42, LIP - 0.1, LIP_Z - 0.05],
                [s * 0.62, LIP - 0.06, LIP_Z - 0.24],
                [s * 0.72, LIP + 0.06, LIP_Z - 0.36],
              ],
              [0.09, 0.165, 0.145, 0.085, 0.02],
              satin(WHITE, 0.5),
            ),
          ]),
      ],
      longMustache: [
        "Bigote largo",
        () =>
          both((s) => [
            limb(
              [
                [0, LIP + 0.02, LIP_Z + 0.02],
                [s * 0.18, LIP, LIP_Z + 0.07],
                [s * 0.36, LIP - 0.14, LIP_Z],
                [s * 0.42, LIP - 0.38, LIP_Z - 0.02],
                [s * 0.4, LIP - 0.62, LIP_Z + 0.06],
              ],
              [0.08, 0.155, 0.135, 0.09, 0.02],
              satin(WHITE, 0.5),
            ),
          ]),
      ],
    },
  },
  hat: {
    title: "Sombrero",
    op: {
      // sin sombrero se le ve la paja
      none: ["Sin nada", () => []],
      cap: [
        "Gorra",
        (c) => [
          turned(
            [
              [0, -0.07],
              [0.5, -0.07],
              [0.575, -0.04],
              [0.59, 0.06],
              [0.55, 0.26],
              [0.4, 0.41],
              [0.18, 0.48],
              [0, 0.49],
            ],
            satin(c),
          ),
          ball(0.04, satin(c), 0, 0.49, 0, [1, 0.6, 1], 18),
          limb(
            [
              [-0.42, -0.04, 0.36],
              [-0.27, -0.02, 0.78],
              [0, -0.008, 0.92],
              [0.27, -0.02, 0.78],
              [0.42, -0.04, 0.36],
            ],
            [0.1, 0.22, 0.28, 0.22, 0.1],
            satin(c),
            { flat: [1, 0.15, 1] },
          ),
        ],
      ],
      strawHat: ["Sombrero", strawHat],
      partyHat: [
        "De fiesta",
        (c) => [
          turned(
            [
              [0, 0.09],
              [0.43, 0.09],
              [0.46, 0.13],
              [0.42, 0.23],
              [0.06, 1.06],
              [0, 1.09],
            ],
            satin(c),
          ),
          ball(0.085, gold(), 0, 1.11, 0),
          ...[0.24, 0.5, 0.72].map((y) => {
            const o = part(new THREE.TorusGeometry(0.424 - (y - 0.12) * 0.434, 0.011, 8, 64), gold(), 0, y + 0.11, 0);
            o.rotation.x = Math.PI / 2;
            return o;
          }),
        ],
      ],
    },
  },
  shirt: {
    title: "Camisa",
    op: {
      jacket: [
        "Saco",
        (c) => both((s) => [...chunk("cloth", s, halfJacket(c, s)), ...chunk("sleeve", s, [sleeve(satin(c), s)])]),
      ],
    },
  },
  pants: {
    title: "Pantalón",
    op: {
      solid: [
        "De tela",
        (c) =>
          both((s) =>
            chunk("leg", s, [
              limb(
                [
                  [s * 0.38, 0.72, BACK + 0.2],
                  [s * 0.5, 0.74, 0.25],
                  [s * 0.62, 0.5, 0.82],
                  [s * 0.76, 0.25, 1.22],
                  [s * 0.86, 0.21, 1.52],
                ],
                [0.24, 0.27, 0.25, 0.225, 0.25],
                satin(c, 0.45),
                { seg: 64 },
              ),
            ]),
          ),
      ],
    },
  },
  shoes: {
    title: "Zapatos",
    op: {
      sneakers: ["Tenis", () => both((s) => chunk("shoe", s, [sneaker(s)]))],
    },
  },
  props: {
    title: "Accesorios",
    op: {
      glasses: [
        "Lentes",
        () =>
          onHead(
            chunk("glasses", "", [
              ...both((s) => [
                part(new THREE.TorusGeometry(0.145, 0.0115, 10, 48), gold(), s * 0.185, 0.66, 0.6),
                limb(
                  [
                    [s * 0.325, 0.68, 0.58],
                    [s * 0.5, 0.7, 0.36],
                    [s * 0.57, 0.69, 0.04],
                  ],
                  [0.01, 0.01, 0.01],
                  gold(),
                  { rad: 8, seg: 20 },
                ),
              ]),
              limb(
                [
                  [-0.045, 0.68, 0.605],
                  [0, 0.705, 0.625],
                  [0.045, 0.68, 0.605],
                ],
                [0.01, 0.01, 0.01],
                gold(),
                { rad: 8, seg: 12 },
              ),
            ]),
          ),
      ],
      firecrackers: ["Triquitracas", firecrackers],
      scarf: [
        "Bufanda",
        () => {
          const m = satin("#c39a4a", 0.6);
          return [
            limb(
              Array.from({ length: 25 }, (_, i) => {
                const a = -0.25 + (i / 24) * 6.6,
                  q = onBody(a, 2.2, 0.13);
                return [q.x, 2.22 + 0.05 * Math.sin(a * 2), q.z];
              }),
              [0.1, 0.15, 0.15, 0.15, 0.1],
              m,
              { seg: 90 },
            ),
            limb(
              [
                [0.2, 2.12, 0.02],
                [0.27, 1.85, 0.24],
                [0.3, 1.55, 0.4],
              ],
              [0.1, 0.13, 0.15],
              m,
              { flat: [1, 1, 0.4] },
            ),
          ];
        },
      ],
      pocketRockets: ["Cohetes", pocketRockets],
    },
  },
};
/* Arma una pieza. Si el nombre no existe, pone la primera de esa parte que no sea "none" */
export function build(partName, piece, color = "jade") {
  const { op } = PIECES[partName];
  const [, make] = op[piece] || Object.entries(op).find(([k]) => k !== "none")[1];
  return make(color);
}

/* ---------- Lo que nadie escoge: el cuerpo de tela, la cabeza y los guantes ---------- */
export function torso() {
  const cloth = turned(BODY, satin(BONE, 0.55));
  cloth.scale.z = DEEP;
  cloth.position.z = BACK;
  const button = (an, y, r, lift) => {
    const q = onBody(an, y, lift);
    return ball(r, gold(), q.x, q.y, q.z, [1, 1, 0.55], 16);
  };
  return [
    cloth,
    button(0, 2.0, 0.026, 0.004),
    button(0, 1.82, 0.026, 0.004),
    button(0, 1.64, 0.026, 0.004),
    button(0.07, 1.25, 0.05, 0.12),
  ];
}
export function head() {
  const skin = satin("#cf9a72", 0.5),
    hair = satin(WHITE, 0.52);
  return [
    ball(0.56, skin, 0, 0.58, 0, [1, 1.2, 1], 64),
    ball(0.115, satin("#bf7a5c", 0.42), 0, 0.5, 0.6, [0.95, 1.12, 1]),
    ...both((s) => [
      ball(0.12, skin, s * 0.555, 0.58, 0, [0.55, 1, 0.8], 24),
      ball(0.17, hair, s * 0.5, 0.74, -0.14, [0.7, 1, 1.2], 24),
      ball(0.17, hair, s * 0.52, 0.5, -0.2, [0.7, 1.1, 1.1], 24),
    ]),
  ];
}
/* Guantes blancos y rellenos, que agarran el cartel. La paja se sale por el puño */
export function gloves() {
  const m = satin(WHITE, 0.6);
  return both((s) => {
    const g = new THREE.Group(),
      cuff = straw(0.3, 10);
    g.add(
      ball(0.15, m, 0, 0, 0, [1, 0.9, 1.05]),
      ...[-0.085, 0, 0.085].map((x) =>
        limb(
          [
            [x, 0, 0.08],
            [x * 1.25, 0.05, 0.2],
            [x * 1.3, 0, 0.28],
          ],
          [0.06, 0.066, 0.06],
          m,
          { rad: 16, seg: 20 },
        ),
      ),
      limb(
        [
          [-s * 0.1, 0.06, 0.02],
          [-s * 0.17, 0.13, 0.08],
          [-s * 0.16, 0.17, 0.16],
        ],
        [0.055, 0.06, 0.055],
        m,
        { rad: 16, seg: 20 },
      ),
    );
    g.position.set(s * 0.74, 0.86, 0.74);
    g.rotation.set(0.35, -s * 0.75, s * 0.16);
    cuff.scale.setScalar(0.7);
    cuff.position.set(s * 0.8, 0.9, 0.58);
    cuff.rotation.set(1.1, 0, s * 0.4);
    return chunk("glove", s, [g, cuff]);
  });
}
/* La paja que se ve en la punta de una manga o de una pierna cuando explota */
export function stuffing(kind, s) {
  const o = kind === "sleeve" ? straw(0.34, 12) : straw(0.36, 14);
  o.position.set(
    s * (kind === "sleeve" ? 0.5 : 0.38),
    kind === "sleeve" ? 2 : 0.72,
    BACK + (kind === "sleeve" ? 0 : 0.2),
  );
  if (kind === "leg") o.rotation.x = -1.4;
  return o;
}
/* Por dónde cuelga la primera carga cerrada: de un lado al otro, por la nuca */
export const DRAPE = new THREE.CatmullRomCurve3(
  [
    [-0.5, 1.42],
    [-0.52, 1.72],
    [-0.62, 2.0],
    [-1.0, 2.17],
    [-2.0, 2.22],
    [3.1416, 2.22],
    [2.0, 2.22],
    [1.0, 2.17],
    [0.62, 2.0],
    [0.52, 1.72],
    [0.5, 1.42],
  ].map(([a, y]) => onBody(a, y, 0.19)),
);
