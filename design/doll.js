/* Quemá el Viejo · the 3D doll. Everything is built in code: no models or images to download. A new piece is a function that returns a list of meshes. */
import * as THREE from "three";

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const DYES = {
  powder: "#d8322c",
  mango: "#f2a62b",
  pink: "#ee7f90",
  teal: "#2b9a94",
  indigo: "#3d56b0",
  leaf: "#5f8f3e",
  white: "#f6eddc",
  ink: "#2b2130",
  burlap: "#dcb47c",
  straw: "#e2b95c",
  wood: "#7a4128",
  gray: "#a8a29c",
  cardboard: "#c99a63",
};
export const CLOTH_COLORS = ["powder", "mango", "pink", "teal", "indigo", "leaf", "white", "ink"];

/* ---------- Canvas-painted textures ---------- */
const _tex = {};
function paintTexture(key, n, render, color = true) {
  if (_tex[key]) return _tex[key];
  const cv = document.createElement("canvas");
  cv.width = cv.height = n;
  render(cv.getContext("2d"), n);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  _tex[key] = t;
  return t;
}
export const rand = (n) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
function weave(g, n, step, f) {
  // weave: one thread over, one under
  for (let y = 0, i = 0; y < n; y += step, i++)
    for (let x = 0, j = 0; x < n; x += step, j++) {
      const h = (i + j) % 2,
        k = rand(i * 71 + j) * 0.16;
      g.fillStyle = h ? `rgba(255,240,210,${f * (0.55 + k)})` : `rgba(60,25,20,${f * (0.5 + k)})`;
      h ? g.fillRect(x, y + step * 0.15, step, step * 0.55) : g.fillRect(x + step * 0.15, y, step * 0.55, step);
    }
}
const T = {
  burlapTex: () =>
    paintTexture("burlapTex", 512, (g, n) => {
      g.fillStyle = DYES.burlap;
      g.fillRect(0, 0, n, n);
      weave(g, n, 16, 0.42);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = `rgba(120,70,30,${rand(i) * 0.16})`;
        g.fillRect(rand(i + 9) * n, rand(i + 40) * n, 40 + rand(i) * 90, 5);
      }
    }),
  burlapBump: () =>
    paintTexture(
      "burlapBump",
      512,
      (g, n) => {
        g.fillStyle = "#808080";
        g.fillRect(0, 0, n, n);
        weave(g, n, 16, 0.9);
      },
      false,
    ),
  clothBump: () =>
    paintTexture(
      "clothBump",
      256,
      (g, n) => {
        g.fillStyle = "#808080";
        g.fillRect(0, 0, n, n);
        weave(g, n, 8, 0.5);
      },
      false,
    ),
  cloth: (type, color) =>
    paintTexture("t" + type + color, 512, (g, n) => {
      const isLight = color === "white",
        B = isLight ? "#d8322c" : "#fbf3e4";
      g.fillStyle = DYES[color];
      g.fillRect(0, 0, n, n);
      if (type === "stripes") {
        g.fillStyle = B;
        g.fillRect(0, 0, n * 0.22, n);
        g.fillRect(n * 0.5, 0, n * 0.22, n);
      }
      if (type === "pajama") {
        g.fillStyle = B;
        g.globalAlpha = 0.85;
        for (let i = 0; i < 5; i++) g.fillRect(0, (i * n) / 5, n, n * 0.045);
      }
      if (type === "plaid") {
        g.fillStyle = "rgba(35,15,35,.38)";
        for (const a of [0, 0.5]) {
          g.fillRect(a * n, 0, n * 0.2, n);
          g.fillRect(0, a * n, n, n * 0.2);
        }
        g.fillStyle = B;
        g.globalAlpha = 0.75;
        for (const a of [0.33, 0.83]) {
          g.fillRect(a * n, 0, n * 0.035, n);
          g.fillRect(0, a * n, n, n * 0.035);
        }
      }
      if (type === "floral")
        for (let i = 0; i < 9; i++) {
          const x = (((i % 3) + 0.5 + (Math.floor(i / 3) % 2 ? 0.22 : -0.1)) * n) / 3,
            y = ((Math.floor(i / 3) + 0.5) * n) / 3,
            r = 28 + rand(i) * 16;
          g.fillStyle = B;
          for (let p = 0; p < 5; p++) {
            g.beginPath();
            g.arc(x + Math.cos(p * 1.257 + i) * r, y + Math.sin(p * 1.257 + i) * r, r * 0.72, 0, 7);
            g.fill();
          }
          g.fillStyle = DYES.mango;
          g.beginPath();
          g.arc(x, y, r * 0.55, 0, 7);
          g.fill();
        }
      if (type === "dots") {
        g.fillStyle = B;
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            g.beginPath();
            g.arc(((i + 0.5 + (j % 2) * 0.5) * n) / 8, ((j + 0.5) * n) / 8, 13, 0, 7);
            g.fill();
          }
      }
      g.globalAlpha = 1;
      weave(g, n, 8, isLight ? 0.1 : 0.14);
    }),
  palm: () =>
    paintTexture("palm", 512, (g, n) => {
      g.fillStyle = "#e6c47a";
      g.fillRect(0, 0, n, n);
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          g.save();
          g.translate(((x + 0.5) * n) / 16, ((y + 0.5) * n) / 16);
          g.rotate((x + y) % 2 ? 0.78 : -0.78);
          g.fillStyle = `rgba(${rand(x * 7 + y) > 0.5 ? "255,236,170" : "150,95,40"},.4)`;
          g.fillRect(-19, -8, 38, 16);
          g.strokeStyle = "rgba(95,55,20,.4)";
          g.lineWidth = 1.5;
          g.strokeRect(-19, -8, 38, 16);
          g.restore();
        }
    }),
  cane: () =>
    paintTexture("cane", 256, (g, n) => {
      g.clearRect(0, 0, n, n);
      g.lineCap = "butt";
      const L = (a, b, c, d, w, k) => {
        g.strokeStyle = k;
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c, d);
        g.stroke();
      };
      for (let i = -4; i < 8; i++) {
        L(i * 64, 0, i * 64 + n, n, 13, "#b98a45");
        L(i * 64 + n, 0, i * 64, n, 13, "#cfa35a");
      }
      for (let i = 0; i < 4; i++) {
        L(0, i * 64 + 32, n, i * 64 + 32, 15, "#e8c98a");
        L(i * 64 + 32, 0, i * 64 + 32, n, 15, "#dfbb77");
      }
    }),
  wood: () =>
    paintTexture("wood", 256, (g, n) => {
      g.fillStyle = DYES.wood;
      g.fillRect(0, 0, n, n);
      for (let i = 0; i < 90; i++) {
        g.strokeStyle = `rgba(${rand(i) > 0.5 ? "40,12,8" : "205,130,80"},${0.1 + rand(i + 5) * 0.18})`;
        g.lineWidth = 1 + rand(i + 2) * 3;
        const y = rand(i + 30) * n;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(n * 0.3, y + 8, n * 0.6, y - 8, n, y);
        g.stroke();
      }
    }),
  paver: () =>
    paintTexture("paver", 1024, (g, n) => {
      g.fillStyle = "#3c2f33";
      g.fillRect(0, 0, n, n);
      const a = 58,
        h = a * Math.sqrt(3); // hexagonal paver
      for (let i = -1; i < 14; i++)
        for (let j = -1; j < 12; j++) {
          const x = i * a * 1.5,
            y = j * h + (i % 2 ? h / 2 : 0),
            k = rand(i * 13 + j * 7);
          g.beginPath();
          for (let p = 0; p < 6; p++)
            g.lineTo(x + Math.cos((p * Math.PI) / 3) * (a - 5), y + Math.sin((p * Math.PI) / 3) * (a - 5));
          g.closePath();
          g.fillStyle = ["#a4877a", "#94786f", "#b1927f", "#9a7f78", "#a98a74"][Math.floor(k * 5)];
          g.fill();
          g.strokeStyle = "rgba(255,235,210,.2)";
          g.lineWidth = 4;
          g.stroke();
        }
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = `rgba(${rand(i) > 0.5 ? "255,240,220" : "40,20,25"},.13)`;
        g.fillRect(rand(i + 1) * n, rand(i + 77) * n, 4, 4);
      }
    }),
  smoke: () =>
    paintTexture("smoke", 128, (g, n) => {
      const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      r.addColorStop(0, "rgba(255,255,255,.75)");
      r.addColorStop(0.5, "rgba(255,255,255,.3)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, n, n);
    }),
  firework: (a, b) =>
    paintTexture("p" + a + b, 128, (g, n) => {
      g.fillStyle = DYES[a];
      g.fillRect(0, 0, n, n);
      g.fillStyle = DYES[b];
      g.fillRect(0, 16, n, 16);
      g.fillRect(0, 42, n, 8);
      g.fillRect(0, 100, n, 14);
    }),
};
const _mat = {};
const mat = (key, f) => (_mat[key] ||= f());
export const M = {
  burlapTex: () =>
    mat(
      "burlapTex",
      () =>
        new THREE.MeshStandardMaterial({
          map: T.burlapTex(),
          bumpMap: T.burlapBump(),
          bumpScale: 2.2,
          roughness: 0.95,
        }),
    ),
  cloth: (t, k) =>
    mat(
      "t" + t + k,
      () =>
        new THREE.MeshStandardMaterial({ map: T.cloth(t, k), bumpMap: T.clothBump(), bumpScale: 0.9, roughness: 0.88 }),
    ),
  solid: (k, r = 0.7) => mat("l" + k + r, () => new THREE.MeshStandardMaterial({ color: DYES[k] || k, roughness: r })),
  straw: () => mat("straw", () => new THREE.MeshStandardMaterial({ color: DYES.straw, roughness: 0.8 })),
  palm: () =>
    mat(
      "palm",
      () =>
        new THREE.MeshStandardMaterial({
          map: T.palm(),
          bumpMap: T.palm(),
          bumpScale: 1.4,
          roughness: 0.85,
          side: THREE.DoubleSide,
        }),
    ),
  wood: () => mat("wood", () => new THREE.MeshStandardMaterial({ map: T.wood(), roughness: 0.48 })),
  cane: () =>
    mat(
      "cane",
      () => new THREE.MeshStandardMaterial({ map: T.cane(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 }),
    ),
  light: (k) => mat("z" + k, () => new THREE.MeshBasicMaterial({ color: k })),
};

/* ---------- Stuffed, hand-sewn shapes ---------- */
const lumps = (x, y, z) =>
  Math.sin(x * 5.1 + y * 3.3) * 0.5 + Math.sin(y * 7.7 - z * 4.1 + 1.3) * 0.3 + Math.sin(z * 9.2 + x * 6.1 + 2.1) * 0.2;
function mesh(g, m, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
}
function weldSeam(g, row) {
  // merge normals along the seam so it does not show
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i + row - 1 < n.count; i += row) {
    const a = V3().fromBufferAttribute(n, i),
      b = V3().fromBufferAttribute(n, i + row - 1);
    a.add(b).normalize();
    n.setXYZ(i, a.x, a.y, a.z);
    n.setXYZ(i + row - 1, a.x, a.y, a.z);
  }
  return g;
}
const sampleRadius = (r, t) => {
  const x = t * (r.length - 1),
    i = Math.min(r.length - 2, Math.floor(x)),
    f = x - i,
    s = f * f * (3 - 2 * f);
  return r[i] + (r[i + 1] - r[i]) * s;
};
function stuffedTube(pts, radii, m, o = {}) {
  // tube with variable thickness: arms, legs, mustaches, threads
  const seg = o.seg || 36,
    rad = o.rad || 20,
    c = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))),
    g = new THREE.TubeGeometry(c, seg, 1, rad, false),
    p = g.attributes.position,
    uv = g.attributes.uv,
    L = c.getLength(),
    R = Math.max(...radii),
    v = V3();
  for (let i = 0; i <= seg; i++) {
    const P = c.getPointAt(i / seg),
      r = sampleRadius(radii, i / seg);
    for (let j = 0; j <= rad; j++) {
      const k = i * (rad + 1) + j;
      v.fromBufferAttribute(p, k).sub(P);
      const q = r * (1 + (o.wrinkle ?? 0.03) * lumps(P.x * 2 + v.x, P.y * 2 + v.y, P.z * 2 + v.z));
      v.multiplyScalar(q);
      if (o.flatten) v.multiply(V3(...o.flatten));
      v.add(P);
      p.setXYZ(k, v.x, v.y, v.z);
      uv.setXY(
        k,
        uv.getX(k) * L * (o.typeScale || 1),
        uv.getY(k) * Math.max(1, Math.round(6.28 * R * (o.typeScale || 1))),
      );
    }
  }
  return mesh(weldSeam(g, rad + 1), m);
}
export function stuffedBall(rx, ry, rz, m, x, y, z, o = {}) {
  // lumpy sphere
  const g = new THREE.SphereGeometry(1, o.w || 40, o.h || 28, 0, Math.PI * 2, o.t0 || 0, o.t1 || Math.PI),
    p = g.attributes.position,
    uv = g.attributes.uv;
  g.rotateY(Math.PI / 2);
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      b = p.getY(i),
      c = p.getZ(i),
      k = 1 + (o.wrinkle ?? 0.03) * lumps(a * 1.6, b * 1.6, c * 1.6);
    p.setXYZ(i, a * rx * k, b * ry * k, c * rz * k);
    uv.setXY(
      i,
      uv.getX(i) * Math.max(1, Math.round(6.28 * rx * (o.typeScale || 1))),
      uv.getY(i) * 3.14 * ry * (o.typeScale || 1),
    );
  }
  return mesh(weldSeam(g, (o.w || 40) + 1), m, x, y, z);
}
const cylinder = (r1, r2, h, m, x, y, z, n = 20) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), m, x, y, z);
const thread = (pts, r, m) => stuffedTube(pts, [r, r], m, { seg: Math.max(10, pts.length * 7), rad: 8, wrinkle: 0 });
export function lathe(profile, m, x, y, z, n = 40, rep) {
  const g = new THREE.LatheGeometry(
    profile.map((p) => new THREE.Vector2(p[0], p[1])),
    n,
  );
  if (rep) {
    const u = g.attributes.uv.array;
    for (let i = 0; i < u.length; i++) u[i] *= rep[i % 2];
  }
  return mesh(g, m, x, y, z);
}
export function strawBunch(cx, cy, cz, dir, n, length, spread) {
  // loose straw
  const g = new THREE.CylinderGeometry(0.012, 0.02, 1, 5);
  g.translate(0, 0.5, 0);
  const o = new THREE.InstancedMesh(g, M.straw(), n),
    q = new THREE.Quaternion(),
    e = V3();
  for (let i = 0; i < n; i++) {
    e.set(
      dir[0] + (rand(i) - 0.5) * spread,
      dir[1] + (rand(i + 31) - 0.5) * spread,
      dir[2] + (rand(i + 67) - 0.5) * spread,
    ).normalize();
    q.setFromUnitVectors(V3(0, 1, 0), e);
    o.setMatrixAt(
      i,
      new THREE.Matrix4().compose(
        V3((rand(i + 5) - 0.5) * 0.13, (rand(i + 6) - 0.5) * 0.13, (rand(i + 8) - 0.5) * 0.13),
        q,
        V3(1.2, length * (0.65 + rand(i + 12) * 0.5), 1.2),
      ),
    );
  }
  o.position.set(cx, cy, cz);
  o.castShadow = true;
  return o;
}

