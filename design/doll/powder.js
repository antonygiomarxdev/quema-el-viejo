/* The local gunpowder. To add one, copy an entry: everything it needs goes there.
   name    what people call it
   weight  when it goes off at midnight: small ones first, the biggest last
   long    how many seconds it lasts
   piece   its shape, standing at 0,0,0. About 0.2 wide and up to 0.9 tall
   play    `fx` draws, `p` is where it stands, and `sound(name)` plays one from sound.js. Save the strong light for the end */
import * as THREE from "three";
import { ball, gold, limb, part, ring, satin, turned, V, wick } from "./shapes.js";

const GOLD = ["#ffd27a", "#fff0c8", "#ff9a4a"],
  EMBER = ["#ff7a4c", "#ffd27a", "#fff0c8"];
const jitter = (n) => (Math.random() - 0.5) * n;
const near = (p, x, y = x, z = x) => p.clone().add(V(jitter(x), jitter(y), jitter(z)));

/* A string of triquitracas along a path */
function strip(path, n, color, size = 1) {
  const o = [],
    c = satin(color),
    w = satin("#f4eee0", 0.5),
    up = V(0, 1, 0),
    q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const a = path.getPointAt(i / (n - 1)),
      t = path.getTangentAt(i / (n - 1)),
      m = part(new THREE.CapsuleGeometry(0.03 * size, 0.1 * size, 3, 8), i % 6 === 5 ? w : c, a.x, a.y, a.z);
    m.quaternion.copy(q.setFromUnitVectors(up, V(-t.z, 0.35, t.x).normalize()));
    o.push(m);
  }
  return [...o, part(new THREE.TubeGeometry(path, n * 2, 0.012 * size, 6), gold())];
}
const COIL = new THREE.CatmullRomCurve3(
  Array.from({ length: 50 }, (_, i) => {
    const t = i / 49,
      a = t * Math.PI * 4.6;
    return V(Math.sin(a) * (0.09 + t * 0.15), 0.05 + (1 - t) * 0.05, Math.cos(a) * (0.09 + t * 0.15));
  }),
);

