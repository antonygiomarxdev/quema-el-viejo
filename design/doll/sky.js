/* The night around the viejo: a street of Nicaragua with its volcano, far and dark. It is painted once, behind the 3D,
   and again only when the light of the wishes changes it. `low` is where the ground starts, from 0 to 1; `unit` is how
   many pixels a unit of the 3D takes; `warmth` goes from 0, with no wishes, to 1; `smoke`, how awake the volcano is,
   goes from 0 to 1, on the 31st */
const hex = (c) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));
const blend = (a, b, k) => {
  const [p, q] = [hex(a), hex(b)];
  return `rgb(${p.map((x, i) => Math.round(x + (q[i] - x) * k)).join()})`;
};
const PAGE = "#0f2d35";
/** Where the mouth of the volcano is, in units of the 3D: to his right and over the ground. */
export const CRATER = { right: 1.5, up: 2.05 };
/* The same numbers every time: it is always the same street */
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/* The volcano waking up: a column of smoke that is taller each night, with the fire inside showing on its belly */
function wake(g, x0, y0, unit, k, clouds) {
  const glow = (x, y, r, stops) => {
    const light = g.createRadialGradient(x, y, 0, x, y, r);
    for (const [at, color] of stops) light.addColorStop(at, color);
    g.fillStyle = light;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  glow(x0, y0 - unit * 0.1, unit * (0.7 + 1.1 * k), [
    [0, `rgba(255,132,62,${0.75 * k})`],
    [0.3, `rgba(226,92,54,${0.36 * k})`],
    [1, "rgba(180,64,50,0)"],
  ]);
  const roll = dice(4021),
    n = Math.round(12 + 26 * k),
    tall = 0.55 + 1.05 * k;
  // from the top down, so each cloud covers the older one above it
  for (let i = n; i >= 0; i--) {
    const up = i / n,
      r = unit * (0.09 + up * (0.2 + 0.3 * k)) * (0.8 + roll() * 0.45),
      // it leans over the town, never out of the picture
      x = x0 + unit * ((roll() - 0.5) * (0.08 + up * 0.7) - 0.5 * k * up ** 1.6),
      y = y0 - unit * (0.02 + up * tall),
      fire = Math.max(0, 1 - up * 1.7) * k,
      dim = (0.55 + 0.35 * k) * (1 - up * 0.75),
      cloud = blend(clouds[Math.floor(roll() * 3)], "#ff9a55", fire * 0.75).replace("rgb", "rgba"),
      puff = g.createRadialGradient(x + r * 0.15, y + r * 0.35, r * 0.1, x, y, r);
    puff.addColorStop(0, cloud.replace(")", `,${dim})`));
    puff.addColorStop(0.7, cloud.replace(")", `,${dim * 0.72})`));
    puff.addColorStop(1, cloud.replace(")", ",0)"));
    g.fillStyle = puff;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

export function paintSky(g, w, h, { low = 0.55, unit = w / 4.75, warmth = 0, middle = 0.5, smoke = 0 } = {}) {
  const ground = h * low,
    cx = w * middle,
    k = warmth;
  // the sky, with the glow of the town on the horizon
  let s = g.createLinearGradient(0, 0, 0, ground);
  s.addColorStop(0, blend("#071a26", "#171b33", k));
  s.addColorStop(0.45, blend("#0b2733", "#2a2540", k));
  s.addColorStop(0.8, blend("#123a43", "#5a3a45", k));
  s.addColorStop(1, blend("#1c4c52", "#99583f", k));
  g.fillStyle = s;
  g.fillRect(0, 0, w, ground + 1);
  const roll = dice(77);
  for (let i = 0; i < 90; i++) {
    const [x, y, r] = [roll() * w, roll() ** 1.5 * ground * 0.8, roll()];
    g.fillStyle = `rgba(214,232,228,${(0.1 + r * r * 0.5) * (1 - k * 0.55)})`;
    g.beginPath();
    g.arc(x, y, (0.35 + r * r * 0.9) * (unit / 84), 0, 7);
    g.fill();
  }
  // the volcano, with a thread of smoke
  const vx = cx + unit * CRATER.right,
    vy = ground - unit * CRATER.up;
  for (let i = 0; i < 7; i++) {
    const [x, y, r] = [
      vx + unit * (0.05 + i * 0.13 + i * i * 0.012),
      vy - unit * (0.1 + i * 0.13),
      unit * (0.16 + i * 0.075),
    ];
    const puff = g.createRadialGradient(x, y, 0, x, y, r);
    puff.addColorStop(
      0,
      blend("#5f8f92", "#e0a07e", k)
        .replace("rgb", "rgba")
        .replace(")", `,${0.3 - i * 0.034})`),
    );
    puff.addColorStop(1, "rgba(120,150,150,0)");
    g.fillStyle = puff;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  if (smoke)
    wake(g, vx, vy, unit, smoke, k > 0.5 ? ["#7a5a68", "#8f6b74", "#a87f80"] : ["#446a71", "#567b80", "#6d9093"]);
  const top = blend("#2b626b", "#93596a", k),
    foot = blend("#164049", "#6a4348", k),
    lit = g.createLinearGradient(vx, vy, vx + unit * 0.5, ground);
  lit.addColorStop(0, top);
  lit.addColorStop(1, foot);
  g.fillStyle = lit;
  g.beginPath();
  g.moveTo(vx - unit * 5, ground + 2);
  g.bezierCurveTo(vx - unit * 2.3, ground - unit * 0.2, vx - unit * 0.95, ground - unit * 0.75, vx - unit * 0.2, vy);
  g.quadraticCurveTo(vx - unit * 0.05, vy + unit * 0.07, vx + unit * 0.05, vy + unit * 0.03);
  g.quadraticCurveTo(vx + unit * 0.13, vy - unit * 0.03, vx + unit * 0.2, vy + unit * 0.05);
  g.bezierCurveTo(
    vx + unit * 0.95,
    ground - unit * 0.8,
    vx + unit * 2.2,
    ground - unit * 0.25,
    vx + unit * 5,
    ground + 2,
  );
  g.fill();
  // its folds, on the side away from the light
  g.fillStyle = blend("#113740", "#4b3140", k);
  for (const [x, y, wide, long] of [
    [0.16, 0.16, 0.5, 1.5],
    [0.5, 0.62, 0.42, 1.25],
    [-0.12, 0.4, -0.22, 1.1],
  ]) {
    g.globalAlpha = 0.34;
    g.beginPath();
    g.moveTo(vx + unit * x, vy + unit * y);
    g.quadraticCurveTo(
      vx + unit * (x + wide * 0.55),
      vy + unit * (y + long * 0.5),
      vx + unit * (x + wide * 1.9),
      vy + unit * (y + long),
    );
    g.quadraticCurveTo(vx + unit * (x + wide * 0.35), vy + unit * (y + long * 0.8), vx + unit * x, vy + unit * y);
    g.fill();
  }
  g.globalAlpha = 1;
  // the last two nights, a thread of lava comes down
  if (smoke > 0.5)
    for (const [wide, color] of [
      [0.16, "rgba(255,110,50,0.22)"],
      [0.055, "rgba(255,150,70,0.95)"],
    ]) {
      const down = (smoke - 0.5) * 2;
      g.strokeStyle = color;
      g.lineWidth = unit * wide;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(vx, vy + unit * 0.04);
      g.bezierCurveTo(
        vx - unit * 0.02,
        vy + unit * 0.3 * down,
        vx - unit * 0.2,
        vy + unit * 0.45 * down,
        vx - unit * 0.2,
        vy + unit * 0.85 * down,
      );
      g.stroke();
    }

  // two rows of houses, with their tile roofs, a few trees and the light posts of the street
  const row = (seed, base, size, wall, tiles, edge, windows) => {
    const next = dice(seed);
    for (let i = 0; i < 3; i++) next();
    let x = cx - Math.ceil(cx / unit + 1) * unit;
    while (x < w + unit) {
      const wide = unit * size * (0.85 + next() * 0.8),
        tall = unit * size * (0.38 + next() * 0.2),
        roof = unit * size * (0.17 + next() * 0.1),
        kind = next();
      if (kind < 0.22) {
        g.fillStyle = tiles;
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          g.arc(
            x + wide * (0.12 + 0.09 * i),
            base - tall * (0.8 + 0.75 * Math.sin(i * 0.4) * (0.7 + 0.5 * next())),
            wide * 0.15,
            0,
            7,
          );
          g.fill();
        }
        g.beginPath();
        g.ellipse(x + wide * 0.48, base - tall * 0.9, wide * 0.42, tall * 0.55, 0, 0, 7);
        g.fill();
        g.fillRect(x, base - tall * 0.7, wide, tall * 0.7 + 2);
      } else {
        g.fillStyle = wall;
        g.fillRect(x, base - tall, wide, tall + 2);
        g.fillStyle = tiles;
        g.beginPath();
        g.moveTo(x - wide * 0.05, base - tall + unit * 0.02);
        g.lineTo(x + wide * 0.1, base - tall - roof);
        g.lineTo(x + wide * 0.9, base - tall - roof);
        g.lineTo(x + wide * 1.05, base - tall + unit * 0.02);
        g.fill();
        g.strokeStyle = edge;
        g.lineWidth = Math.max(1, unit * 0.012);
        g.beginPath();
        g.moveTo(x + wide * 0.1, base - tall - roof);
        g.lineTo(x + wide * 0.9, base - tall - roof);
        g.moveTo(x - wide * 0.05, base - tall + unit * 0.02);
        g.lineTo(x + wide * 1.05, base - tall + unit * 0.02);
        g.stroke();
        const doors = Math.round(wide / unit / size / 0.34);
        for (let i = 0; i < doors; i++) {
          const on = next(),
            wide1 = unit * size * 0.13,
            a = x + (wide * (i + 0.5)) / doors - wide1 / 2,
            b = base - tall * 0.74,
            high = tall * (i % 2 ? 0.74 : 0.44);
          if (on < windows) {
            const [mx, my, r] = [a + wide1 / 2, b + high / 2, unit * size * 0.42];
            const lamp = g.createRadialGradient(mx, my, 0, mx, my, r);
            lamp.addColorStop(0, "rgba(255,176,90,.3)");
            lamp.addColorStop(1, "rgba(255,176,90,0)");
            g.fillStyle = lamp;
            g.fillRect(mx - r, my - r, r * 2, r * 2);
          }
          g.fillStyle = on < windows ? (on < windows * 0.5 ? "#ffd592" : "#eda55c") : edge;
          g.globalAlpha = on < windows ? 1 : 0.45;
          g.beginPath();
          g.roundRect(a, b, wide1, high, [wide1 * 0.5, wide1 * 0.5, 0, 0]);
          g.fill();
          g.globalAlpha = 1;
        }
      }
      x += wide * (1.03 + next() * 0.08);
    }
  };
  g.fillStyle = blend("#0a2229", "#33242f", k);
  g.fillRect(0, ground, w, h - ground);
  row(
    1301,
    ground,
    0.5,
    blend("#153a43", "#5c3e48", k),
    blend("#0f3039", "#442e3d", k),
    blend("#245560", "#b0704f", k),
    0.16 + k * 0.45,
  );
  row(
    4711,
    ground + unit * 0.13,
    0.74,
    blend("#0f313a", "#443040", k),
    blend("#0a252d", "#2c2233", k),
    blend("#1f4c56", "#c07a48", k),
    0.2 + k * 0.6,
  );

  // the street, that ends up being the plain color of the page
  s = g.createLinearGradient(0, ground, 0, ground + unit * 1.6);
  s.addColorStop(0, blend("#0a2229", "#33242f", k));
  s.addColorStop(0.4, blend("#0d2830", "#1f2832", k));
  s.addColorStop(1, PAGE);
  g.fillStyle = s;
  g.fillRect(0, ground + unit * 0.12, w, h - ground);
}