/* ---------- Base measurements: new pieces attach to these points ---------- */
const HEAD = { x: 0, y: 3.5, z: -0.32, rx: 0.68, ry: 0.73, rz: 0.64 };
const TORSO = { y0: 1.18, y1: 2.95, z: -0.34, r: [0.12, 0.6, 0.74, 0.74, 0.66, 0.5, 0.2] };
const onFace = (x, y, f = 0) => [
  HEAD.x + x,
  HEAD.y + y,
  HEAD.z + HEAD.rz * Math.sqrt(Math.max(0, 1 - (x / HEAD.rx) ** 2 - (y / HEAD.ry) ** 2)) + f,
];
const onChest = (x, y, f = 0.02) => {
  const r = sampleRadius(TORSO.r, (y - TORSO.y0) / (TORSO.y1 - TORSO.y0));
  return [x, y, TORSO.z + Math.sqrt(Math.max(0, r * r - x * x)) + f];
};
const bothSides = (f) => [...f(-1), ...f(1)];

function button3d(x, y, r = 0.105) {
  const p = onFace(x, y, 0.015),
    g = new THREE.Group(),
    n = M.solid("ink", 0.25);
  const d = cylinder(r, r, 0.06, n, 0, 0, 0, 28);
  d.rotation.x = Math.PI / 2;
  const rim3d = mesh(new THREE.TorusGeometry(r * 0.88, r * 0.17, 10, 28), n, 0, 0, 0.03);
  g.add(d, rim3d);
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const h = cylinder(0.014, 0.014, 0.02, M.solid("burlap"), a * 0.03, b * 0.03, 0.028, 8);
    h.rotation.x = Math.PI / 2;
    g.add(h);
  }
  g.position.set(...p);
  g.lookAt(p[0] * 2.2, p[1] + y * 0.8, p[2] + 2.2);
  return g;
}
const eyebrow = (a, r = 0.034) =>
  stuffedTube(
    a.map(([x, y]) => onFace(x, y, 0.02)),
    [0.012, r, r, 0.012],
    M.solid("ink"),
    { rad: 10, seg: 16, wrinkle: 0 },
  );
const mouth = (a, k = "powder", r = 0.034) =>
  thread(
    a.map(([x, y]) => onFace(x, y, 0.012)),
    r,
    M.solid(k),
  );
const stitches = (a) =>
  a.map(([x, y]) =>
    thread(
      [
        [x, y - 0.045],
        [x, y],
        [x, y + 0.045],
      ].map(([p, q]) => onFace(p, q, 0.02)),
      0.014,
      M.solid("ink"),
    ),
  );
const nose = () =>
  stuffedBall(0.13, 0.12, 0.13, M.burlapTex(), ...onFace(0, -0.07, 0.05), { wrinkle: 0.05, typeScale: 1.4 });
const cheeks = () =>
  [-1, 1].map((s) => {
    const p = onFace(s * 0.36, -0.17, 0.002),
      o = mesh(
        new THREE.CircleGeometry(0.115, 24),
        mat(
          "cheek",
          () =>
            new THREE.MeshStandardMaterial({
              color: "#e0604f",
              transparent: true,
              opacity: 0.5,
              roughness: 1,
              depthWrite: false,
            }),
        ),
        ...p,
      );
    o.castShadow = false;
    o.lookAt(p[0] * 3, p[1] - 0.25, p[2] + 1.3);
    return o;
  });