export const POWDER = {
  crackle: {
    name: "Triquitraca",
    color: "#a8332a",
    weight: 1,
    long: 1.3,
    piece: (c) => [
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2,
          q = i < 6 ? 0.105 : 0;
        return part(new THREE.CapsuleGeometry(0.047, 0.2, 4, 12), satin(c), Math.sin(a) * q, 0.15, Math.cos(a) * q);
      }),
      ring(0.158, 0.1),
      ring(0.158, 0.2),
      wick(0.27),
    ],
    // many dry little bangs jumping around
    play: (fx, p, sound) => {
      for (let i = 0; i < 18; i++)
        fx.later(i * 0.05 + Math.random() * 0.09, () => {
          const q = near(p, 1.1, 0.5, 0.9);
          q.y = Math.max(0.1, q.y - 0.15);
          fx.burst(q, 16, 2, GOLD, 2, 9, 0.75 * (i % 3 ? 0.3 : 0.7));
          if (i % 4 === 0) fx.smoke(q, 0.5, 0.3);
          sound("snap");
        });
    },
  },
  triangle: {
    name: "Triángulo",
    color: "#4d6d96",
    weight: 2,
    long: 0.7,
    piece: (c) => {
      const s = new THREE.Shape(),
        k = 0.05;
      s.moveTo(-0.24 + k, 0);
      s.lineTo(0.24 - k, 0);
      s.quadraticCurveTo(0.24, 0, 0.215, k);
      s.lineTo(0.03, 0.37);
      s.quadraticCurveTo(0, 0.42, -0.03, 0.37);
      s.lineTo(-0.215, k);
      s.quadraticCurveTo(-0.24, 0, -0.24 + k, 0);
      const g = new THREE.ExtrudeGeometry(s, {
          depth: 0.1,
          bevelEnabled: true,
          bevelSize: 0.02,
          bevelThickness: 0.025,
          bevelSegments: 4,
          curveSegments: 6,
        }).translate(0, 0.02, -0.05),
        z = 0.079;
      const fold = (a, b) =>
        limb(
          [
            [...a, z],
            [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z],
            [...b, z],
          ],
          [0.008, 0.008, 0.008],
          gold(),
          { rad: 6, seg: 8 },
        );
      return [part(g, satin(c, 0.5)), fold([-0.2, 0.05], [0.08, 0.27]), fold([0.2, 0.05], [-0.08, 0.27]), wick(0.42)];
    },
    // a single dry bang and bits of paper
    play: (fx, p, sound) => {
      fx.later(0.18, () => {
        fx.burst(p, 130, 4, ["#fff0c8", "#ffd27a", "#9fc4ff"], 40, 11, 0.9);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.283;
          fx.comet(p, V(Math.cos(a) * 3.4, 1.4 + (i % 2) * 1.2, Math.sin(a) * 3.4), i % 2 ? "#ffd27a" : "#9fc4ff", {
            life: 0.45,
            tail: 0.3,
          });
        }
        fx.ring(V(p.x, 0.05, p.z), 1.7);
        for (let i = 0; i < 3; i++) fx.smoke(near(p, 0.4), 0.9, 0.35);
        sound("crack");
      });
    },
  },
  zigzag: {
    name: "Cachiflín",
    color: "#4a7f74",
    weight: 3,
    long: 1.8,
    piece: (c) => [
      limb(
        [
          [-0.2, 0.1, 0],
          [0, 0.17, 0],
          [0.18, 0.27, 0],
        ],
        [0.062, 0.066, 0.062],
        satin(c),
      ),
      ball(0.05, gold(), 0.2, 0.285, 0, [1, 1, 1], 16),
      limb(
        [
          [-0.2, 0.1, 0],
          [-0.3, 0.06, 0.08],
          [-0.38, 0.09, -0.06],
          [-0.48, 0.05, 0.06],
          [-0.55, 0.07, 0],
        ],
        [0.013, 0.013, 0.013, 0.012, 0.01],
        gold(),
        { rad: 8, seg: 40 },
      ),
      limb(
        [
          [0.0, 0.0, 0.05],
          [0.0, 0.08, 0.02],
          [0.0, 0.12, 0],
        ],
        [0.012, 0.012, 0.012],
        gold(),
        { rad: 6, seg: 8 },
      ),
      limb(
        [
          [0.0, 0.0, -0.05],
          [0.0, 0.08, -0.02],
          [0.0, 0.12, 0],
        ],
        [0.012, 0.012, 0.012],
        gold(),
        { rad: 6, seg: 8 },
      ),
    ],
    // runs in zigzag on the ground, with a tail of sparks
    play: (fx, p, sound) => {
      const turns = [
          [p.x, p.z],
          [-1.15, 1.15],
          [-0.7, 0.75],
          [-0.25, 1.4],
          [0.15, 0.85],
          [0.62, 1.45],
          [1.0, 0.8],
          [1.35, 1.05],
        ],
        q = V(p.x, 0.1, p.z),
        n = 64;
      sound("buzz");
      for (let i = 0; i < n; i++)
        fx.later(i * 0.025, () => {
          const k = (i / n) * (turns.length - 1),
            a = turns[Math.floor(k)],
            b = turns[Math.floor(k) + 1],
            f = k % 1;
          q.set(a[0] + (b[0] - a[0]) * f, 0.1, a[1] + (b[1] - a[1]) * f);
          fx.spark(q.x, q.y, q.z, 0, 0, 0, "#fff0c8", 22, 0.12, 0);
          for (let j = 0; j < 6; j++)
            fx.spark(
              q.x,
              q.y,
              q.z,
              (a[0] - b[0]) * 1.4 + jitter(0.7),
              0.5 + Math.random() * 1.1,
              (a[1] - b[1]) * 1.4 + jitter(0.7),
              GOLD[j % 3],
              8,
              0.4 + Math.random() * 0.5,
              3,
            );
          if (i % 5 === 0) fx.smoke(q.clone(), 0.42, 0.28, 0.6);
          fx.warm(q, 0.4);
        });
      fx.later(1.62, () => {
        fx.burst(q, 80, 2.6, GOLD, 10, 9, 0.8);
        fx.ring(q, 0.9);
        sound("pop");
      });
    },
  },
  fountain: {
    name: "Volcán",
    color: "#b98338",
    weight: 4,
    long: 2,
    piece: (c) => [
      turned(
        [
          [0, 0],
          [0.19, 0],
          [0.21, 0.025],
          [0.19, 0.08],
          [0.05, 0.42],
          [0.0, 0.45],
        ],
        satin(c),
        48,
      ),
      ring(0.165, 0.14),
      wick(0.44),
    ],
    // a fountain that rises and falls
    play: (fx, p, sound) => {
      sound("hiss");
      for (let i = 0; i < 84; i++)
        fx.later(i * 0.023, () => {
          const h = Math.sin((i / 84) * Math.PI) ** 0.7;
          for (let j = 0; j < 10 * fx.amount; j++)
            fx.spark(
              p.x,
              p.y,
              p.z,
              jitter(1.7) * h,
              (1 + Math.random() * 0.6) * 5.6 * h,
              jitter(1.6) * h,
              GOLD[j % 3],
              8,
              0.7 + Math.random() * 0.7,
              5,
            );
          if (i % 7 === 0) fx.smoke(p.clone().add(V(0, 1.6 * h, 0)), 0.9, 0.22);
          if (h > 0.6 && i % 2) {
            const q = p.clone().add(V(jitter(1.3), 1.4 + Math.random() * 1.3, jitter(0.8)));
            fx.spark(q.x, q.y, q.z, 0, 0, 0, "#ffffff", 11, 0.09, 0);
          }
          fx.warm(p.clone().add(V(0, 0.7 * h, 0)), 0.42 * h);
        });
    },
  },
  romanCandle: {
    name: "Candela romana",
    color: "#dccdb0",
    weight: 5,
    long: 2,
    piece: (c) => [
      turned(
        [
          [0, 0],
          [0.075, 0],
          [0.085, 0.02],
          [0.085, 0.66],
          [0.07, 0.69],
          [0, 0.69],
        ],
        satin(c),
        40,
      ),
      ring(0.087, 0.1),
      ring(0.087, 0.58),
      wick(0.69),
    ],
    // balls of light, one by one
    play: (fx, p, sound) => {
      const colors = ["#ff9aa0", "#9fb8ff", "#ffd27a", "#8fe0c8", "#ff8a5c"];
      for (let i = 0; i < 5; i++)
        fx.later(i * 0.34, () => {
          sound("launch");
          fx.smoke(p, 0.5, 0.3);
          fx.burst(p.clone().add(V(0, 0.35, 0)), 14, 1.4, GOLD, 0, 7, 1);
          fx.comet(p.clone().add(V(0, 0.4, 0)), V((i - 2) * 1.15, 6.6, -0.3), colors[i], {
            life: 0.62,
            g: 4,
            size: 17,
            tail: 0.5,
            drag: 1.1,
            end: (q) => {
              fx.shell(q, 1.7, [colors[i], "#fff0c8"], { n: 16, light: 0.36, size: 7 });
              sound("pop");
            },
          });
        });
    },
  },
  rocket: {
    name: "Cohete",
    color: "#a2483b",
    weight: 6,
    long: 1.4,
    piece: (c) => [
      turned(
        [
          [0, 0.34],
          [0.085, 0.34],
          [0.092, 0.36],
          [0.092, 0.72],
          [0.1, 0.74],
          [0.0, 0.94],
        ],
        satin(c),
        40,
      ),
      part(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), gold(), 0, 0.25, 0),
      ring(0.094, 0.42),
      ring(0.094, 0.68),
    ],
    // goes up with its stick and opens at the top
    play: (fx, p, sound) => {
      const top = V(p.x * 0.6, 4.7, p.z * 0.3 - 0.8);
      sound("whistle");
      for (let i = 0; i < 30; i++)
        fx.later(i * 0.021, () => {
          const q = p.clone().lerp(top, (i / 30) ** 1.3);
          fx.spark(q.x, q.y, q.z, 0, 0, 0, "#fff0c8", 18, 0.12, 0);
          for (let j = 0; j < 6; j++)
            fx.spark(
              q.x,
              q.y,
              q.z,
              jitter(0.5),
              -1.4 - Math.random() * 1.5,
              jitter(0.3),
              GOLD[j % 3],
              7,
              0.45 + Math.random() * 0.4,
            );
          if (i % 4 === 0) fx.smoke(q, 0.45, 0.3, 0.3);
          fx.warm(q, 0.3);
        });
      fx.later(0.66, () => {
        fx.shell(top, 4.4, ["#ff8f7a", "#ffd27a", "#ffc0a0"], { n: 46, paper: 18, light: 0.7, size: 10 });
        sound("burst");
      });
    },
  },
  strip: {
    name: "Carga cerrada",
    color: "#a8332a",
    weight: 7,
    long: 3,
    piece: (c) => strip(COIL, 30, c),
    laid: (c, path) => strip(path, 58, c, 1.05),
    // bangs in a chain, faster and faster, with a big one at the end
    play: (fx, p, sound, path) => {
      const n = 40;
      let t = 0;
      for (let i = 0; i < n; i++) {
        t += 0.13 * (1 - (i / n) * 0.8);
        fx.later(t, () => {
          const q = path ? path(i / n) : near(p, 0.5, 0.2, 0.5);
          q.y = Math.max(0.12, q.y);
          fx.burst(q, 24, 2.6, EMBER, i % 2 ? 3 : 0, 11, 0.4);
          if (i % 3 === 0) fx.smoke(q, 0.8, 0.34);
          sound(i % 3 ? "snap" : "pop");
        });
      }
      fx.later(t + 0.16, () => {
        const q = path ? path(1) : p.clone();
        fx.shell(q, 3.6, EMBER, { n: 30, paper: 30, light: 0.8 });
        fx.ring(V(q.x, 0.05, q.z), 2);
        for (let i = 0; i < 4; i++) fx.smoke(near(q, 0.7), 1.3, 0.4);
        fx.shake = fx.calm < 1 ? 0 : 0.05;
        sound("burst");
      });
    },
  },
  bigBang: {
    name: "Mata suegra",
    color: "#5b3a63",
    weight: 8,
    long: 2,
    piece: (c) => [
      turned(
        [
          [0, 0],
          [0.19, 0],
          [0.225, 0.035],
          [0.225, 0.47],
          [0.19, 0.505],
          [0, 0.505],
        ],
        satin(c),
        56,
      ),
      ring(0.227, 0.09),
      ring(0.227, 0.125),
      ring(0.227, 0.38),
      ring(0.227, 0.415),
      wick(0.5),
    ],
    // a pause, and then the blast that shakes everything
    play: (fx, p, sound) => {
      // the sparks gather inwards
      for (let i = 0; i < 44; i++)
        fx.later(i * 0.022, () => {
          const a = Math.random() * 6.283,
            r = 1.7 * (1 - i / 60),
            q = V(p.x + Math.cos(a) * r, p.y + 0.2 + Math.random() * 1.2, p.z + Math.sin(a) * r);
          fx.spark(q.x, q.y, q.z, (p.x - q.x) * 3.4, (p.y - q.y) * 3.4, (p.z - q.z) * 3.4, GOLD[i % 3], 7, 0.32, 0);
          fx.warm(p, (i / 44) * 0.35);
        });
      fx.later(1.2, () => {
        fx.burst(p, 340, 7, EMBER, 50, 14, 1);
        for (let i = 0; i < 26 * fx.amount; i++) {
          const a = i * 2.4,
            up = 1.5 + Math.random() * 5;
          fx.comet(p, V(Math.cos(a) * 4.6, up, Math.sin(a) * 4.6), EMBER[i % 3], {
            life: 0.9,
            g: 5,
            tail: 0.6,
            size: 11,
          });
        }
        fx.ring(V(p.x, 0.05, p.z), 3.4);
        fx.later(0.1, () => fx.ring(V(p.x, 0.05, p.z), 2.3, "#ff9a5a"));
        fx.shake = fx.calm < 1 ? 0 : 0.24;
        fx.near?.(p, 14);
        for (let i = 0; i < 9; i++) fx.smoke(near(p, 1.4, 1, 0.8), 2.2, 0.42);
        sound("quake");
      });
    },
  },
};
/* At midnight they go from smallest to biggest */
export const byWeight = (type) => POWDER[type]?.weight ?? 0;
