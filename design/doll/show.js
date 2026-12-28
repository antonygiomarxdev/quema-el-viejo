/* What is seen in the burn. The times come from program.js, and here is what happens at each one: `cuesOf` returns
   [second, what to do], in order, and scene.js runs each one when its time comes.
   `s` is the scene and `fx` its effects. For chance, only `random()`: that way every phone sees the same */
import { POWDER } from "./powder.js";
import { nextSeed, random } from "./random.js";
import { V } from "./shapes.js";

const HOT = ["#ff7a4c", "#ffd27a", "#fff0c8"],
  GOLD = ["#ffd27a", "#fff0c8", "#ff9a4a"];
/* The colors of the sky, in pairs that look good at night */
const SKY = [
  ["#ff8f9c", "#ffd27a"],
  ["#7fe0c4", "#fff0c8"],
  ["#8fb0ff", "#ffc0d8"],
  ["#ffd27a", "#ff8a5c"],
  ["#d79bff", "#ffd9a0"],
];
/* How long a little light takes to get to the gunpowder and light it */
const LIGHTING = 0.35;
/* At most this many are drawn in each volley: with 500 it can't weigh more than with 12 */
const DRAWN = 4;
const any = (n) => (random() - 0.5) * n;
const around = (p, x, y = x, z = x) => p.clone().add(V(any(x), any(y), any(z)));

/* Where the light comes out of him: [x, y, z] and which way */
const SEAMS = [
  [0, 2.32, -0.1, 0, 1],
  [-0.95, 0.95, 0.5, -1, 0.3],
  [0.95, 0.95, 0.5, 1, 0.3],
  [0, 1.4, 0.45, 0, 0.6],
  [-0.5, 2.1, -0.2, -0.7, 0.8],
  [0.5, 2.1, -0.2, 0.7, 0.8],
];

/* The points that draw a text, `wide` across and centered on `p` */
export function dotsOf(text, p, wide, n) {
  const c = document.createElement("canvas"),
    x = c.getContext("2d", { willReadFrequently: true }),
    font = '100px "Bagel Fat One", system-ui, sans-serif';
  x.font = font;
  const w = Math.ceil(x.measureText(text).width);
  c.width = w;
  c.height = 130;
  x.font = font;
  x.textBaseline = "middle";
  x.fillText(text, 0, 65);
  const { data } = x.getImageData(0, 0, w, 130),
    inside = [];
  for (let j = 0; j < 130; j++) for (let i = 0; i < w; i++) if (data[(j * w + i) * 4 + 3] > 128) inside.push([i, j]);
  if (!inside.length) return [];
  // spread evenly: a grid with room for as many points as asked
  const step = Math.sqrt(inside.length / n),
    dots = [];
  for (const [i, j] of inside)
    if (i % step < 1 && j % step < 1) {
      const loose = () => any(step * 0.7); // on a perfect grid it looks like a screen, not like lights
      dots.push(V(p.x + ((i + loose() - w / 2) / w) * wide, p.y - ((j + loose() - 65) / w) * wide, p.z + any(0.05)));
    }
  return dots;
}