export const PIECES = {
  face: {
    title: "Cara",
    op: {
      happy: [
        "Contento",
        () => [
          button3d(-0.23, 0.1),
          button3d(0.23, 0.1),
          eyebrow([
            [-0.36, 0.27],
            [-0.24, 0.33],
            [-0.12, 0.29],
          ]),
          eyebrow([
            [0.36, 0.27],
            [0.24, 0.33],
            [0.12, 0.29],
          ]),
          nose(),
          ...cheeks(),
          mouth([
            [-0.27, -0.24],
            [-0.14, -0.34],
            [0, -0.375],
            [0.14, -0.34],
            [0.27, -0.24],
          ]),
          ...stitches([
            [-0.2, -0.3],
            [-0.07, -0.365],
            [0.07, -0.365],
            [0.2, -0.3],
          ]),
        ],
      ],
      wink: [
        "Pícaro",
        () => [
          button3d(-0.23, 0.1),
          thread(
            [
              [0.12, 0.08],
              [0.23, 0.13],
              [0.34, 0.08],
            ].map((p) => onFace(...p, 0.02)),
            0.028,
            M.solid("ink"),
          ),
          eyebrow([
            [-0.37, 0.3],
            [-0.24, 0.39],
            [-0.11, 0.32],
          ]),
          eyebrow([
            [0.36, 0.24],
            [0.24, 0.25],
            [0.12, 0.21],
          ]),
          nose(),
          ...cheeks(),
          mouth([
            [-0.18, -0.33],
            [0, -0.35],
            [0.16, -0.29],
            [0.29, -0.18],
          ]),
          ...stitches([
            [-0.06, -0.35],
            [0.08, -0.33],
          ]),
        ],
      ],
      asleep: [
        "Dormido",
        () => [
          ...[-1, 1].map((s) =>
            thread(
              [
                [s * 0.12, 0.1],
                [s * 0.23, 0.045],
                [s * 0.35, 0.1],
              ].map((p) => onFace(...p, 0.02)),
              0.026,
              M.solid("ink"),
            ),
          ),
          eyebrow(
            [
              [-0.35, 0.25],
              [-0.23, 0.28],
              [-0.12, 0.26],
            ],
            0.026,
          ),
          eyebrow(
            [
              [0.35, 0.25],
              [0.23, 0.28],
              [0.12, 0.26],
            ],
            0.026,
          ),
          nose(),
          ...cheeks(),
          mesh(new THREE.TorusGeometry(0.065, 0.024, 10, 24), M.solid("powder"), ...onFace(0.02, -0.33, 0.01)),
        ],
      ],
      grumpy: [
        "Gruñón",
        () => [
          button3d(-0.23, 0.08),
          button3d(0.23, 0.08),
          eyebrow(
            [
              [-0.39, 0.33],
              [-0.25, 0.27],
              [-0.09, 0.19],
            ],
            0.05,
          ),
          eyebrow(
            [
              [0.39, 0.33],
              [0.25, 0.27],
              [0.09, 0.19],
            ],
            0.05,
          ),
          nose(),
          mouth([
            [-0.25, -0.39],
            [-0.12, -0.31],
            [0, -0.285],
            [0.12, -0.31],
            [0.25, -0.39],
          ]),
          ...stitches([
            [-0.16, -0.33],
            [0, -0.285],
            [0.16, -0.33],
          ]),
        ],
      ],
      flirty: [
        "Coqueta",
        () => [
          button3d(-0.23, 0.09),
          button3d(0.23, 0.09),
          ...bothSides((s) =>
            [
              [0.33, 0.19, 0.4, 0.25],
              [0.27, 0.21, 0.31, 0.3],
              [0.36, 0.13, 0.44, 0.15],
            ].map((a) =>
              thread(
                [
                  onFace(s * a[0], a[1], 0.02),
                  onFace((s * (a[0] + a[2])) / 2, (a[1] + a[3]) / 2, 0.04),
                  onFace(s * a[2], a[3], 0.06),
                ],
                0.014,
                M.solid("ink"),
              ),
            ),
          ),
          eyebrow(
            [
              [-0.35, 0.34],
              [-0.23, 0.39],
              [-0.1, 0.34],
            ],
            0.02,
          ),
          eyebrow(
            [
              [0.35, 0.34],
              [0.23, 0.39],
              [0.1, 0.34],
            ],
            0.02,
          ),
          nose(),
          ...cheeks(),
          stuffedTube(
            [
              [-0.15, -0.29],
              [-0.07, -0.27],
              [0, -0.29],
              [0.07, -0.27],
              [0.15, -0.29],
            ].map((p) => onFace(...p, 0.01)),
            [0.01, 0.04, 0.035, 0.04, 0.01],
            M.solid("powder", 0.4),
            { rad: 12, seg: 24, wrinkle: 0 },
          ),
          stuffedTube(
            [
              [-0.14, -0.3],
              [0, -0.36],
              [0.14, -0.3],
            ].map((p) => onFace(...p, 0.01)),
            [0.01, 0.05, 0.01],
            M.solid("powder", 0.4),
            { rad: 12, seg: 24, wrinkle: 0 },
          ),
        ],
      ],
    },
  },
  hair: {
    title: "Pelo",
    op: {
      none: ["Sin pelo", () => []],
      mustache: [
        "Bigote",
        () =>
          bothSides((s) => [
            stuffedTube(
              [
                [0, -0.2],
                [s * 0.14, -0.22],
                [s * 0.3, -0.25],
                [s * 0.42, -0.17],
              ].map((p) => onFace(...p, 0.06)),
              [0.05, 0.1, 0.075, 0.008],
              M.solid("white", 0.9),
              { wrinkle: 0.1, seg: 26 },
            ),
          ]),
      ],
      beard: [
        "Barba",
        () => {
          const o = [];
          for (let i = 0; i < 26; i++) {
            const a = (i / 25 - 0.5) * 2.5,
              x = Math.sin(a) * 0.56,
              y = -0.2 - Math.cos(a) * 0.1 - (i % 2) * 0.09,
              p = onFace(x, y, 0.02),
              L = 0.34 + Math.cos(a) * 0.24;
            o.push(
              stuffedTube(
                [p, [p[0] * 1.03, p[1] - L * 0.5, p[2] + 0.07], [p[0] * 0.85, p[1] - L, p[2] + 0.01]],
                [0.05, 0.095, 0.012],
                M.solid("white", 0.95),
                { wrinkle: 0.08, seg: 12, rad: 9 },
              ),
            );
          }
          o.push(
            mouth(
              [
                [-0.14, -0.3],
                [0, -0.35],
                [0.14, -0.3],
              ].map(([x, y]) => [x, y]),
              "powder",
              0.04,
            ),
          );
          return o;
        },
      ],
      braids: [
        "Trenzas",
        () => [
          stuffedBall(
            HEAD.rx * 1.05,
            HEAD.ry * 1.05,
            HEAD.rz * 1.07,
            M.solid("ink", 0.6),
            HEAD.x,
            HEAD.y + 0.02,
            HEAD.z - 0.05,
            { t1: 1.22, wrinkle: 0.02 },
          ),
          ...bothSides((s) =>
            [0, 1, 2, 3, 4]
              .map((i) =>
                stuffedBall(
                  0.13 - i * 0.008,
                  0.12,
                  0.13 - i * 0.008,
                  M.solid("ink", 0.6),
                  s * (0.68 - i * 0.012 + (i % 2) * 0.03),
                  3.42 - i * 0.17,
                  -0.2 + i * 0.06,
                  { wrinkle: 0.1, w: 18, h: 12 },
                ),
              )
              .concat([
                stuffedBall(0.1, 0.06, 0.06, M.solid("powder"), s * 0.56, 2.64, 0.1, { w: 14, h: 10 }),
                stuffedBall(0.1, 0.06, 0.06, M.solid("powder"), s * 0.74, 2.64, 0.1, { w: 14, h: 10 }),
              ]),
          ),
        ],
      ],
      bun: [
        "Moño",
        () => [
          stuffedBall(
            HEAD.rx * 1.05,
            HEAD.ry * 1.05,
            HEAD.rz * 1.07,
            M.solid("gray", 0.8),
            HEAD.x,
            HEAD.y + 0.02,
            HEAD.z - 0.06,
            { t1: 1.2, wrinkle: 0.03 },
          ),
          stuffedBall(0.27, 0.23, 0.26, M.solid("gray", 0.8), 0, 4.34, -0.42, { wrinkle: 0.09 }),
          mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 24).rotateX(Math.PI / 2), M.solid("powder"), 0, 4.19, -0.41),
        ],
      ],
    },
  },
  hat: {
    title: "Cabeza",
    color: true,
    op: {
      none: ["Sin nada", () => [strawBunch(0, 4.17, -0.34, [0, 1, 0], 34, 0.34, 1.3)]],
      strawHat: [
        "Sombrero",
        (k) => [
          lathe(
            [
              [0.6, 0.02],
              [0.72, -0.03],
              [0.95, -0.05],
              [1.14, 0.03],
              [1.2, 0.1],
              [1.17, 0.12],
              [1.1, 0.07],
              [0.94, 0],
              [0.64, 0.05],
              [0.6, 0.1],
              [0.57, 0.38],
              [0.5, 0.6],
              [0.36, 0.68],
              [0.16, 0.62],
              [0.001, 0.6],
            ],
            M.palm(),
            0,
            3.93,
            -0.36,
            56,
            [9, 2.4],
          ),
          lathe(
            [
              [0.615, 0.06],
              [0.612, 0.16],
              [0.595, 0.24],
              [0.57, 0.24],
              [0.57, 0.06],
            ],
            M.solid(k),
            0,
            3.93,
            -0.36,
            48,
          ),
        ],
      ],
      cap: [
        "Gorra",
        (k) => [
          stuffedBall(0.73, 0.66, 0.71, M.cloth("solid", k), 0, 3.72, -0.34, { t1: 1.6, wrinkle: 0.01 }),
          stuffedBall(0.055, 0.035, 0.055, M.solid(k), 0, 4.385, -0.34, { w: 14, h: 10 }),
          (() => {
            const s = new THREE.Shape();
            s.moveTo(-0.62, 0);
            s.bezierCurveTo(-0.6, 0.55, -0.35, 0.72, 0, 0.72);
            s.bezierCurveTo(0.35, 0.72, 0.6, 0.55, 0.62, 0);
            s.bezierCurveTo(0.4, 0.2, -0.4, 0.2, -0.62, 0);
            const g = new THREE.ExtrudeGeometry(s, {
              depth: 0.035,
              bevelEnabled: true,
              bevelSize: 0.015,
              bevelThickness: 0.015,
              bevelSegments: 2,
              curveSegments: 20,
            });
            const p = g.attributes.position;
            for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + p.getX(i) ** 2 * 0.5);
            g.computeVertexNormals();
            const o = mesh(g, M.cloth("solid", k), 0, 3.83, 0.12);
            o.rotation.x = Math.PI / 2 - 0.12;
            return o;
          })(),
          (() => {
            const o = mesh(
              new THREE.CircleGeometry(0.17, 28),
              mat(
                "26",
                () =>
                  new THREE.MeshStandardMaterial({
                    map: paintTexture("26", 128, (g) => {
                      g.fillStyle = DYES.white;
                      g.fillRect(0, 0, 128, 128);
                      g.fillStyle = DYES.ink;
                      g.font = '74px "Bagel Fat One",sans-serif';
                      g.textAlign = "center";
                      g.fillText("26", 64, 90);
                    }),
                    roughness: 0.8,
                  }),
              ),
              0,
              4.06,
              0.285,
            );
            o.rotation.x = -0.52;
            return o;
          })(),
        ],
      ],
      partyHat: [
        "De fiesta",
        (k) => {
          const c = cylinder(
            0.012,
            0.46,
            0.98,
            mat(
              "f" + k,
              () =>
                new THREE.MeshStandardMaterial({
                  map: paintTexture("f" + k, 256, (g, n) => {
                    g.fillStyle = DYES[k];
                    g.fillRect(0, 0, n, n);
                    g.strokeStyle = k === "white" ? DYES.powder : DYES.white;
                    g.lineWidth = 34;
                    for (let i = -1; i < 3; i++) {
                      g.beginPath();
                      g.moveTo(i * 128 - 30, n + 20);
                      g.lineTo(i * 128 + n - 30, -20);
                      g.stroke();
                    }
                  }),
                  roughness: 0.6,
                }),
            ),
            0.1,
            4.52,
            -0.34,
            40,
          );
          c.rotation.z = -0.16;
          const p = strawBunch(0.19, 5, -0.34, [0, 0.2, 0], 30, 0.17, 4);
          p.material = M.solid("mango");
          return [c, p];
        },
      ],
      headscarf: [
        "Pañuelo",
        (k) => [
          stuffedBall(0.73, 0.75, 0.71, M.cloth("dots", k), 0, 3.56, -0.36, { t1: 1.32, wrinkle: 0.03 }),
          stuffedBall(0.13, 0.11, 0.1, M.cloth("dots", k), 0, 2.86, 0.2, { w: 16, h: 12 }),
          ...bothSides((s) => [
            stuffedTube(
              [
                [s * 0.62, 3.72, -0.16],
                [s * 0.55, 3.2, 0.02],
                [0, 2.87, 0.19],
              ],
              [0.09, 0.12, 0.07],
              M.cloth("dots", k),
              { wrinkle: 0.1 },
            ),
            stuffedTube(
              [
                [0, 2.86, 0.2],
                [s * 0.14, 2.7, 0.3],
                [s * 0.22, 2.5, 0.33],
              ],
              [0.04, 0.11, 0.02],
              M.cloth("dots", k),
              { wrinkle: 0.1, flatten: [1, 1, 0.5] },
            ),
          ]),
        ],
      ],
    },
  },
  shirt: {
    title: "Ropa",
    color: true,
    op: {
      cotona: [
        "Cotona",
        (k) => {
          const b = k === "powder" ? "mango" : "powder",
            o = garment("solid", k);
          o.push(
            ...bothSides((s) => [
              thread(
                [0.02, 0.1, 0.16].map((x, i) => onChest(s * x, 2.3 + i * 0.24, 0.02)),
                0.026,
                M.solid("white"),
              ),
            ]),
          );
          for (const x of [-0.36, 0.36])
            for (let i = 0; i < 9; i++)
              o.push(
                stuffedBall(0.035, 0.035, 0.02, M.solid(i % 2 ? "mango" : b), ...onChest(x, 1.55 + i * 0.14, 0.01), {
                  w: 8,
                  h: 6,
                  wrinkle: 0,
                }),
              );
          return o;
        },
      ],
      plaid: ["De cuadros", (k) => [...garment("plaid", k), ...collar(k), ...shirtButtons()]],
      stripes: [
        "Camiseta",
        (k) => [
          ...garment("stripes", k),
          mesh(
            new THREE.TorusGeometry(0.33, 0.055, 12, 36).rotateX(Math.PI / 2 - 0.12),
            M.solid("white"),
            0,
            2.83,
            -0.3,
          ),
        ],
      ],
      floral: ["Floreada", (k) => [...garment("floral", k), ...collar(k), ...shirtButtons("mango")]],
      suit: [
        "De saco",
        (k) => {
          const o = garment("solid", k),
            p = new THREE.Shape();
          p.moveTo(-0.2, 0);
          p.lineTo(0.2, 0);
          p.lineTo(0, -0.85);
          const g = new THREE.ShapeGeometry(p, 8);
          o.push(
            stuffedTube(
              [
                [0, 2.82],
                [0, 2.6],
                [0, 2.4],
                [0, 2.15],
              ].map((q) => onChest(...q, 0.0)),
              [0.2, 0.16, 0.1, 0.02],
              M.solid("white"),
              { flatten: [1, 1, 0.35], wrinkle: 0 },
            ),
            stuffedTube(
              [
                [0, 2.72],
                [0, 2.62],
                [0, 2.3],
                [0, 2.02],
                [0, 1.94],
              ].map((q) => onChest(...q, 0.05)),
              [0.07, 0.05, 0.08, 0.11, 0.01],
              M.solid("powder", 0.5),
              { flatten: [1, 1, 0.4], wrinkle: 0 },
            ),
            ...bothSides((s) => [
              stuffedTube(
                [
                  [s * 0.24, 2.86],
                  [s * 0.25, 2.55],
                  [s * 0.1, 2.05],
                ].map((q) => onChest(...q, 0.03)),
                [0.05, 0.14, 0.02],
                M.cloth("solid", k),
                { flatten: [1, 1, 0.35], wrinkle: 0.02 },
              ),
            ]),
            stuffedBall(0.05, 0.05, 0.03, M.solid("mango", 0.3), ...onChest(0, 1.86, 0.02), { w: 12, h: 8 }),
          );
          g.dispose();
          return o;
        },
      ],
    },
  },
  pants: {
    title: "Pantalón",
    color: true,
    op: {
      solid: ["De tela", (k) => legs("solid", k)],
      pajama: ["Pijama", (k) => legs("pajama", k)],
      plaid: ["De cuadros", (k) => legs("plaid", k)],
    },
  },
  shoes: {
    title: "Pies",
    op: {
      flipFlops: [
        "Chinelas",
        () =>
          bothSides((s) => [
            stuffedBall(0.17, 0.12, 0.3, M.burlapTex(), s * 0.46, 0.33, 1.3, { typeScale: 1.4 }),
            sole(s, "teal", 0.3),
            thread(
              [
                [s * 0.46 - 0.15, 0.27, 1.2],
                [s * 0.46 - 0.09, 0.45, 1.34],
                [s * 0.46, 0.4, 1.52],
              ],
              0.032,
              M.solid("teal", 0.4),
            ),
            thread(
              [
                [s * 0.46 + 0.15, 0.27, 1.2],
                [s * 0.46 + 0.09, 0.45, 1.34],
                [s * 0.46, 0.4, 1.52],
              ],
              0.032,
              M.solid("teal", 0.4),
            ),
          ]),
      ],
      rubberBoots: [
        "Botas",
        () =>
          bothSides((s) => [
            stuffedTube(
              [
                [s * 0.46, 0.98, 1.02],
                [s * 0.46, 0.62, 1.05],
                [s * 0.46, 0.36, 1.12],
              ],
              [0.31, 0.3, 0.24],
              M.solid("mango", 0.25),
              { wrinkle: 0.02 },
            ),
            mesh(
              new THREE.TorusGeometry(0.305, 0.035, 10, 30).rotateX(Math.PI / 2 - 0.08),
              M.solid("ink", 0.3),
              s * 0.46,
              0.98,
              1.02,
            ),
            stuffedBall(0.21, 0.19, 0.34, M.solid("mango", 0.25), s * 0.46, 0.36, 1.3, { wrinkle: 0.01 }),
            sole(s, "ink", 0.33),
          ]),
      ],
      sneakers: [
        "Tenis",
        () =>
          bothSides((s) => [
            stuffedBall(0.2, 0.19, 0.33, M.cloth("solid", "powder"), s * 0.46, 0.37, 1.27, { wrinkle: 0.01 }),
            stuffedBall(0.165, 0.11, 0.13, M.solid("white", 0.5), s * 0.46, 0.33, 1.53, { wrinkle: 0 }),
            sole(s, "white", 0.32),
            ...[0, 1, 2].map((i) =>
              thread(
                [
                  [s * 0.46 - 0.1, 0.5 - i * 0.045, 1.24 + i * 0.07],
                  [s * 0.46, 0.56 - i * 0.045, 1.25 + i * 0.07],
                  [s * 0.46 + 0.1, 0.5 - i * 0.045, 1.24 + i * 0.07],
                ],
                0.016,
                M.solid("white"),
              ),
            ),
          ]),
      ],
      dressShoes: [
        "De vestir",
        () =>
          bothSides((s) => [
            stuffedBall(0.18, 0.16, 0.35, M.solid("ink", 0.18), s * 0.46, 0.35, 1.3, { wrinkle: 0 }),
            sole(s, "wood", 0.33),
          ]),
      ],
    },
  },
  props: {
    title: "Cosas",
    multiple: true,
    op: {
      glasses: [
        "Lentes",
        () => [
          ...bothSides((s) => {
            const p = onFace(s * 0.23, 0.1, 0.1);
            return [
              mesh(new THREE.TorusGeometry(0.185, 0.03, 12, 36), M.solid("powder", 0.3), ...p),
              thread(
                [
                  [p[0] + s * 0.18, p[1] + 0.03, p[2]],
                  [s * 0.68, p[1] + 0.05, 0],
                  [s * 0.7, p[1], -0.4],
                ],
                0.022,
                M.solid("powder", 0.3),
              ),
            ];
          }),
          thread(
            [
              [-0.05, 3.62, 0.43],
              [0, 3.65, 0.45],
              [0.05, 3.62, 0.43],
            ],
            0.024,
            M.solid("powder", 0.3),
          ),
        ],
      ],
      firecrackerNecklace: [
        "Ristra",
        () => {
          const o = [],
            P = (t) => {
              const x = (t - 0.5) * 1.04;
              return onChest(x, 2.72 - (1 - (2 * t - 1) ** 2) * 0.5, 0.06);
            };
          o.push(thread([0, 0.15, 0.3, 0.5, 0.7, 0.85, 1].map(P), 0.018, M.solid("burlap")));
          for (let i = 0; i <= 14; i++) {
            const c = cylinder(
              0.045,
              0.045,
              0.21,
              mat(
                "tq" + (i % 2),
                () =>
                  new THREE.MeshStandardMaterial({
                    map: T.firework(i % 2 ? "mango" : "powder", i % 2 ? "powder" : "mango"),
                    roughness: 0.6,
                  }),
              ),
              ...P(i / 14),
              10,
            );
            c.position.z += 0.03;
            c.position.y -= 0.05;
            c.rotation.z = (i % 2 ? 0.4 : -0.4) + (i / 14 - 0.5) * 0.7;
            o.push(c);
          }
          return o;
        },
      ],
      nacatamal: [
        "Nacatamal",
        () => {
          const g = new THREE.Group();
          g.add(
            stuffedBall(0.38, 0.15, 0.28, M.solid("leaf", 0.5), 0, 0, 0, { wrinkle: 0.07 }),
            thread(
              [
                [-0.4, 0, 0],
                [0, 0.17, 0],
                [0.4, 0, 0],
              ],
              0.02,
              M.solid("burlap"),
            ),
            thread(
              [
                [0, 0, -0.3],
                [0, 0.17, 0],
                [0, 0, 0.3],
              ],
              0.02,
              M.solid("burlap"),
            ),
            stuffedTube(
              [
                [0, 0.17, 0],
                [0.11, 0.25, 0.04],
                [0.13, 0.16, 0.06],
                [0, 0.17, 0],
                [-0.11, 0.25, 0.04],
                [-0.13, 0.16, 0.06],
                [0, 0.17, 0],
              ],
              [0.016, 0.016],
              M.solid("burlap"),
              { rad: 7, wrinkle: 0 },
            ),
          );
          g.position.set(0.02, 1.77, 0.42);
          g.rotation.y = 0.3;
          return [g];
        },
      ],
      radio: [
        "Radio",
        () => {
          const g = new THREE.Group(),
            n = M.solid("teal", 0.4);
          const c = mesh(roundedBox(0.78, 0.5, 0.24, 0.07), n);
          g.add(c);
          const a = cylinder(0.16, 0.16, 0.03, M.solid("ink"), -0.19, -0.01, 0.135, 30);
          a.rotation.x = Math.PI / 2;
          const b = mesh(new THREE.TorusGeometry(0.16, 0.02, 10, 30), M.solid("white", 0.4), -0.19, -0.01, 0.15);
          g.add(
            a,
            b,
            mesh(new THREE.BoxGeometry(0.24, 0.1, 0.02), M.solid("mango", 0.4), 0.2, 0.1, 0.125),
            stuffedBall(0.04, 0.04, 0.03, M.solid("white", 0.4), 0.13, -0.1, 0.135, { w: 12, h: 8 }),
            stuffedBall(0.04, 0.04, 0.03, M.solid("powder", 0.4), 0.26, -0.1, 0.135, { w: 12, h: 8 }),
            thread(
              [
                [0.32, 0.22, 0],
                [0.44, 0.5, -0.02],
                [0.56, 0.8, -0.04],
              ],
              0.011,
              M.solid("gray", 0.3),
            ),
          );
          g.position.set(1.36, 0.43, 0.72);
          g.rotation.y = -0.42;
          return [g];
        },
      ],
      broom: [
        "Escoba",
        () => {
          const g = new THREE.Group();
          g.add(
            cylinder(0.035, 0.035, 2.5, M.wood(), 0, 1.85, 0, 12),
            strawBunch(0, 0.62, 0, [0, -1, 0], 60, 0.52, 0.75),
            cylinder(0.09, 0.13, 0.2, M.solid("powder"), 0, 0.62, 0, 18),
          );
          g.position.set(-1.42, 0.1, -0.35);
          g.rotation.set(-0.1, 0, -0.13);
          return [g];
        },
      ],
    },
  },
};
function roundedBox(w, h, d, r) {
  const s = new THREE.Shape(),
    x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d - 0.04,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 3,
  });
  g.translate(0, 0, -d / 2 + 0.02);
  return g;
}
function sole(s, k, l) {
  const o = stuffedBall(0.2, 0.045, l + 0.04, M.solid(k, 0.5), s * 0.46, 0.215, 1.31, { wrinkle: 0 });
  return o;
}
function collar(k) {
  return bothSides((s) => [
    stuffedTube(
      [
        [s * 0.02, 2.74],
        [s * 0.15, 2.78],
        [s * 0.3, 2.88],
      ].map((q) => onChest(...q, 0.03)),
      [0.02, 0.13, 0.05],
      M.cloth("solid", k),
      { flatten: [1, 1, 0.4], wrinkle: 0.02 },
    ),
  ]);
}
function shirtButtons(k = "white") {
  return [0, 1, 2, 3].map((i) =>
    stuffedBall(0.045, 0.045, 0.025, M.solid(k, 0.4), ...onChest(0, 2.52 - i * 0.28, 0.01), {
      w: 14,
      h: 8,
      wrinkle: 0,
    }),
  );
}
function garment(t, k) {
  const m = M.cloth(t, k);
  return [
    stuffedTube(
      [
        [0, TORSO.y0, TORSO.z],
        [0, 1.8, TORSO.z],
        [0, 2.4, TORSO.z],
        [0, TORSO.y1, TORSO.z],
      ],
      TORSO.r,
      m,
      { seg: 48, rad: 40, wrinkle: 0.035 },
    ),
    ...bothSides((s) => [
      stuffedTube(
        [
          [s * 0.42, 2.68, -0.36],
          [s * 0.76, 2.52, -0.34],
          [s * 1.0, 2.2, -0.12],
          [s * 0.96, 2.16, 0.32],
          [s * 0.93, 2.17, 0.5],
        ],
        [0.1, 0.27, 0.24, 0.215, 0.23],
        m,
        { wrinkle: 0.07 },
      ),
      mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 26), M.solid("burlap"), s * 0.93, 2.17, 0.5),
    ]),
  ];
}
function legs(t, k) {
  const m = M.cloth(t, k);
  return bothSides((s) => [
    strawBunch(s * 0.46, 0.36, 1.16, [0, -1, 0.25], 26, 0.16, 1.5),
    stuffedTube(
      [
        [s * 0.24, 1.42, -0.45],
        [s * 0.36, 1.44, 0.1],
        [s * 0.45, 1.42, 0.72],
        [s * 0.46, 1.12, 1.0],
        [s * 0.46, 0.66, 1.08],
        [s * 0.46, 0.34, 1.13],
      ],
      [0.16, 0.33, 0.28, 0.265, 0.235, 0.26],
      m,
      { seg: 48, rad: 24, wrinkle: 0.06 },
    ),
  ]);
}

