/* What is seen in the night of the 31st. The times come from program.js, the place from night.js, and here is what happens
   at each second: `cuesOf` returns [second, what to do], in order, and scene.js runs each one when its time comes.
   `s` is the scene and `fx` its effects. For chance, only `random()`: that way every phone sees the same */
import { BLOW, burstOf, COVER, growthOf, lens } from "./night.js";
import { POWDER } from "./powder.js";
import { COUNT, SHOW, SILENCE } from "./program.js";
import { nextSeed, random } from "./random.js";
import { V } from "./shapes.js";
import { OTHERS } from "./street.js";

const HOT = ["#ff7a4c", "#ffd27a", "#fff0c8"];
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
const clamp = (k) => Math.max(0, Math.min(1, k));
const mix = (a, b, k) => a + (b - a) * k;

/* Where the light comes out of him: [x, y, z] and which way */
const SEAMS = [
  [0, 2.32, -0.1, 0, 1],
  [-0.95, 0.95, 0.5, -1, 0.3],
  [0.95, 0.95, 0.5, 1, 0.3],
  [0, 1.4, 0.45, 0, 0.6],
  [-0.5, 2.1, -0.2, -0.7, 0.8],
  [0.5, 2.1, -0.2, 0.7, 0.8],
];

export function cuesOf(s, gifts, program, o) {
  const { fx, night } = s,
    { street, fire } = night,
    { sound = () => {}, seed = nextSeed() } = o,
    { turns, wishes, year, dawn, end } = program,
    // whatever thunders before midnight is a bit lower, so the blast has somewhere to go
    low = (name, loud = 1) => sound(name, loud * 0.36),
    cues = [],
    cue = (at, f) => cues.push([at, f, `${seed} ${cues.length}`]),
    at = (x, y, z) => s.world.localToWorld(V(x, y, z)),
    here = at;

  /* ---------- Night falls ---------- */
  cue(SHOW, () => {
    s.leaving = 1 / 3.4; // what floats around him goes up to the sky
    s.spinTarget = -0.12;
    s.motion.stare = 0.8;
    s.motion.follow(0, 0.9);
    sound("bell");
    sound("drone", 0.5);
  });
  cue(SHOW + 2.6, () => {
    s.motion.stare = 0;
    s.motion.follow(0, 0);
  });
  // the count: a beat each second, and a bell every ten
  for (let n = SHOW + 1; n < SILENCE; n++)
    cue(n, () => {
      sound("beat", n >= COUNT ? 0.45 + 0.2 * ((n - COUNT) / 8) : 0.25);
      if (n % 10 === 0) sound("bell", 0.6);
    });
  // the rest of the country doesn't wait: far away, behind the houses, one here and there
  for (let t = SHOW + 3, i = 0; t < COUNT; t += 2.7, i++)
    cue(t + ((i * 0.38) % 1) * 1.4, () => {
      const side = i % 2 ? 1 : -1;
      fx.shell(V(side * (7 + random() * 9), 7 + random() * 9, -34), 4 + random() * 2, SKY[i % 5], {
        n: 16 * fx.calm,
        size: 14,
        life: 1,
        light: 0,
        glitter: false,
      });
      sound("far", 0.25 + random() * 0.3);
    });

  /* ---------- Everybody's gunpowder, from the smallest to the biggest ---------- */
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
        s.sway = 0.4 + w.weight * 0.05;
        s.jolt(p.x, Math.min(1, w.weight / 8), w.bang ?? 0.15);
        w.play(fx, p, low, { mesh, path });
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
  // each time he grows, the ground jumps, dust comes out from under him, and the houses make room
  const growth = growthOf(program);
  growth.forEach(([t], i) => {
    cue(t, () => {
      const force = 0.4 + 0.6 * ((i + 1) / growth.length);
      sound("grow", 0.5 * force);
      night.kick = 0.16 * force;
      s.swell = 0.16;
      s.trembling = 0.4 + 3 * ((i + 1) / growth.length);
      s.motion.stare = 1;
      s.jolt(0.2, 1);
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * 6.283 + any(0.3),
          v = 3 + random() * 2.4;
        dust(
          fx,
          V(Math.cos(a) * 2, 0, Math.sin(a) * 2),
          V(Math.cos(a) * v, 0.3, Math.sin(a) * v),
          0.9 + random() * 0.6,
          0.26,
          0.4,
        );
      }
      for (let j = 0; j < 40 * fx.amount; j++) {
        const a = random() * 6.283,
          v = 2 + random() * 3;
        fx.spark(
          Math.cos(a) * 2.1,
          0.1,
          Math.sin(a) * 2.1,
          Math.cos(a) * v,
          1 + random() * 3,
          Math.sin(a) * v,
          HOT[j % 3],
          3,
          0.7,
          7,
        );
      }
    });
    cue(t + 1.4, () => {
      s.motion.stare = 0.2;
      s.motion.follow(0, -0.7); // so high up, he looks down at them
    });
    cue(t + 3.4, () => s.motion.follow(0, 0));
  });

  // the little ones, each time closer to the last: from two a second to more than anyone can count
  const rush = COUNT + 0.6;
  let gap = 0.46,
    n = 0;
  for (let t = rush; t < SILENCE - 0.02; t += gap, gap = Math.max(0.042, gap * 0.938), n++) {
    const i = n,
      k = clamp((t - rush) / (SILENCE - rush));
    cue(t, () => {
      const a = i * 2.4 + any(0.7),
        r = 1.9 + random() * 1.6,
        p = V(Math.cos(a) * r, 0.05 + random() * 0.5, Math.sin(a) * r * 0.8);
      fx.burst(p, (16 + 16 * k) * fx.calm, 2 + 2.4 * k, SKY[i % 5], 1, 8, 0.12 + 0.1 * k);
      if (i % 3 === 0) fx.smoke(V(p.x, 0.4, p.z - 0.5), 1.1 + k, 0.24);
      if (i % 6 === 0)
        fx.comet(V(any(9), 0.2, -4 - random() * 8), V(any(2), 13 + random() * 5, 0), SKY[i % 5][0], {
          life: 0.75,
          g: 2,
          drag: 0.4,
          size: 14,
          tail: 0.4,
          end: (q) => fx.shell(q, 5.5, SKY[i % 5], { n: 16, size: 13, glitter: false }),
        });
      if (i % 2 === 0) s.jolt(p.x, 0.35 + 0.65 * k);
      night.kick = Math.max(night.kick, 0.02 + 0.06 * k);
      low(i % 3 ? "snap" : "pop", 0.45 + 0.5 * k);
    });
  }
  cue(-4.6, () => {
    s.trembling = 3.6;
    s.motion.clutch = 1;
    s.motion.stare = 1;
    s.swellTo = 0.12;
  });

  // the light no longer fits in him
  for (let t = COUNT; t < SILENCE; t += 0.14)
    cue(t, () => {
      const k = (t - COUNT) / (SILENCE - COUNT);
      s.inside = 0.06 + 0.24 * k;
      leak(s, 0.6 + 1.2 * k, 2 + 4 * k, at);
    });

  /* ---------- Nothing is heard ---------- */
  cue(SILENCE, () => {
    fx.queue = [];
    fx.comets = [];
    fx.life.fill(0);
    fx.flash = night.kick = 0;
    for (const o of fx.smokes) o.visible = false;
    s.trembling = 0;
    o.quiet?.();
    sound("pull");
    s.motion.clutch = 0;
    s.motion.stare = 0.25;
    s.motion.follow(-0.25, -1);
    s.swellTo = 0.1;
    s.lightTo("hush", 0.3);
    for (let i = 0; i < 26; i++)
      fx.spark(any(3.4), 1.2 + random() * 3, any(2.4), any(0.2), -0.12, 0, "#ffb45a", 2.4, 1.4 + random() * 1.6, 0.05);
  });
  // the light of the town goes, from the far end to him
  cue(SILENCE + 0.45, () => {
    s.lightTo("black", 0.6);
    s.inside = 0.05;
  });
  cue(-0.92, () => {
    s.motion.blink = 0;
  });
  cue(-0.8, () => {
    s.motion.follow(0, 0.02);
    s.motion.stare = 0.9;
  });
  for (let i = 0; i < 36; i++)
    cue(-1.2 + i * 0.033, () => {
      const k = i / 35;
      s.inside = 0.05 + 0.5 * k * k;
      s.swellTo = 0.1 + 0.2 * k;
      s.motion.follow(0, 0.02);
      const p = here(any(0.7), 2.2, 0.35);
      if (i > 8) fx.spark(p.x, p.y, p.z, any(0.4), 0.9 + k * 1.5, 0.3, HOT[i % 3], 2.6, 0.7, -0.4);
    });

  for (const [t, loud] of [
    [-1.75, 0.6],
    [-1.05, 0.8],
    [-0.4, 1],
  ])
    cue(t, () => sound("heart", loud));
  // coming apart takes a slow phone a couple of frames: it happens as the picture freezes, where no one can tell
  cue(0, () => {
    s.inside = s.swellTo = s.trembling = 0;
    s.motion.stare = 0;
    s.launch();
    s.ash.visible = false;
    o.boom?.();
    for (const q of s.flying) {
      if (q.kind !== "piece") continue;
      q.v.multiplyScalar(2.4).add(V(0, 2.5, 2));
      q.turn *= 1.6;
      q.gone = 6;
      q.past = false;
    }
    if (!s.reduced) lens(night);
    s.tempo = 0.0001;
    // two flat colors in a row are too much for whoever asked for less
    if (!s.reduced) s.frozen = () => night.still(0);
  });
  cue(BLOW / 2, () => {
    if (!s.reduced) s.frozen = () => night.still(1);
  });
  cue(BLOW, () => {
    s.frozen = null;
    s.tempo = 0.55;
    s.lightTo("night", 0.1);
    fx.life.fill(0);
    const p = V(0, 1.7, -0.2);
    // the heart of the fire, white, and the lumps that come out of it in every direction
    const lumps = s.level > 1 ? 30 : 46;
    for (let i = 0; i < lumps; i++) {
      const y = 1 - (1.5 * (i + 0.5)) / lumps,
        a = i * 2.39996,
        r = Math.sqrt(Math.max(0, 1 - y * y)),
        v = 9 + random() * 19;
      fire.puff(p, V(Math.cos(a) * r * v, y * v * 0.95 + 2, Math.sin(a) * r * v * (Math.sin(a) > 0 ? 0.62 : 0.9) - 1), {
        drag: 4,
        size: 0.25,
        big: 1.05 + random() * 0.95,
        grow: 4.6,
        heat: 1.02 + random() * 0.3,
        cool: 0.9 + random() * 0.9,
        life: 1.5 + random() * 0.8,
        rise: 1.3,
        seed: i * 1.7,
        turn: any(1.4),
      });
    }
    // and the ones that run along the ground, until they cover everything
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.283 + any(0.25),
        v = 7 + random() * 9;
      fire.puff(
        V(Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.5),
        V(Math.cos(a) * v, 0.6 + random() * 3, Math.sin(a) * v * 0.72),
        {
          drag: 2.6,
          size: 0.2,
          big: 0.95 + random() * 0.7,
          grow: 3.6,
          heat: 1.1 + random() * 0.3,
          cool: 1 + random() * 0.8,
          life: 1.5 + random() * 0.8,
          rise: 0.9,
          seed: 90 + i * 1.9,
          turn: any(1.4),
        },
      );
    }
    // the dust of the street, running away from him
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283 + any(0.2),
        v = 9 + random() * 6;
      dust(
        fx,
        V(Math.cos(a) * 2.2, 0.1, Math.sin(a) * 2.2),
        V(Math.cos(a) * v, 0.5, Math.sin(a) * v),
        1.5 + random(),
        0.22,
        0.4,
      );
    }
    for (let i = 0; i < 420 * fx.amount; i++) {
      const a = random() * 6.283,
        b = Math.acos(1.7 * random() - 0.7),
        v = 7 + random() * 21;
      fx.spark(
        p.x,
        p.y,
        p.z,
        Math.sin(b) * Math.cos(a) * v,
        Math.cos(b) * v + 2,
        Math.sin(b) * Math.sin(a) * v,
        HOT[i % 3],
        3 + random() * 5,
        0.9 + random() * 1.4,
        6,
      );
    }
    for (let i = 0; i < 90; i++) fx.throw(fx.straw, p, 13);
    for (let i = 0; i < 150; i++) fx.throw(fx.papers, p, 12);
    sound("blast");
  });
  for (let i = 0; i < 12; i++)
    cue(BLOW + 0.02 + i * 0.02, () => {
      s.tempo = mix(0.55, 0.15, i / 11); // it slows down while it opens
    });

  /* ---------- From above ---------- */
  cue(COVER, () => {
    s.tempo = 1;
    s.ash.visible = true;
    night.kick = 0.5;
    const p = V(0, 1.2, 0);
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        v = 6 + random() * 6;
      fire.puff(p, V(Math.cos(a) * v, 5 + random() * 12, Math.sin(a) * v), {
        drag: 3.2,
        size: 0.8,
        big: 1.5 + random() * 0.9,
        heat: 1.2,
        cool: 1.5 + random() * 1.1,
        life: 2.1 + random() * 1.2,
        rise: 2.4,
        seed: i * 2.3,
        turn: any(0.8),
      });
    }
    fx.shake = 0;
    for (let i = 0; i < 260 * fx.amount; i++) {
      const a = random() * 6.283,
        v = 3 + random() * 9;
      fx.spark(
        0,
        1.5,
        0,
        Math.cos(a) * v,
        8 + random() * 14,
        Math.sin(a) * v,
        HOT[i % 3],
        5 + random() * 6,
        1.4 + random() * 1.6,
        7,
      );
    }
    sound("again");
  });
  // the column of smoke, with the fire below
  for (let i = 0; i < 44; i++)
    cue(COVER + 0.25 + i * 0.14, () =>
      fire.puff(V(any(0.8), 0.7, any(0.8)), V(any(0.8), 2.6, any(0.8)), {
        drag: 0.9,
        size: 0.45,
        big: 0.95,
        grow: 0.8,
        heat: 0.9,
        cool: 0.95,
        life: 2.3,
        rise: 1.9,
        seed: i * 3.1,
        turn: any(0.6),
      }),
    );
  // and the town answers: first one here and there, and then all of them
  OTHERS.forEach(([x, z], i) => {
    cue(burstOf(i), () => {
      const p = street.place(x, 1.4, z),
        far = Math.hypot(p.z - 20, p.x),
        size = far / 11,
        n = 60 * fx.amount;
      for (let j = 0; j < n; j++) {
        const a = random() * 6.283,
          v = 3 + random() * 7;
        fx.spark(
          p.x,
          p.y,
          p.z,
          Math.cos(a) * v,
          4 + random() * 9,
          Math.sin(a) * v,
          HOT[j % 3],
          (5 + random() * 5) * size,
          0.8 + random(),
          7,
        );
      }
      for (let j = 0; j < 4; j++)
        fire.puff(p, V(any(9), 8 + j * 4.2, any(5)), {
          drag: 2.4,
          size: 0.5,
          big: 2 + random() * 1.1,
          heat: 1.2,
          cool: 1.7,
          life: 2.3,
          rise: 1.5,
          seed: i * 7 + j,
        });
      // and he goes on burning
      if (i < 9)
        for (let j = 0; j < 14; j++)
          fx.later(0.9 + j * 0.42, () =>
            fire.puff(V(p.x + any(0.7), 0.5, p.z + any(0.7)), V(any(0.6), 2.2, any(0.6)), {
              drag: 1,
              size: 0.5,
              big: 1.25,
              grow: 1.2,
              heat: 1.15,
              cool: 1.3,
              life: 1.5,
              rise: 2,
              seed: i * 9 + j * 1.3,
            }),
          );
      const slot = 1 + (i % 3);
      street.lights[slot].set(p.x, 3, p.z, 4.2);
      const colors = SKY[i % 5];
      fx.comet(p.clone(), V(any(2), 19 + random() * 7, 0), colors[1], {
        life: 0.85,
        g: 4,
        drag: 0.3,
        size: 6 * size,
        tail: 0.5,
        end: (q) => fx.shell(q, 11, colors, { n: 26, size: 5.5 * size, life: 1.25, glitter: false }),
      });
      sound("far", 1 - i * 0.035);
    });
  });
  // even the volcano
  cue(6.1, () => sound("launch", 1));
  for (let i = 0; i < 150; i++)
    cue(6.1 + i * 0.024, () => {
      const m = street.mouth;
      for (let j = 0; j < 7; j++) {
        const a = random() * 6.283,
          v = 1 + random() * 11;
        fx.spark(
          m.x + any(1),
          m.y,
          m.z,
          Math.cos(a) * v,
          20 + random() * 27,
          0,
          HOT[(i + j) % 3],
          26 + random() * 40,
          1.5 + random() * 1.5,
          13,
        );
      }
    });
  for (let i = 0; i < 14; i++)
    cue(5.2 + i * 0.28, () =>
      fx.shell(V(any(30), 17 + random() * 17, -26 - random() * 22), 13, SKY[i % 5], {
        n: 30,
        size: 32,
        life: 1.4,
        tail: 0.8,
        glitter: false,
      }),
    );

  // and everybody else goes on celebrating until dawn, farther and farther away
  for (let t = 6.4, i = 0; t < dawn; t += 0.9 + ((i * 0.618) % 1) * 1.1, i++)
    cue(t, () => sound("far", (0.2 + random() * 0.3) * (t < 12 ? 1 : 0.7)));

  /* ---------- The wishes write the new year ---------- */
  for (const turn of wishes) cue(turn.at, () => sound("glitter", 0.5));
  cue(year, () => {
    sound("burst");
    sound("bell");
    for (let i = 0; i < 7; i++)
      fx.later(i * 0.16, () =>
        fx.shell(V((i - 3) * 6, 26 + (i % 2) * 5, -30), 9, SKY[i % 5], {
          n: 26 * fx.calm,
          size: 26,
          life: 1.3,
          light: 0.1,
          tail: 0.6,
          glitter: false,
        }),
      );
  });

  /* ---------- It dawns ---------- */
  cue(dawn - 0.8, () => s.lightTo("violet", 1.5));
  cue(dawn, () => {
    s.spinTarget = 0;
    s.look({ wide: 4.75, foot: 0.2 }, 5);
    o.dawn?.();
  });
  cue(dawn + 0.7, () => s.lightTo("dawn", (end - dawn) * 0.36));
  cue(dawn + (end - dawn) * 0.3, () => sound("rooster", 0.8));
  cue(dawn + (end - dawn) * 0.53, () => s.lightTo("day", (end - dawn) * 0.45));
  cue(end, () => {
    night.stop();
    o.end?.();
  });
  return cues.sort((a, b) => a[0] - b[0]);
}

/* Dust that runs away from him along the ground, at `v` */
function dust(fx, p, v, size, op, rise) {
  fx.smoke(p, size, op, rise)?.userData.v.copy(v);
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