export function cuesOf(s, gifts, program, o) {
  const { fx } = s,
    { sound = () => {}, seed = nextSeed(), year = nextYear() } = o,
    { turns, swell, silence, boom, dawn, end } = program,
    calm = fx.calm < 1,
    cues = [],
    cue = (at, f) => cues.push([at, f, `${seed} ${cues.length}`]),
    at = (x, y, z) => s.world.localToWorld(V(x, y, z)),
    // a place in the sky: `x` from -1 to 1 and `y` from 0, the ground, to 1, the top of the screen
    sky = (x, y, z = -2.6) => {
      const { wide, low, tall } = s.view();
      return V((x * wide) / 2, low + tall * y, z);
    };

  /* ---------- Midnight: the fire reaches him while the whole neighborhood goes off ---------- */
  const first = turns[0]?.at ?? swell;
  cue(0, () => {
    s.trembling = 1;
    s.look({ wide: 5.1, foot: 0.13 }, 1.6);
    const p = V(0, 0.08, 0);
    // a crown of sparks around the base
    for (let i = 0; i < 90 * fx.amount; i++) {
      const a = (i / 90) * 6.283 + any(0.1),
        x = Math.cos(a),
        z = Math.sin(a);
      fx.later((i % 10) * 0.012, () =>
        fx.spark(x * 2, 0.05, z * 2, x * 0.6, 1.6 + random() * 2.2, z * 0.6, GOLD[i % 3], 8, 0.6 + random() * 0.7, 2.6),
      );
    }
    fx.ring(p, 3.4);
    fx.light(V(0, 0.6, 1.4), 0.6, 4);
    s.jolt(0, 0.6);
    sound("crack");
  });
  // far away, behind him, the rest of Nicaragua: all at once at first, and then one here and there
  const horizon = (i) => () => {
    const p = sky(-0.95 + ((i * 0.618) % 1) * 1.9, 0.3 + random() * 0.45, -9),
      colors = SKY[i % SKY.length],
      n = 60 * fx.amount * fx.calm,
      f = 3.2 + random() * 2;
    for (let j = 0; j < n; j++) {
      const a = random() * 6.283,
        b = Math.acos(2 * random() - 1),
        k = f * (0.8 + random() * 0.25);
      fx.spark(
        p.x,
        p.y,
        p.z,
        Math.sin(b) * Math.cos(a) * k,
        Math.cos(b) * k,
        Math.sin(b) * Math.sin(a) * k,
        colors[j % 2],
        14 + random() * 12,
        0.9 + random() * 0.8,
        0.6,
      );
    }
    s.tintRim(colors[0], calm ? 0.8 : 2.6);
    sound("far", 0.3 + random() * 0.45);
  };
  for (let i = 0; i < 15; i++) cue(0.2 + i * 0.27, horizon(i));
  for (let t = 5.4, i = 15; t < swell - 0.5; t += 1.5, i++) cue(t + ((i * 0.38) % 1) * 0.7, horizon(i));
  // a line of little lights climbs up his jacket to his hat, and he follows it with his eyes
  for (let i = 0; i < 90; i++)
    cue(1 + (i / 90) * (first - 1.4), () => {
      const k = i / 90,
        a = 1.2 + k * 11,
        r = 1.55 - k * 1.05,
        p = at(Math.sin(a) * r, 0.1 + k * 3.35, -0.35 + Math.cos(a) * r);
      for (let j = 0; j < 5 * fx.amount; j++)
        fx.spark(p.x, p.y, p.z, any(0.5), 0.2 + random() * 0.6, any(0.5), GOLD[j % 3], 7, 0.5 + random() * 0.9, 1);
      fx.spark(p.x, p.y, p.z, 0, 0, 0, "#fff4d8", 17, 0.09, 0);
      fx.warm(p, 0.26);
      if (i % 4 === 0) s.watch(p);
    });
  cue(1, () => sound("hiss", 0.7));

  /* ---------- The gunpowder, from the smallest to the biggest ---------- */
  const total = Math.max(1, gifts.length);
  let done = 0;
  turns.forEach((turn, n) => {
    const some = distinct(turn.gifts, gifts).slice(0, DRAWN),
      room = Math.max(0, turn.long - LIGHTING - 1.6);
    some.forEach((i, j) => {
      const w = POWDER[gifts[i].type] ?? Object.values(POWDER)[0],
        when = turn.at + (j / some.length) * room,
        side = [1, -1, 0.6, -0.6][(n + j) % 4];
      const place = () => {
        const mesh = i < s.powder.length ? s.powder[i] : null;
        if (mesh?.userData.path) return { mesh, path: mesh.userData.path, p: mesh.userData.path(0.5) };
        if (mesh) return { mesh, p: mesh.getWorldPosition(V()).add(V(0, 0.3, 0)) };
        return { p: at(side * 1.35, 0.3, 0.9) };
      };
      // a little light jumps to the next one and lights it
      cue(when, () => {
        const { p } = place(),
          from = at(any(0.5), 1.7, 0.5);
        s.watch(p);
        if (w.weight >= 8) s.look({ wide: 4.5, foot: 0.15 }, 2.2);
        fx.comet(
          from,
          p
            .clone()
            .sub(from)
            .multiplyScalar(1 / LIGHTING)
            .add(V(0, 0.9, 0)),
          "#ffd27a",
          {
            life: LIGHTING,
            g: 5,
            drag: 0.01,
            size: 8,
            tail: 0.35,
          },
        );
      });
      cue(when + LIGHTING, () => {
        const { mesh, path, p } = place();
        if (mesh) mesh.visible = false;
        s.look({ wide: 5.1, foot: 0.13 }, 2.4);
        s.sway = 0.4 + w.weight * 0.05;
        s.jolt(p.x, Math.min(1, w.weight / 8), w.bang ?? 0.15);
        w.play(fx, p, sound, { mesh, path });
        fx.smoke(p, 0.8, 0.3);
        o.onGift?.(gifts[i], i);
      });
    });
    // whoever doesn't fit on screen still goes off, all around
    const rest = turn.gifts.filter((i) => !some.includes(i));
    const extra = Math.min(10, rest.length);
    for (let j = 0; j < extra; j++)
      cue(turn.at + LIGHTING + (j / extra) * (turn.long - 0.8), () => {
        const a = random() * 6.283,
          p = V(Math.cos(a) * 2.1, 0.25 + random() * 0.5, Math.sin(a) * 1.5 - 0.3);
        fx.burst(p, 26, 2.2, HOT, 2, 8, 0.3);
        sound("snap", 0.6);
      });
    for (const i of rest) cue(turn.at + LIGHTING, () => o.onGift?.(gifts[i], i));
    // between one and the next there are always little lights in the air, and more and more light inside him
    cue(turn.at + LIGHTING, () => {
      done += turn.gifts.length;
      const full = done / total;
      s.swellTo = 0.13 * full;
      s.inside = Math.max(0, (full - 0.4) / 0.6) * 0.2;
      fx.embers(turn.long, 9);
    });
  });
  // from the middle on, his seams give him away
  const half = turns[Math.floor(turns.length / 2)]?.at ?? swell;
  for (let t = half; t < swell; t += 0.16)
    cue(t, () => leak(s, 0.5 + ((t - half) / (swell - half + 0.1)) * 0.6, 3, at));

  /* ---------- He swells, and then nothing ---------- */
  cue(swell, () => {
    s.swellTo = 0.3;
    s.trembling = 5;
    s.look({ wide: 3.7, foot: 0.1 }, 1.1);
    s.watch(null);
    s.motion.stare = 1;
    s.lightTo("hush", 1.8);
    sound("hiss");
  });
  const steps = Math.round((silence - swell) / 0.045);
  for (let i = 0; i < steps; i++)
    cue(swell + 0.1 + i * 0.045, () => {
      const k = i / steps;
      s.inside = 0.12 + k * 0.33;
      leak(s, 1 + k * 1.8, 7, at);
      if (i % 3 === 0) fx.throw(fx.straw, at(...SEAMS[i % 6]), 2);
      if (i % 6 === 0) fx.smoke(at(...SEAMS[i % 6]), 0.6, 0.3);
    });
  cue(silence, () => {
    // everything stops at once: the light, the shaking and the noise
    s.trembling = 0;
    s.inside = 0.07;
    s.swellTo = 0.26;
    s.look({ wide: 3.3, foot: 0.08 }, 0.9);
    s.lightTo("black", 0.35);
    s.motion.stare = 0.55;
    o.quiet?.();
  });
  cue(silence + (boom - silence) * 0.42, () => {
    s.motion.blink = 0; // he blinks once
  });

  /* ---------- He bursts ---------- */
  // whatever floats around him goes up with the blast
  cue(boom, () => {
    s.leaving = 1 / 3.4;
  });
  const big = Math.min(1, gifts.length / 9);
  cue(boom, () => {
    s.trembling = s.inside = 0;
    s.motion.stare = 0;
    s.lightTo("night", 0.5);
    s.look({ wide: 6, foot: 0.12 }, 7);
    o.boom?.();
    const p = at(0, 1.7, 0.2);
    sound("boom");
    fx.shake = calm ? 0 : 0.2;
    fx.burst(p, 420, 8, HOT, 110, 14, 2);
    for (const q of [at(0, 2.8, -0.4), at(-0.8, 1.4, 0), at(0.8, 1.4, 0), at(0, 1, 0.8)]) {
      fx.burst(q, 60, 4.6, HOT, 22, 10);
      for (let i = 0; i < 32 * fx.calm * fx.amount; i++) fx.throw(fx.straw, q, 4.6);
    }
    fx.shell(p, 6.2, HOT, { n: 54, light: 1, size: 12 });
    fx.ring(V(0, 0.05, 0), 4.6);
    fx.later(0.12, () => fx.ring(V(0, 0.05, 0), 3.2, "#ff9a5a"));
    fx.toward(p, s.cam.position, 26);
    for (let i = 0; i < 14; i++)
      fx.smoke(p.clone().add(V(((i % 5) - 2) * 0.5, Math.floor(i / 5) * 0.75 - 0.9, -0.3)), 2.1, 0.42);
    if (!s.reduced) s.slow = 1.15; // everything hangs in the air for a moment
    s.launch();
  });

  /* ---------- The sky answers ---------- */
  const writing = dawn - 5.2, // when the year shows up
    shells = Math.round((3 + big * 6) * (calm ? 0.5 : 1)),
    room = writing - boom - 1.7;
  for (let i = 0; i < shells; i++) {
    const last = i === shells - 1,
      k = shells > 1 ? i / (shells - 1) : 1,
      when = boom + 1.1 + k ** 0.85 * room,
      x = last ? 0 : (i % 2 ? 1 : -1) * (0.28 + ((i * 0.618) % 1) * 0.42),
      y = last ? 0.74 : 0.6 + ((i * 0.38) % 1) * 0.28;
    cue(when - 0.5, () => {
      const to = sky(x, y),
        from = V(x * 1.6, 0.1, -2.6);
      fx.comet(
        from,
        to
          .clone()
          .sub(from)
          .multiplyScalar(2)
          .add(V(0, 1.2, 0)),
        "#ffd9a0",
        {
          life: 0.5,
          g: 4.8,
          drag: 0.01,
          size: 6,
          tail: 0.4,
        },
      );
      sound(i % 3 ? "launch" : "whistle", 0.6);
    });
    cue(when, () => {
      const q = sky(x, y);
      if (last || i % 3 === 2) fx.willow(q, last ? 5.6 : 4.2, { n: last ? 34 : 22, light: last ? 0.7 : 0.36 });
      else fx.shell(q, 3.4 + (i % 3) * 0.6, SKY[i % SKY.length], { n: 34, light: 0.36, size: 10 });
      sound(i % 2 ? "far" : "burst", last ? 1 : 0.8);
      if (last) sound("glitter");
    });
  }
  cue(boom + 1.2, () => fx.embers(dawn - boom, 22));
  // and it writes the new year with little lights
  cue(writing, () => {
    const { wide } = s.view(),
      from = sky(0, 0.34, 0),
      dots = dotsOf(
        String(year),
        sky(0, 0.62, 0),
        Math.min(wide * 0.86, 6.4),
        Math.round(560 * Math.max(0.6, fx.amount)),
      );
    fx.draw(dots, from, { hold: 2.1, size: 8, fall: 2 });
    fx.light(from, 0.42, 4);
    sound("launch");
    sound("glitter");
  });

  /* ---------- It dawns ---------- */
  cue(dawn - 1.6, () => s.look({ wide: 4.75, foot: 0.2 }, 0.9));
  cue(dawn - 0.8, () => s.lightTo("violet", 1.5));
  cue(dawn, () => o.dawn?.());
  cue(dawn + 0.7, () => s.lightTo("dawn", (end - dawn) * 0.36));
  cue(dawn + (end - dawn) * 0.3, () => sound("rooster", 0.8));
  cue(dawn + (end - dawn) * 0.53, () => s.lightTo("day", (end - dawn) * 0.45));
  cue(end, () => o.end?.());
  return cues.sort((a, b) => a[0] - b[0]);
}

/* Sparks and light through his seams */
function leak({ fx }, k, n, at) {
  const [x, y, z, a, b] = SEAMS[Math.floor(random() * SEAMS.length)],
    q = around(at(x, y, z), 0.12);
  for (let j = 0; j < n * fx.amount; j++)
    fx.spark(
      q.x,
      q.y,
      q.z,
      (a * 2 + any(1.2)) * k,
      (b * 2 + random()) * k,
      (0.6 + random() * 0.8) * k,
      j % 2 ? "#ffd27a" : "#fff0c8",
      8,
      0.3 + random() * 0.3,
      2,
    );
}

/* The ones to draw in a volley: one of each kind first */
export function distinct(turn, gifts) {
  const seen = new Set(),
    again = [];
  const one = turn.filter((i) => {
    if (seen.has(gifts[i].type)) {
      again.push(i);
      return false;
    }
    seen.add(gifts[i].type);
    return true;
  });
  return [...one, ...again];
}

/* The year that starts that night, also for whoever opens the page after midnight */
const nextYear = () => {
  const d = new Date();
  return d.getFullYear() + (d.getMonth() > 5 ? 1 : 0);
};