/* Fireworks: what each person adds */
export const POWDER = {
  crackle: {
    n: "Triquitraque",
    c: ["powder", "mango"],
    r: 0.06,
    l: 0.42,
    d: "Muchos truenitos seguidos y papel rojo por todos lados.",
    spark: ["#ff5a3c", "#ffd27a"],
  },
  rocket: {
    n: "Cohete de vara",
    c: ["pink", "powder"],
    r: 0.06,
    l: 0.5,
    d: "Sube silbando y se abre arriba.",
    spark: ["#ff8fa3", "#fff0c8"],
  },
  fountain: {
    n: "Volcán",
    c: ["teal", "mango"],
    r: 0.13,
    l: 0.3,
    d: "Una fuente de chispas que se queda un rato.",
    spark: ["#ffd27a", "#7fe3d8"],
  },
  romanCandle: {
    n: "Candela romana",
    c: ["indigo", "pink"],
    r: 0.075,
    l: 0.6,
    d: "Bolas de color, una detrás de otra.",
    spark: ["#8fa6ff", "#ff8fa3"],
  },
  bigBang: {
    n: "Carga cerrada",
    c: ["mango", "powder"],
    r: 0.13,
    l: 0.42,
    d: "Un solo trueno grande. Va de última.",
    spark: ["#fff0c8", "#ff9a3c"],
  },
};
const POWDER_SLOTS = [
  [-0.5, 2.78, -0.5, 0.42],
  [0.5, 2.78, -0.5, -0.42],
  [-0.7, 2.55, -0.62, 0.75],
  [0.7, 2.55, -0.62, -0.75],
  [-0.28, 2.98, -0.72, 0.2],
  [0.28, 2.98, -0.72, -0.2],
  [-0.86, 2.25, -0.62, 1],
  [0.86, 2.25, -0.62, -1],
];
function firework(type) {
  const p = POWDER[type],
    g = new THREE.Group();
  g.add(
    cylinder(
      p.r,
      p.r,
      p.l,
      mat("pv" + type, () => new THREE.MeshStandardMaterial({ map: T.firework(...p.c), roughness: 0.55 })),
      0,
      p.l / 2,
      0,
      24,
    ),
    thread(
      [
        [0, p.l, 0],
        [0.02, p.l + 0.1, 0],
        [-0.04, p.l + 0.19, 0.02],
      ],
      0.013,
      M.solid("burlap"),
    ),
  );
  if (type === "rocket") {
    g.add(
      cylinder(0.012, 0.012, 1, M.wood(), 0.06, 0, 0, 6),
      mesh(new THREE.ConeGeometry(0.075, 0.15, 20), M.solid("powder"), 0, p.l + 0.05, 0),
    );
  }
  const b = mesh(new THREE.SphereGeometry(0.03, 10, 8), M.light("#ffcf7a"), -0.04, p.l + 0.2, 0.02);
  b.castShadow = false;
  b.name = "ember";
  g.add(b);
  return g;
}

/* Head and neck: the fixed base */
function base(v) {
  const o = [
    stuffedBall(HEAD.rx, HEAD.ry, HEAD.rz, M.burlapTex(), HEAD.x, HEAD.y, HEAD.z, { wrinkle: 0.028, typeScale: 1.1 }),
    ...bothSides((s) => [
      stuffedBall(0.1, 0.15, 0.09, M.burlapTex(), s * 0.68, 3.48, -0.3, { typeScale: 1.4, w: 18, h: 12 }),
    ]),
    lathe(
      [
        [0.2, 0.16],
        [0.25, 0.06],
        [0.38, -0.03],
        [0.5, -0.12],
        [0.46, -0.12],
        [0.3, -0.02],
        [0.18, 0.1],
      ],
      M.burlapTex(),
      0,
      2.84,
      -0.31,
      30,
    ),
    mesh(new THREE.TorusGeometry(0.235, 0.04, 10, 30).rotateX(Math.PI / 2), M.straw(), 0, 2.9, -0.31),
  ];
  if (!["braids", "bun"].includes(v.hair)) {
    const g = new THREE.SphereGeometry(1, 10, 8, 1.95, 0.34, 0.62, 0.3);
    const p = mesh(g, M.cloth("dots", "teal"), HEAD.x, HEAD.y, HEAD.z);
    p.scale.set(HEAD.rx * 1.02, HEAD.ry * 1.02, HEAD.rz * 1.02);
    o.push(p);
  }
  return o;
}
const wrapLines = (t, m) => {
  const o = [];
  for (const p of t.trim().split(/\s+/)) {
    if (o.length && (o[o.length - 1] + " " + p).length <= m) o[o.length - 1] += " " + p;
    else o.push(p);
  }
  return o.slice(0, 3);
};
function sign(t) {
  if (!t.trim()) return [];
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 320;
  const g = cv.getContext("2d");
  g.fillStyle = DYES.cardboard;
  g.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 80; i++) {
    g.fillStyle = `rgba(${rand(i) > 0.5 ? "255,235,200" : "90,50,20"},.09)`;
    g.fillRect(0, rand(i + 4) * 320, 512, 3);
  }
  const l = wrapLines(t, 13),
    m = Math.max(...l.map((x) => x.length)),
    f = Math.min(l.length > 2 ? 84 : 108, 800 / m);
  g.fillStyle = DYES.ink;
  g.font = `${f}px "Bagel Fat One",sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  l.forEach((x, i) => {
    g.fillText(x, 256, 166 + (i - (l.length - 1) / 2) * f * 1.02, 470);
  });
  const x = new THREE.CanvasTexture(cv);
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 8;
  const c = new THREE.MeshStandardMaterial({ map: x, roughness: 0.9 }),
    b = M.solid("cardboard", 0.9),
    o = mesh(new THREE.BoxGeometry(1.06, 0.66, 0.035), [b, b, b, b, c, b], 0, 2.1, 0.5);
  o.rotation.set(-0.1, 0, -0.035);
  o.userData.ownMaterial = c;
  return [
    o,
    ...bothSides((s) => [
      thread(
        [
          [s * 0.24, 2.86, -0.02],
          [s * 0.36, 2.66, 0.26],
          [s * 0.42, 2.4, 0.5],
        ],
        0.017,
        M.solid("burlap"),
      ),
    ]),
  ];
}

/* The rocking chair */
function rockingChair() {
  const w = M.wood(),
    o = [],
    R = 3.3,
    legProfile = [
      [0.07, 0],
      [0.075, 0.15],
      [0.05, 0.2],
      [0.1, 0.28],
      [0.1, 0.36],
      [0.05, 0.44],
      [0.065, 0.7],
      [0.05, 0.96],
      [0.1, 1.04],
      [0.1, 1.12],
      [0.05, 1.2],
      [0.06, 1.75],
    ];
  for (const s of [-1, 1]) {
    const arc = [];
    for (let i = -7; i <= 7; i++) {
      const a = (i / 7) * 0.56;
      arc.push([s * 0.98, R - Math.cos(a) * R + 0.07, Math.sin(a) * R - 0.1]);
    }
    o.push(
      stuffedTube(arc, [0.05, 0.085, 0.085, 0.085, 0.05], w, { wrinkle: 0, seg: 50, rad: 12, flatten: [0.8, 1, 1] }),
    );
    o.push(lathe(legProfile, w, s * 0.98, 0.16, 0.78, 20)); // front leg
    o.push(
      stuffedTube(
        [
          [s * 0.98, 0.14, -0.92],
          [s * 0.98, 1.2, -0.98],
          [s * 0.98, 2.3, -1.22],
          [s * 0.96, 3.62, -1.6],
        ],
        [0.07, 0.075, 0.075, 0.06],
        w,
        { wrinkle: 0, rad: 14 },
      ),
      stuffedBall(0.1, 0.13, 0.1, w, s * 0.955, 3.74, -1.63, { wrinkle: 0, w: 20, h: 14 }),
    );
    o.push(
      stuffedTube(
        [
          [s * 0.98, 2.0, -1.1],
          [s * 1.02, 2.03, -0.5],
          [s * 1.04, 1.98, 0.3],
          [s * 1.03, 1.97, 0.8],
          [s * 1.02, 1.84, 0.98],
          [s * 1.02, 1.72, 0.88],
        ],
        [0.06, 0.1, 0.11, 0.12, 0.08, 0.04],
        w,
        { wrinkle: 0, flatten: [1.15, 0.7, 1], seg: 44 },
      ),
    );
    o.push(cylinder(0.035, 0.035, 1.7, w, s * 0.98, 0.62, -0.08, 12));
    o[o.length - 1].rotation.x = Math.PI / 2;
  }
  for (const [y, z] of [
    [0.62, 0.78],
    [0.62, -0.94],
  ]) {
    const c = cylinder(0.04, 0.04, 1.95, w, 0, y, z, 12);
    c.rotation.z = Math.PI / 2;
    o.push(c);
  }
  const seat = mesh(roundedBox(1.96, 1.82, 0.1, 0.12), w, 0, 1.2, -0.08);
  seat.rotation.x = Math.PI / 2;
  const caneGeo = new THREE.PlaneGeometry(1.66, 1.5);
  caneGeo.attributes.uv.array.forEach((_, i, a) => {
    a[i] *= i % 2 ? 4 : 4.4;
  });
  const cane = mesh(caneGeo, M.cane(), 0, 1.265, -0.08);
  cane.rotation.x = -Math.PI / 2;
  o.push(seat, cane);
  const g = new THREE.PlaneGeometry(1.72, 1.9, 16, 10),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i) + 0.95;
    p.setXYZ(i, x, 1.5 + y, -1.1 - y * 0.29 - (1 - (x / 0.86) ** 2) * 0.1);
    uv.setXY(i, uv.getX(i) * 4.4, uv.getY(i) * 5);
  }
  g.computeVertexNormals();
  o.push(mesh(g, M.cane()));
  o.push(
    stuffedTube(
      [
        [-0.96, 1.5, -1.08],
        [0, 1.48, -1.18],
        [0.96, 1.5, -1.08],
      ],
      [0.05, 0.055, 0.05],
      w,
      { wrinkle: 0 },
    ),
    stuffedTube(
      [
        [-1.0, 3.42, -1.55],
        [-0.55, 3.68, -1.7],
        [0, 3.78, -1.76],
        [0.55, 3.68, -1.7],
        [1.0, 3.42, -1.55],
      ],
      [0.05, 0.13, 0.19, 0.13, 0.05],
      w,
      { wrinkle: 0, flatten: [1, 1, 0.45], seg: 44 },
    ),
  );
  return o;
}

/* ---------- Light presets. Add a block here to support another time of day ---------- */
export const LIGHTS = {
  waiting: {
    key: "#ffd3a1",
    keyPower: 3.1,
    fillPower: 0.95,
    sky: "#7fa9ad",
    floor: "#7a4a44",
    skyPower: 1.35,
    rim: "#5fc4c4",
    rimPower: 1.5,
    bulb: 1,
  },
  midnight: {
    key: "#ffb168",
    keyPower: 4.6,
    fillPower: 1.2,
    sky: "#a8584a",
    floor: "#7a2f22",
    skyPower: 1.7,
    rim: "#ff8a5c",
    rimPower: 2.6,
    bulb: 1.3,
  },
  dawn: {
    key: "#ffe2c4",
    keyPower: 2.3,
    fillPower: 0.8,
    sky: "#d9ecec",
    floor: "#c79a86",
    skyPower: 2.5,
    rim: "#ffb29c",
    rimPower: 1.7,
    bulb: 0.12,
  },
};

export class DollScene {
  constructor(canvasEl, o = {}) {
    this.r = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: !!o.photo,
    });
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.r.toneMappingExposure = 1.02;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.s = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(27, 1, 0.1, 60);
    this.reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.hemi = new THREE.HemisphereLight();
    this.key = new THREE.SpotLight("#fff", 1, 0, 0.5, 0.75, 0);
    this.key.position.set(-4.6, 6.9, 7.8);
    this.key.target.position.set(0, 1.5, 0);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.radius = 5;
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.camera.near = 4;
    this.key.shadow.camera.far = 20;
    this.rim = new THREE.DirectionalLight();
    this.rim.position.set(5, 4.5, -5);
    this.flash = new THREE.PointLight("#ffb45e", 0, 0, 0);
    this.flash.position.set(0, 2.4, 1.8);
    this.fill = new THREE.DirectionalLight();
    this.fill.position.set(-1.2, 1.6, 7);
    this.s.add(this.fill, this.hemi, this.key, this.key.target, this.rim, this.flash);
    this.world = new THREE.Group();
    this.s.add(this.world);
    this.spin = -0.42;
    this.spinTarget = -0.42;
    this.t = 0;
    this.light = { ...LIGHTS.waiting };
    this.lightTarget = "waiting";
    this.shake = 0;
    this.queue = [];
    this.flying = [];
    this.zoom = 1;
    this.zoomTarget = 1;
    this.parts = {};
    this.buildStreet();
    this.chair = new THREE.Group();
    this.chair.position.y = 3.3 + 0.16;
    this.inner = new THREE.Group();
    this.inner.position.y = -3.3;
    this.chair.add(this.inner);
    this.world.add(this.chair);
    this.inner.add(...rockingChair());
    this.doll = new THREE.Group();
    this.inner.add(this.doll);
    this.ground = new THREE.Group();
    this.world.add(this.ground);
    this.sparks();
    this.papers();
    this.smokes = [];
    this.applyLight(1);
  }
  buildStreet() {
    M.floor ||= new THREE.MeshStandardMaterial({
      map: T.paver(),
      bumpMap: T.paver(),
      bumpScale: 3,
      roughness: 0.92,
    });
    const d = new THREE.Group(),
      top = M.floor,
      g = new THREE.CircleGeometry(2.3, 80);
    g.rotateX(-Math.PI / 2);
    const disc = mesh(g, top, 0, 0.165, 0);
    disc.castShadow = false;
    d.add(
      disc,
      lathe(
        [
          [2.3, 0.165],
          [2.36, 0.12],
          [2.37, -0.1],
          [2.3, -0.2],
          [0, -0.2],
        ],
        M.solid("#8d6f66", 0.9),
        0,
        0,
        0,
        90,
      ),
    );
    this.world.add(d);
    const a = V3(-1.75, 4.05, -1.3),
      b = V3(1.75, 4.05, -1.3);
    for (const p of [a, b])
      d.add(
        cylinder(0.035, 0.045, 3.95, M.wood(), p.x, 2.1, p.z, 14),
        stuffedBall(0.06, 0.06, 0.06, M.wood(), p.x, 4.1, p.z, { w: 14, h: 10, wrinkle: 0 }),
      );
    const P = (t) => [
      a.x + (b.x - a.x) * t,
      4.03 + ((2 * t - 1) ** 2 - 1) * -0.0 + -0.0 + 4 * t * (1 - t) * 0.62,
      -1.3 - 4 * t * (1 - t) * 0.25,
    ]; // the string of bulbs arches over the head
    d.add(thread([0, 0.15, 0.3, 0.5, 0.7, 0.85, 1].map(P), 0.012, M.solid("ink")));
    this.bulbs = [];
    const colors = ["#ffd27a", "#ff8b7a", "#ffe9b8", "#7fd8cf", "#ffd27a"];
    for (let i = 1; i < 12; i++) {
      const p = P(i / 12),
        m = new THREE.MeshStandardMaterial({
          color: colors[i % 5],
          emissive: colors[i % 5],
          emissiveIntensity: 1.6,
          roughness: 0.3,
        }),
        o = mesh(new THREE.SphereGeometry(0.062, 16, 12), m, p[0], p[1] - 0.11, p[2]);
      o.scale.y = 1.25;
      o.castShadow = false;
      const h = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: T.smoke(),
          color: colors[i % 5],
          blending: THREE.AdditiveBlending,
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
        }),
      );
      h.position.copy(o.position);
      h.scale.setScalar(0.62);
      d.add(o, h, cylinder(0.025, 0.025, 0.06, M.solid("ink"), p[0], p[1] - 0.03, p[2], 8));
      this.bulbs.push([m, h]);
    }
  }
  sparks() {
    this.nc = 1500;
    const n = this.nc,
      g = new THREE.BufferGeometry();
    this.c = {
      p: new Float32Array(n * 3),
      v: new Float32Array(n * 3),
      k: new Float32Array(n * 3),
      a: new Float32Array(n * 2),
      life: new Float32Array(n),
      max: new Float32Array(n),
      g: new Float32Array(n),
      i: 0,
    };
    g.setAttribute("position", new THREE.BufferAttribute(this.c.p, 3));
    g.setAttribute("k", new THREE.BufferAttribute(this.c.k, 3));
    g.setAttribute("a", new THREE.BufferAttribute(this.c.a, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { e: { value: 1 } },
      vertexShader:
        "attribute vec3 k;attribute vec2 a;uniform float e;varying vec3 c;varying float o;void main(){c=k;o=a.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=a.x*e/-m.z;gl_Position=projectionMatrix*m;}",
      fragmentShader:
        "varying vec3 c;varying float o;void main(){float d=length(gl_PointCoord-.5);float x=smoothstep(.5,.0,d);gl_FragColor=vec4(c*x*o*1.6+vec3(1.)*pow(x,6.)*o,x*o);}",
    });
    this.dots = new THREE.Points(g, m);
    this.dots.frustumCulled = false;
    this.s.add(this.dots);
  }
  spark(x, y, z, vx, vy, vz, col, size, life, g = 3.4) {
    const c = this.c;
    c.i = (c.i + 1) % this.nc;
    this._k ||= new THREE.Color();
    const i = c.i,
      k = this._k.set(col);
    c.p.set([x, y, z], i * 3);
    c.v.set([vx, vy, vz], i * 3);
    c.k.set([k.r, k.g, k.b], i * 3);
    c.a[i * 2] = size;
    c.a[i * 2 + 1] = 1;
    c.life[i] = c.max[i] = life;
    c.g[i] = g;
  }
  papers() {
    this.np = 380;
    const n = this.np,
      g = new THREE.PlaneGeometry(0.12, 0.075);
    this.pm = new THREE.InstancedMesh(
      g,
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 }),
      n,
    );
    this.pm.frustumCulled = false;
    this.pm.receiveShadow = true;
    this.pp = Array.from({ length: n }, () => ({ on: 0, p: V3(), v: V3(), r: new THREE.Euler(), w: V3() }));
    this.pi = 0;
    const hidden = new THREE.Matrix4().makeScale(0, 0, 0),
      c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      this.pm.setMatrixAt(i, hidden);
      this.pm.setColorAt(i, c.set(DYES[["powder", "powder", "powder", "pink", "mango", "white"][i % 6]]));
    }
    this.s.add(this.pm);
  }
  paper(x, y, z, f) {
    this.pi = (this.pi + 1) % this.np;
    const p = this.pp[this.pi],
      a = Math.random() * 6.28,
      e = Math.random();
    p.on = 1;
    p.p.set(x, y, z);
    p.v.set(Math.cos(a) * f * e, f * (0.4 + Math.random() * 0.8), Math.sin(a) * f * e);
    p.r.set(Math.random() * 6, Math.random() * 6, 0);
    p.w.set(Math.random() * 9 - 4, Math.random() * 9 - 4, 0);
  }
  smoke(x, y, z, size, op = 0.5) {
    const m = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: T.smoke(), color: "#c9a89a", transparent: true, opacity: op, depthWrite: false }),
    );
    m.position.set(x, y, z);
    m.scale.setScalar(size * 0.5);
    m.userData = {
      t: 0,
      life: 2.6 + Math.random() * 1.6,
      size,
      op,
      v: V3((Math.random() - 0.5) * 0.8, 0.35 + Math.random() * 0.7, (Math.random() - 0.5) * 0.6),
    };
    this.s.add(m);
    this.smokes.push(m);
  }
  clearPaper() {
    this.pp.forEach((p, i) => {
      p.on = 0;
      this.pm.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
    });
    this.pm.instanceMatrix.needsUpdate = true;
  }

  /* Builds only the parts that changed */
  setDoll(v, bounce = true) {
    if (this.flying.length || this.burned) this.reset();
    const g = {
      base: [
        "x" + ["braids", "bun"].includes(v.hair),
        () => [...base(v), ...bothSides((s) => [strawBunch(s * 0.93, 2.17, 0.5, [s * 0.1, -0.12, 1], 40, 0.3, 0.85)])],
      ],
      sign: [v.sign || "", () => sign(v.sign || "")],
      fireworks: [
        (v.gifts || []).map((a) => a.type).join(),
        () =>
          (v.gifts || []).slice(0, 8).map((a, i) => {
            const t = firework(a.type),
              s = POWDER_SLOTS[i];
            t.position.set(s[0] * 1.06, s[1] + 0.1, s[2]);
            t.scale.setScalar(1.35);
            t.rotation.set(-0.12, 0, s[3]);
            return t;
          }),
      ],
    };
    for (const k of ["face", "hair", "hat", "shirt", "pants", "shoes"]) {
      const cc = { hat: "hatColor", shirt: "shirtColor", pants: "pantsColor" }[k];
      g[k] = [v[k] + (cc ? v[cc] : ""), () => (PIECES[k].op[v[k]] || Object.values(PIECES[k].op)[0])[1](v[cc])];
    }
    for (const k in PIECES.props.op)
      g["prop_" + k] = [
        (v.props || []).includes(k) ? "1" : "",
        () => ((v.props || []).includes(k) ? PIECES.props.op[k][1]() : []),
      ];
    const shoes = g.shoes[1];
    g.shoes[1] = () => {
      const o = shoes();
      for (const x of o) x.position.y -= 0.15;
      return o;
    };
    for (const k in g) {
      const a = this.parts[k];
      if (a && a.userData.signature === g[k][0]) continue;
      if (a) {
        this.dispose3d(a);
        a.removeFromParent();
      }
      const n = new THREE.Group();
      n.userData.signature = g[k][0];
      n.add(...g[k][1](), new THREE.Group());
      (k === "prop_radio" || k === "prop_broom" ? this.ground : this.doll).add(n);
      this.parts[k] = n;
      if (a && bounce && !this.reducedMotion && n.children.length > 1) n.userData.bounceTime = 0;
    }
  }
  dispose3d(g) {
    g.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.userData.ownMaterial) {
        o.userData.ownMaterial.map.dispose();
        o.userData.ownMaterial.dispose();
      }
    });
  }
  reset() {
    this.queue = [];
    this.flying.forEach((v) => {
      this.dispose3d(v.o);
      v.o.removeFromParent();
    });
    this.flying = [];
    for (const k in this.parts) {
      this.dispose3d(this.parts[k]);
      this.parts[k].removeFromParent();
    }
    this.parts = {};
    this.smokes.forEach((h) => {
      h.material.dispose();
      h.removeFromParent();
    });
    this.smokes = [];
    this.c.life.fill(0);
    this.clearPaper();
    this.burned = false;
    this.shake = 0;
    this.flash.intensity = 0;
    this.source = null;
    this.zoomTarget = 1;
  }
  setLight(n) {
    this.lightTarget = n;
  }
  applyLight(k) {
    const a = this.light,
      b = LIGHTS[this.lightTarget],
      c = new THREE.Color();
    for (const q in b)
      a[q] =
        typeof b[q] === "number"
          ? a[q] + (b[q] - a[q]) * k
          : "#" + new THREE.Color(a[q]).lerp(c.set(b[q]), k).getHexString();
    this.key.color.set(a.key);
    this.key.intensity = a.keyPower;
    this.hemi.color.set(a.sky);
    this.hemi.groundColor.set(a.floor);
    this.hemi.intensity = a.skyPower;
    this.rim.color.set(a.rim);
    this.rim.intensity = a.rimPower;
    this.fill.color.set(a.key);
    this.fill.intensity = a.fillPower;
    this.bulbs.forEach(([m, h]) => {
      m.emissiveIntensity = 1.6 * a.bulb;
      h.material.opacity = 0.32 * a.bulb;
    });
  }

  resize(w, h, dpr = Math.min(2, devicePixelRatio || 1)) {
    if (!w || !h) return;
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.tall = h;
    this.dots.material.uniforms.e.value = h * dpr * 0.02;
    this.frameCamera();
  }
  frameCamera() {
    const f = this.frame || {},
      tall = f.tall || 5.7,
      wide = f.wide || 4.95,
      k = Math.tan((this.cam.fov * Math.PI) / 360) * 2,
      d = Math.max(tall / k, wide / k / this.cam.aspect) * this.zoom + 1.2;
    this.dist = d;
    const y = f.y ?? 2.3,
      tt = this.shake;
    this.cam.position.set((Math.random() - 0.5) * tt, y + d * (f.tilt ?? 0.15) + (Math.random() - 0.5) * tt, d);
    this.cam.lookAt(0, y, 0);
    this.cam.updateProjectionMatrix();
  }
  toWorld(x, y, z) {
    return this.inner.localToWorld(V3(x, y, z));
  }

  /* ---------- Explosion ---------- */
  later(s, f) {
    this.queue.push([this.t + s, f]);
  }
  burst(p, n, f, colors, paper = 10, size = 9, light = true) {
    const m = this.reducedMotion ? 0.25 : 1;
    for (let i = 0; i < n * m; i++) {
      const a = Math.random() * 6.283,
        b = Math.acos(2 * Math.random() - 1),
        r = f * (0.35 + Math.random() * 0.75);
      this.spark(
        p.x,
        p.y,
        p.z,
        Math.sin(b) * Math.cos(a) * r,
        Math.cos(b) * r + f * 0.15,
        Math.sin(b) * Math.sin(a) * r,
        colors[i % colors.length],
        size * (0.5 + Math.random()),
        0.5 + Math.random() * 0.9,
      );
    }
    for (let i = 0; i < paper * m; i++) this.paper(p.x, p.y, p.z, f * 0.75);
    if (!light) return;
    this.flash.position.copy(p).add(V3(0, 0, 1.4));
    this.flash.intensity = Math.max(this.flash.intensity, Math.min(this.reducedMotion ? 1 : 5, f * 1.1));
  }
  playEffect(type, p, playSound = () => {}) {
    const q = POWDER[type].spark;
    if (type === "crackle")
      for (let i = 0; i < 14; i++)
        this.later(i * 0.07, () => {
          this.burst(
            p.clone().add(V3((Math.random() - 0.5) * 0.9, (Math.random() - 0.3) * 0.7, 0.2 + Math.random() * 0.4)),
            14,
            1.9,
            q,
            7,
            6,
            i % 6 === 0,
          );
          playSound("pop");
        });
    if (type === "rocket") {
      playSound("whistle");
      for (let i = 0; i < 26; i++)
        this.later(i * 0.022, () => {
          const y = p.y + (4.35 - p.y) * (i / 26);
          for (let j = 0; j < 5; j++)
            this.spark(
              p.x + (Math.random() - 0.5) * 0.06,
              y,
              p.z,
              (Math.random() - 0.5) * 0.4,
              -1 - Math.random(),
              0,
              q[j % 2],
              6,
              0.4 + Math.random() * 0.3,
            );
        });
      this.later(0.62, () => {
        this.burst(V3(p.x, 4.4, p.z), 150, 3.4, q, 16, 9);
        playSound("burst");
      });
    }
    if (type === "fountain") {
      playSound("hiss");
      for (let i = 0; i < 75; i++)
        this.later(i * 0.022, () => {
          for (let j = 0; j < 7; j++)
            this.spark(
              p.x,
              p.y,
              p.z + 0.2,
              (Math.random() - 0.5) * 1.7,
              3 + Math.random() * 2.2,
              (Math.random() - 0.5) * 1.5,
              q[j % 3 ? 0 : 1],
              7,
              0.7 + Math.random() * 0.6,
              5,
            );
          if (i % 9 === 0) {
            this.paper(p.x, p.y, p.z, 2);
            this.flash.intensity = 1.6;
          }
        });
    }
    if (type === "romanCandle")
      for (let i = 0; i < 5; i++)
        this.later(i * 0.3, () => {
          playSound("plop");
          const dx = (i - 2) * 0.55,
            colors = ["#ff8fa3", "#8fa6ff", "#ffd27a", "#7fe3d8", "#ff7a5c"];
          for (let k = 0; k < 18; k++)
            this.later(k * 0.018, () =>
              this.spark(
                p.x + (dx * k) / 18,
                p.y + ((1.9 - Math.abs(dx) * 0.25) * k) / 18,
                p.z + 0.2,
                0,
                0,
                0,
                colors[i],
                15,
                0.22,
                0,
              ),
            );
          this.later(0.34, () =>
            this.burst(V3(p.x + dx, p.y + 1.9 - Math.abs(dx) * 0.25, p.z + 0.2), 45, 1.7, [colors[i], "#fff0c8"], 3, 8),
          );
        });
    if (type === "bigBang") {
      this.burst(p, 260, 5.2, q, 40, 12);
      this.shake = this.reducedMotion ? 0 : 0.22;
      for (let i = 0; i < 6; i++)
        this.smoke(p.x + (Math.random() - 0.5), p.y + (Math.random() - 0.5), p.z + 0.3, 2.2, 0.4);
      playSound("boom");
    }
  }
  /* Each person's firework first, then the whole doll */
  explode(gifts, o = {}) {
    if (this.burned) return 0;
    this.burned = true;
    const playSound = o.playSound || (() => {});
    this.zoomTarget = 1.12;
    this.setLight("midnight");
    let t = 0.5;
    this.trembling = 1;
    const duration = { crackle: 1.15, rocket: 1.05, fountain: 1.5, romanCandle: 1.75, bigBang: 0.9 };
    const order = [...gifts]
      .map((a, i) => ({ ...a, i }))
      .sort((a, b) => (a.type === "bigBang") - (b.type === "bigBang"));
    order.forEach((a) => {
      const s = POWDER_SLOTS[a.i % 8];
      this.later(t, () => {
        const p = this.toWorld(s[0] * 1.15, s[1] + 0.35, s[2] + 0.1),
          m = this.parts.fireworks?.children[a.i];
        if (m) m.visible = false;
        this.playEffect(a.type, p, playSound);
        this.smoke(p.x, p.y, p.z, 0.9, 0.35);
        this.push = 0.09;
        o.onGift?.(a);
      });
      t += duration[a.type] + 0.35;
    });
    this.later(t, () => {
      this.trembling = 0;
      o.boom?.();
      const p = this.toWorld(0, 2.2, 0.3);
      this.playEffect("bigBang", p, playSound);
      this.burst(p, 300, 4.2, ["#ff5a3c", "#ffd27a", "#fff0c8"], 190, 10);
      this.push = 0.3;
      this.launchParts();
      for (let i = 0; i < 9; i++)
        this.smoke(p.x + (Math.random() - 0.5) * 1.6, 1 + Math.random() * 2.4, p.z - 0.2, 2.6, 0.5);
    });
    this.later(t + 0.35, () => this.playEffect("crackle", this.toWorld(0, 1.7, 0.4), playSound));
    this.later(t + 3.1, () => this.setLight("dawn"));
    this.later(t + 5, () => o.end?.());
    return t + 5;
  }
  launchParts() {
    const center = V3(0, 1.7, -0.2);
    for (const k in this.parts) {
      if (k === "prop_radio" || k === "prop_broom") continue;
      const g = this.parts[k],
        strawHat = k === "hat" && g.children.length > 1;
      g.updateWorldMatrix(true, true);
      const launch = (o, v, w, strawHat) => {
        const b = new THREE.Box3().setFromObject(o),
          c = b.getCenter(V3()),
          p = new THREE.Group();
        p.position.copy(c);
        this.s.add(p);
        p.updateMatrixWorld();
        p.attach(o);
        this.flying.push({ o: p, v, w, t: 0, strawHat, de: c.clone(), tall: b.min.y - c.y });
      };
      if (strawHat) {
        const h = new THREE.Group();
        g.parent.add(h);
        h.add(...g.children.slice());
        h.updateWorldMatrix(true, true);
        launch(h, V3(), V3(), true);
        continue;
      }
      for (const o of g.children.slice()) {
        if (!o.isMesh && !o.children.length) continue;
        const b = new THREE.Box3()
            .setFromObject(o)
            .getCenter(V3())
            .sub(this.toWorld(center.x, center.y, center.z))
            .normalize(),
          f = 2.4 + Math.random() * 3.2;
        launch(
          o,
          V3(
            b.x * f + (Math.random() - 0.5) * 1.5,
            2.2 + b.y * f + Math.random() * 1.8,
            b.z * f * 0.7 + (Math.random() - 0.5),
          ),
          V3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6),
        );
      }
    }
  }
  step(dt) {
    this.t += dt;
    const c = this.c;
    for (let i = 0; i < this.queue.length; i++)
      if (this.queue[i] && this.queue[i][0] <= this.t) {
        const f = this.queue[i][1];
        this.queue[i] = null;
        f();
      }
    this.queue = this.queue.filter(Boolean);
    this.applyLight(Math.min(1, dt * 1.7));
    this.zoom += (this.zoomTarget - this.zoom) * Math.min(1, dt * 1.6);
    this.shake *= Math.exp(-dt * 5);
    if (this.shake < 0.003) this.shake = 0;
    this.flash.intensity *= Math.exp(-dt * 6);
    this.spin += (this.spinTarget - this.spin) * Math.min(1, dt * 5);
    this.world.rotation.y = this.spin + (this.reducedMotion || this.dragging ? 0 : Math.sin(this.t * 0.35) * 0.07);
    this.push = (this.push || 0) * Math.exp(-dt * 1.1);
    const am = this.reducedMotion ? 0 : 0.045 + this.push;
    this.chair.rotation.x =
      Math.sin(this.t * 1.95) * am + (this.trembling && !this.reducedMotion ? Math.sin(this.t * 46) * 0.006 : 0);
    for (const k in this.parts) {
      const g = this.parts[k],
        u = g.userData;
      if (u.bounceTime === undefined) continue;
      u.bounceTime += dt;
      const x = Math.min(1, u.bounceTime / 0.5),
        e = 1 + Math.exp(-7 * x) * Math.cos(x * 15) * -0.16;
      g.position.y = (1 - e) * 1.6;
      g.scale.setScalar(1);
      if (x >= 1) {
        g.position.y = 0;
        delete u.bounceTime;
      }
    }
    for (let i = 0; i < this.nc; i++) {
      if (c.life[i] <= 0) {
        c.a[i * 2 + 1] = 0;
        continue;
      }
      c.life[i] -= dt;
      const j = i * 3,
        d = Math.exp(-dt * 1.7);
      c.v[j] *= d;
      c.v[j + 1] = c.v[j + 1] * d - c.g[i] * dt;
      c.v[j + 2] *= d;
      c.p[j] += c.v[j] * dt;
      c.p[j + 1] += c.v[j + 1] * dt;
      c.p[j + 2] += c.v[j + 2] * dt;
      c.a[i * 2 + 1] = Math.max(0, c.life[i] / c.max[i]);
    }
    for (const a of ["position", "k", "a"]) this.dots.geometry.attributes[a].needsUpdate = true;
    this._m ||= new THREE.Matrix4();
    this._q ||= new THREE.Quaternion();
    this._1 ||= V3(1, 1, 1);
    const m = this._m,
      q = this._q,
      one = this._1;
    let moving = false;
    this.pp.forEach((p, i) => {
      if (p.on !== 1) return;
      moving = true;
      const d = Math.exp(-dt * 2.1);
      p.v.x *= d;
      p.v.z *= d;
      p.v.y = p.v.y * d - 2.6 * dt;
      p.p.addScaledVector(p.v, dt);
      p.p.x += Math.sin(this.t * 3 + i) * 0.25 * dt;
      p.r.x += p.w.x * dt;
      p.r.y += p.w.y * dt;
      const h = Math.hypot(p.p.x, p.p.z);
      if (p.p.y < 0.185 && h < 2.3) {
        p.p.y = 0.175 + (i % 9) * 0.003;
        p.r.set(-Math.PI / 2 + (rand(i) - 0.5) * 0.35, (rand(i + 3) - 0.5) * 0.35, rand(i + 8) * 6);
        p.on = 2;
      } else if (p.p.y < -3) p.on = 0;
      m.compose(p.p, q.setFromEuler(p.r), one);
      this.pm.setMatrixAt(i, m);
    });
    if (moving) this.pm.instanceMatrix.needsUpdate = true;
    this.smokes = this.smokes.filter((h) => {
      const u = h.userData;
      u.t += dt;
      const x = u.t / u.life;
      h.position.addScaledVector(u.v, dt);
      h.scale.setScalar(u.size * (0.5 + x * 1.1));
      h.material.opacity = u.op * (1 - x) * Math.min(1, x * 9);
      if (x < 1) return true;
      h.material.dispose();
      h.removeFromParent();
      return false;
    });
    this.flying = this.flying.filter((v) => {
      v.t += dt;
      const o = v.o;
      if (v.strawHat) {
        const x = Math.min(1, v.t / 3),
          end = this.toWorld(0.06, 1.42 - v.tall, 0.12),
          tall = 2.2 * 4 * x * (1 - x);
        o.position.lerpVectors(v.de, end, x * x * (3 - 2 * x));
        o.position.y += tall * (1 - x * 0.4);
        o.rotation.set(
          Math.sin(v.t * 3.2) * 0.5 * (1 - x),
          this.spin * x + v.t * 2.2 * (1 - x),
          Math.cos(v.t * 2.7) * 0.4 * (1 - x),
        );
        if (x >= 1) {
          o.rotation.set(this.chair.rotation.x, this.world.rotation.y, 0);
        }
        return true;
      }
      v.v.y -= 7.5 * dt;
      o.position.addScaledVector(v.v, dt);
      o.rotation.x += v.w.x * dt;
      o.rotation.y += v.w.y * dt;
      o.rotation.z += v.w.z * dt;
      if (o.position.y < 0.3 && Math.hypot(o.position.x, o.position.z) < 2.3 && v.v.y < 0) {
        v.v.y *= -0.38;
        v.v.x *= 0.6;
        v.v.z *= 0.6;
        v.w.multiplyScalar(0.5);
        o.position.y = 0.3;
      }
      const e = v.t < 1.3 ? 1 : Math.max(0, 1 - (v.t - 1.3) / 0.8);
      o.scale.setScalar(Math.max(0.001, e));
      if (e > 0) return true;
      this.dispose3d(o);
      o.removeFromParent();
      return false;
    });
    this.frameCamera();
  }
  draw() {
    this.r.render(this.s, this.cam);
  }
  start() {
    if (this.live) return;
    this.live = true;
    let a = performance.now();
    const f = (n) => {
      if (!this.live) return;
      requestAnimationFrame(f);
      const dt = Math.min(0.05, (n - a) / 1000);
      a = n;
      this.step(dt);
      this.draw();
    };
    requestAnimationFrame(f);
  }
  stop() {
    this.live = false;
  }
  enableSpin(el) {
    // drag to spin
    let x = null;
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button,a,input")) return;
      x = e.clientX;
      this.dragging = true;
      el.setPointerCapture?.(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      if (x === null) return;
      this.spinTarget += (e.clientX - x) * 0.009;
      x = e.clientX;
    });
    const end = () => {
      x = null;
      this.dragging = false;
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }
}

/* ---------- Thumbnails: a single piece on a transparent background ---------- */
export class ThumbStudio {
  constructor(n = 240) {
    this.n = n;
    this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.r.setSize(n, n);
    this.r.toneMapping = THREE.ACESFilmicToneMapping;
    this.s = new THREE.Scene();
    this.s.add(new THREE.HemisphereLight("#bfe0df", "#8a4a3c", 1.9));
    const a = new THREE.DirectionalLight("#ffdcb0", 3.6);
    a.position.set(-3, 5, 5);
    const b = new THREE.DirectionalLight("#6fd0cc", 1.6);
    b.position.set(4, 3, -4);
    this.s.add(a, b);
    this.c = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  }
  photo(objs, spin = -0.35, margin = 0.98, tall = 0.1) {
    const g = new THREE.Group(),
      p = new THREE.Group();
    g.add(...objs);
    p.add(g);
    this.s.add(p);
    const b = new THREE.Box3().setFromObject(g),
      c = b.getCenter(V3()),
      t = b.getSize(V3());
    g.position.sub(c);
    p.rotation.y = spin;
    const d = (Math.max(t.y, Math.hypot(t.x, t.z * 0.55)) * margin) / (2 * Math.tan((12 * Math.PI) / 180)) + t.z * 0.3;
    this.c.position.set(0, d * tall, d);
    this.c.lookAt(0, 0, 0);
    this.r.render(this.s, this.c);
    const u = this.r.domElement.toDataURL("image/png");
    g.traverse((o) => o.geometry?.dispose());
    p.removeFromParent();
    return u;
  }
  piece(category, k, color = "powder") {
    const f = PIECES[category].op[k][1];
    let o = f(color),
      v = { hair: "none" };
    if (category === "face") o = [...base(v).slice(0, 3), ...o];
    if (category === "hair") o = [...base({ hair: k }).slice(0, 3), ...PIECES.face.op.asleep[1](), ...o];
    if (k === "glasses") o = [...base(v).slice(0, 3), ...o];
    return this.photo(o, category === "face" || category === "hair" || k === "glasses" ? -0.2 : -0.35);
  }
  powder(k) {
    const t = firework(k);
    t.rotation.z = -0.25;
    return this.photo([t], 0);
  }
  end() {
    this.r.dispose();
    this.r.forceContextLoss?.();
  }
}
