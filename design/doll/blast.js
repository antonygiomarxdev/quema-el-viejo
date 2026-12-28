/* The end of the year, told like an event that happens only once. In the last minute the lanterns count in the sky and he
   grows, a bit each ten seconds, until he sits among the houses like a mountain. At three nothing is heard, and all the
   light of the town goes into him. At midnight sharp, the blow, in slow motion, coming at whoever is looking; and it
   throws the camera up, to see the whole town answering.
   `at` is the second of the blast. Everything here is written around it, and where he stands, how big he is and what the
   sky says come only from the time, so whoever arrives late finds the same as the others */
import * as THREE from "three";
import { spotsOf } from "./count.js";
import { Fire } from "./fire.js";
import { POWDER } from "./powder.js";
import { random } from "./random.js";
import { V } from "./shapes.js";
import { OTHERS, Street } from "./street.js";
import { Wishes } from "./wishes.js";

/* The scenes, in seconds from the blast */
const HUSH = -3; // the noise stops
const CLOSE = -1.3; // and the camera is on his face
const BLOW = 0.1; // the blow stays still for a moment
const COVER = 3.05; // his sign hits the lens
/* The gunpowder of the last minute, while there is room for one by one */
const LAST = [
  [-58, "fountain"],
  [-54, "rocket"],
  [-47.5, "zigzag"],
  [-45, "romanCandle"],
  [-37.5, "butterfly"],
  [-34.5, "rocket"],
  [-28.4, "romanCandle"],
  [-26.8, "fountain"],
  [-24.6, "zigzag"],
  [-23.2, "rocket"],
  [-18.6, "butterfly"],
  [-17.4, "rocket"],
  [-15.6, "romanCandle"],
  [-14.2, "fountain"],
  [-12.8, "zigzag"],
  [-9.2, "bigBang"],
  [-8.4, "rocket"],
  [-7, "butterfly"],
  [-5.6, "rocket"],
];
const THROWN = 0.62; // how big the town looks from above, next to the blast
/* When he grows, and how many times his size he is from there on */
const GROWS = [
  [-50, 1.3],
  [-40, 1.7],
  [-30, 2.2],
  [-20, 2.9],
  [-10, 4.2],
];
const STRETCH = 1.1; // each time takes this long
/* When the lanterns leave to write, and when they write the year */
const GATHER = -61.5;
const YEAR = 6.2;
const HOT = ["#ff7a4c", "#ffd27a", "#fff0c8"];
const SKY = [
  ["#ff8f9c", "#ffd27a"],
  ["#7fe0c4", "#fff0c8"],
  ["#8fb0ff", "#ffc0d8"],
  ["#ffd27a", "#ff8a5c"],
  ["#d79bff", "#ffd9a0"],
];
const any = (n) => (random() - 0.5) * n;
const soft = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));
const mix = (a, b, k) => a + (b - a) * k;

/* How big he is next to the town. He overshoots a bit and settles, like something that was pushed out */
export function tallAt(t) {
  let tall = 1;
  for (const [at, next] of GROWS) {
    if (t < at) break;
    const k = (t - at) / STRETCH;
    tall += (next - tall) * (k > 3 ? 1 : 1 - Math.exp(-4.2 * k) * Math.cos(7 * k));
  }
  return tall;
}

/* Where the camera is: [from, to, where it is, what it looks at, how wide it sees, and the same at the end], and `hand`
   is how much it moves, because someone is holding it. With `board`, the camera stands in the town, and he grows in
   front of it. `board` is where the lanterns write, also in the town: [x, y, z, how tall] */
const SHOTS = [
  [-99, -41, [3.6, 2.2, 21], [0, 4.6, 0], 56, [1.6, 1.9, 17], [0, 4.4, 0], 56, 0.02, [0, 12.6, -14, 7.4]],
  [-41, -31, [-3.2, 1.3, 19], [0, 4, 0], 62, [-2.4, 1.1, 17], [0, 4, 0], 62, 0.035, [1.5, 17.5, -14, 8.5]],
  [-31, -21, [11.5, 12, 18.5], [0, 3.5, 0], 58, [10, 11, 17], [0, 3.5, 0], 58, 0.02, [-13, 21, -22, 9.5]],
  [-21, -11, [-1.8, 1.7, 40], [0, 4, 0], 54, [-0.9, 1.6, 36], [0, 4.1, 0], 56, 0.03, [0, 28, -14, 13]],
  [-11, HUSH, [2.6, 1.5, 41], [0, 4.2, 0], 58, [0.8, 1.3, 34], [0, 4.2, 0], 64, 0.1, [0, 33.5, -14, 15.5]],
  [HUSH, CLOSE, [0, 1.7, 44], [0, 4, 0], 55, [0, 1.6, 42], [0, 4, 0], 55, 0.006, [0, 31.5, -14, 15]],
  [CLOSE, 0, [0.08, 2.78, 4.3], [0.02, 2.86, 0], 34, [0.02, 2.75, 3.5], [0, 2.86, 0], 33, 0.008],
  [0, COVER, [0.5, 0.5, 7.2], [0, 2.4, 0], 62, [0.15, 0.75, 8.1], [0, 2.7, 0], 63, 0.02],
  [COVER, 5.8, [0, 2.4, 9.5], [0, 2.6, -2], 62, [0, 16, 25], [0, 2.5, -12], 56, 0.05],
  [5.8, 99, [0, 16, 25], [0, 2.5, -12], 56, [0, 17, 26], [0.3, 8.5, -40], 61, 0.03],
];
/* When each of the other viejos goes off */
const burstOf = (i) => COVER + 0.55 + 2.7 * (i / OTHERS.length) ** 0.8;
const shotAt = (t) => SHOTS.find(([a, b]) => t >= a && t < b) ?? SHOTS.at(-1);

/* How many write, by how many numbers there are, and how many write the year */
const WRITERS = [40, 54];
const YEARLINGS = 84;
const written = new Map();
const spots = (text, n) => {
  if (!written.has(text)) written.set(text, spotsOf(text, n));
  return written.get(text);
};
const wordAt = (t) => String(Math.max(1, Math.ceil(-t)));

/* The wishes, over the street instead of around the camera. They write the last minute, he swallows them, and they come
   out with the blast to write the year */
class Sky extends Wishes {
  measure() {
    this.away = 1;
  }
  reach() {
    return 1;
  }
  /* Where it hangs when it has nothing to write. The first ones are paper, and near; the rest only a light, far away */
  loose(rank, into) {
    const near = rank < 44,
      [k, across, high] = [1, 2, 3].map((q) => {
        const x = Math.sin(rank * 127.1 + q * 311.7) * 43758.5453;
        return x - Math.floor(x);
      }),
      deep = near ? 6 - 34 * k : -34 - 24 * k,
      side = rank % 2 ? 1 : -1;
    return into.set(side * (3.4 + (near ? 9 : 19) * across), (near ? 8.4 : 9) + (near ? 12 : 22) * high, deep);
  }
  /* Its spot in a number, or null if that number doesn't need it */
  writes(rank, text, [x, y, z, tall], into) {
    const n = WRITERS[text.length - 1],
      list = spots(text, n);
    if (rank >= n) return null;
    return into.set(x + list[rank * 2] * tall, y + list[rank * 2 + 1] * tall, z);
  }
  home(one, rank, into) {
    const { t, street, year } = this.blast,
      size = street.shared.size.value;
    one.own ??= one.size;
    one.size = one.own * 1.7 * size;
    if (t < 0) {
      const board = shotAt(t)[9] ?? SHOTS[5][9],
        n = Math.ceil(-t),
        fresh = clamp((n + t) / 0.42), // since this number began
        now = this.writes(rank, wordAt(t), board, into),
        gather = soft(clamp((t - GATHER) / 1.6));
      if (!now) this.loose(rank, into);
      if (fresh < 1 || gather < 1) {
        const was = gather < 1 ? null : this.writes(rank, String(n + 1), board, this.a0);
        if (!was) this.loose(rank, this.a0);
        into.lerpVectors(this.a0, into, gather < 1 ? gather : soft(fresh));
      }
      if (now) one.size *= mix(1, 1.15, gather);
      street.place(into.x, into.y, into.z, into);
      // all the light goes into him: first the ones that weren't writing
      const from = now ? CLOSE - 0.55 + (rank % 9) * 0.03 : HUSH + 0.15 + (rank % 23) * 0.055,
        pulled = clamp((t - from) / 0.62) ** 2.6;
      if (pulled) {
        into.lerp(this.a0.set(0, 1.9, 0.2), pulled);
        one.size *= pulled < 1 ? 1 - 0.85 * pulled : 0;
      }
    } else {
      // and it comes out of him
      const out = t - COVER,
        a = rank * 2.39996,
        far = 5 + 15 * one.put[0],
        open = 1 - Math.exp(-Math.max(0, out) * (0.9 + one.put[1] * 0.5));
      if (out < 0) one.size = 0;
      into.set(Math.cos(a) * far * open, 1 + (9 + 17 * one.put[1]) * open, Math.sin(a) * far * 0.8 * open - 8 * open);
      const list = spots(String(year), YEARLINGS);
      if (rank < YEARLINGS) {
        const k = soft(clamp((t - YEAR - one.put[0] * 0.9) / 1.7));
        this.a0.set(list[rank * 2] * 8.1, 21 + list[rank * 2 + 1] * 9.4, -26);
        into.lerp(this.a0, k);
        one.size *= mix(1.5, 1.9, k);
      }
    }
    one.pos = (one.pos ?? new THREE.Vector3()).copy(into); // the time says where it is, and not where it was
    return into;
  }
  step(dt) {
    if (!this.blast) return;
    this.a0 ??= new THREE.Vector3();
    super.step(dt);
    this.lamp.intensity = 0;
    this.sky.intensity = 0.25;
  }
}

export class Blast {
  constructor(scene) {
    this.s = scene;
    this.street = new Street(scene.s);
    this.fire = new Fire(scene.s, scene.level > 1 ? 5 : 7);
    this.black = new THREE.MeshBasicMaterial({ color: "#14323a", toneMapped: false });
    this.light = new THREE.MeshBasicMaterial({ color: "#ffe9bd", toneMapped: false });
    this.t = -99;
    this.power = 0;
    this.kick = 0;
    this.sky = new Sky(scene);
    this.sky.blast = this;
    this.year = 2027;
    for (const o of [this.sky.papers, this.sky.halos]) o.visible = false;
    // the lanterns go after this, because they ask it what time it is
    scene.extras.splice(scene.extras.indexOf(this.sky), 1);
    scene.extras.push(this, this.sky);
    // everything here gets ready now, and not the first time it shows, in the middle of the show
    scene.prepare();
  }
  start(at) {
    const { s, street } = this;
    this.at = at;
    street.group.visible = this.sky.papers.visible = this.sky.halos.visible = true;
    this.sky.show(Array.from({ length: 110 }, (_, i) => i));
    s.cam.near = 0.15;
    s.cam.far = 260;
    s.shot = (cam) => this.film(cam);
    s.spinTarget = -0.12;
    s.swell = s.swellTo = 0;
    s.frozen = null;
  }
  film(cam) {
    const t = this.t,
      shot = shotAt(t),
      [a, b, p0, l0, f0, p1, l1, f1, hand, board] = shot,
      k = b > 90 ? soft(clamp((t - a) / 2.6)) : clamp((t - Math.max(a, -62)) / (b - Math.max(a, -62))),
      e = t >= COVER ? 1 - (1 - k) ** (b > 90 ? 1 : 2.8) : k,
      w = this.s.reduced ? 0 : hand + this.kick,
      n = (i) => Math.sin(t * 9.1 + i * 5) * 0.5 + Math.sin(t * 17.3 + i * 11) * 0.3 + Math.sin(t * 31 + i * 3) * 0.3,
      from = p0.map((x, i) => mix(x, p1[i], e));
    if (board) {
      const size = this.street.shared.size.value;
      for (const i of [0, 1, 2]) from[i] = i === 1 ? -0.345 + (from[i] + 0.345) * size : from[i] * size;
    }
    cam.position.set(...from.map((x, i) => x + n(i) * w));
    cam.up.set(Math.sin(t * 1.7) * hand * 0.3 + n(4) * w * 0.12, 1, 0);
    cam.lookAt(...l0.map((x, i) => mix(x, l1[i], e) + n(i + 3) * w * 0.5));
    cam.fov = mix(f0, f1, e);
    cam.updateProjectionMatrix();
    this.street.bulbs.uniforms.e.value = this.s.size[1] * this.s.size[2];
    // the sparks were made for a camera that is far and sees little
    this.s.fx.dots.material.uniforms.e.value =
      (this.s.size[1] * this.s.size[2] * 0.0125) / Math.tan((cam.fov * Math.PI) / 360);
  }
  /* The blow: for a moment there is only his shape, against a flat color */
  still(k) {
    const { s } = this,
      hide = [this.street.group, this.sky.papers, this.sky.halos, this.fire.mesh, s.floor, ...s.fx.all],
      was = hide.map((o) => o.visible);
    for (const o of hide) o.visible = false;
    s.s.overrideMaterial = k ? this.light : this.black;
    s.s.background = new THREE.Color(k ? "#7a2417" : "#ffd27a");
    s.r.render(s.s, s.cam);
    s.s.overrideMaterial = s.s.background = null;
    hide.forEach((o, i) => {
      o.visible = was[i];
    });
  }
  step(dt) {
    const { s, street, fire } = this,
      { fx } = s;
    if (!street.group.visible) return;
    this.t = s.burning ? s.burning.at - this.at : this.t + dt / (s.tempo || 1);
    const t = this.t;
    fire.step(dt);
    // with so much fire nobody looks at the shadows: an old one will do
    s.rest = t >= 0;
    this.kick *= Math.exp(-dt * 7);
    // the light on the walls: that of each bang until he goes, and then that of his fire
    const [main, ...rest] = street.lights,
      u = street.shared;
    street.resize(t < 0 ? 1 / tallAt(t) : t < COVER ? 1 / GROWS.at(-1)[1] : THROWN);
    u.awake.value = t < HUSH ? 1 : t < 0 ? 1 - soft(clamp((t - HUSH - 0.2) / 2)) : t < COVER ? 0.8 : 1;
    if (t < 0) {
      main.set(fx.lamp.position.x, fx.lamp.position.y + 0.6, fx.lamp.position.z, fx.lamp.intensity * 0.05);
      // each time he grows, the ground jumps and more people wake up
      const i = GROWS.findLastIndex(([at]) => t >= at),
        since = i < 0 ? 0 : t - GROWS[i][0];
      u.wave.value = i < 0 ? 0 : i * 9 + 9 * (1 - Math.exp(-since * 2.2));
      u.ring.value = i < 0 ? 0 : 1.6 * Math.exp(-since * 2.4);
      u.fallen.value = 0;
      u.clear.value = i < 0 ? 0 : 1;
    } else {
      const slow = t < COVER,
        after = Math.max(0, t - COVER),
        flick = 1 + Math.sin(t * 23) * 0.07 + Math.sin(t * 37) * 0.05;
      this.power = slow ? mix(3.4, 2.5, t / COVER) : 1.0 + 2.6 * Math.exp(-after * 1.1);
      main.set(0, slow ? 2.2 : 3, 0.2, this.power * flick);
      u.wave.value = slow ? 1 + t * 2.2 : 7.6 + after * 15;
      u.glow.value = slow ? 0.5 : 0.35 + 0.2 * Math.min(1, after / 3);
      u.ring.value = 1;
      u.clear.value = slow ? 1 : 0;
      u.fallen.value = slow ? 0 : OTHERS.findLastIndex((_, i) => t >= burstOf(i)) + 1;
      street.floor.uniforms.burnt.value = clamp(after);
      fire.material.uniforms.under.value = slow ? 1.2 : 1.4 * flick;
      fire.material.uniforms.heart.value.set(0, 1, 0);
      fx.lamp.position.set(0, 2, 1.4);
      fx.lamp.intensity = this.power * 9;
      // the glare of the fire, over everything
      fx.halo.visible = true;
      fx.halo.position.set(0, slow ? 2 : 1.6, 0);
      fx.halo.scale.setScalar(slow ? 13 + t * 3 : 15);
      fx.halo.material.opacity = slow ? 0.5 - t * 0.1 : 0.5 * Math.exp(-after * 0.8) + 0.1 * flick;
    }
    for (const o of rest) o.w *= Math.exp(-dt * 0.45);
  }
}

/* What happens, as in show.js: [second, what to do] */
export function filmCues(blast, at, { sound = () => {}, year = 2027 } = {}) {
  blast.year = year;
  const { s, street, fire } = blast,
    { fx } = s,
    cues = [],
    cue = (t, f) => cues.push([at + t, f, `blast ${cues.length}`]),
    here = (x, y, z) => s.world.localToWorld(V(x, y, z));

  /* ---------- The last minute ---------- */
  // everybody's gunpowder, one here and one there
  LAST.forEach(([t, name], i) => {
    const a = (i % 2 ? 0.35 : 2.8) + ((i * 0.37) % 0.5) - 0.25;
    cue(t, () => {
      POWDER[name].play(fx, V(Math.cos(a) * 2.5, 0.2, Math.sin(a) * 1.5), sound, {});
      s.jolt(Math.cos(a), 0.6);
    });
  });
  // each time he grows, the ground jumps, dust comes out from under him, and the houses make room
  GROWS.forEach(([t], i) => {
    cue(t, () => {
      const force = 0.5 + 0.5 * (i / (GROWS.length - 1));
      sound("quake", force);
      blast.kick = 0.16 * force;
      s.swell = 0.16;
      s.trembling = 0.6 + i * 0.7;
      s.motion.stare = 1;
      s.jolt(0.2, 1);
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * 6.283 + any(0.3),
          v = 3 + random() * 2.4;
        fx.smoke(V(Math.cos(a) * 2, 0, Math.sin(a) * 2), 0.9 + random() * 0.6, 0.26, 0.4);
        fx.smokes[fx.m].userData.v.set(Math.cos(a) * v, 0.3, Math.sin(a) * v);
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

  /* ---------- It falls over itself ---------- */
  // the little ones, each time closer to the last: from two a second to more than anyone can count
  const rush = -9.4;
  let gap = 0.46,
    n = 0;
  for (let t = rush; t < HUSH - 0.02; t += gap, gap = Math.max(0.042, gap * 0.938), n++) {
    const i = n,
      k = clamp((t - rush) / (HUSH - rush));
    cue(t, () => {
      const a = i * 2.4 + any(0.7),
        r = 1.9 + random() * 1.6,
        p = V(Math.cos(a) * r, 0.05 + random() * 0.5, Math.sin(a) * r * 0.8);
      fx.burst(p, 16 + 16 * k, 2 + 2.4 * k, SKY[i % 5], 1, 8, 0.12 + 0.1 * k);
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
      blast.kick = Math.max(blast.kick, 0.02 + 0.06 * k);
      sound(i % 3 ? "snap" : "pop", 0.45 + 0.5 * k);
    });
  }
  cue(-5.2, () => {
    s.trembling = 3.6;
    s.motion.clutch = 1;
    s.motion.stare = 1;
    s.swellTo = 0.12;
  });

  /* ---------- Nothing is heard ---------- */
  cue(HUSH, () => {
    fx.queue = [];
    fx.comets = [];
    fx.life.fill(0);
    fx.flash = blast.kick = 0;
    for (const o of fx.smokes) o.visible = false;
    s.trembling = 0;
    s.motion.clutch = 0;
    s.motion.stare = 0.25;
    s.motion.follow(-0.25, -1);
    s.swellTo = 0.1;
    s.lightTo("hush", 0.3);
    for (let i = 0; i < 26; i++)
      fx.spark(any(3.4), 1.2 + random() * 3, any(2.4), any(0.2), -0.12, 0, "#ffb45a", 2.4, 1.4 + random() * 1.6, 0.05);
  });
  // the light of the town goes, from the far end to him
  cue(HUSH + 0.9, () => {
    s.lightTo("black", 0.9);
    s.inside = 0.05;
  });
  cue(-0.98, () => {
    s.motion.blink = 0;
  });
  cue(-0.86, () => {
    s.motion.follow(0, 0.02);
    s.motion.stare = 0.9;
  });
  for (let i = 0; i < 36; i++)
    cue(-1.25 + i * 0.034, () => {
      const k = i / 35;
      s.inside = 0.05 + 0.5 * k * k;
      s.swellTo = 0.1 + 0.2 * k;
      s.motion.follow(0, 0.02);
      const p = here(any(0.7), 2.2, 0.35);
      if (i > 8) fx.spark(p.x, p.y, p.z, any(0.4), 0.9 + k * 1.5, 0.3, HOT[i % 3], 2.6, 0.7, -0.4);
    });

  /* ---------- The blow ---------- */
  // coming apart takes a slow phone a couple of frames: it happens as the picture freezes, where no one can tell
  cue(0, () => {
    s.inside = s.swellTo = s.trembling = 0;
    s.motion.stare = 0;
    s.launch();
    s.ash.visible = false;
    for (const q of s.flying) {
      if (q.kind !== "piece") continue;
      q.v.multiplyScalar(2.4).add(V(0, 2.5, 2));
      q.turn *= 1.6;
      q.gone = 6;
      q.past = false;
    }
    lens(blast);
    s.tempo = 0.0001;
    s.frozen = () => blast.still(0);
  });
  cue(BLOW / 2, () => {
    s.frozen = () => blast.still(1);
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
      fx.smoke(V(Math.cos(a) * 2.2, 0.1, Math.sin(a) * 2.2), 1.5 + random(), 0.22, 0.4);
      fx.smokes[fx.m].userData.v.set(Math.cos(a) * v, 0.5, Math.sin(a) * v);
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
    sound("boom");
  });
  for (let i = 0; i < 12; i++)
    cue(BLOW + 0.02 + i * 0.02, () => {
      s.tempo = mix(0.55, 0.15, i / 11); // it slows down while it opens
    });

  /* ---------- From above ---------- */
  cue(COVER, () => {
    s.tempo = 1;
    blast.kick = 0.5;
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
    sound("quake");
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
  return cues.sort((a, b) => a[0] - b[0]);
}

/* What comes at the lens while everything goes slow: a shoe, a glove, his glasses and his hat go by, and at the end his
   sign stays in front, to be read, and covers everything */
function lens(blast) {
  const { s } = blast,
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    to = V(0, 0, 0),
    spin = new THREE.Euler();
  const fly = (q, from, long, x, y, turn, near = 0.4) => {
    q.act = () => {
      const k = (blast.t - from) / long;
      if (k > 1) return false;
      const e = clamp(k) ** 1.15;
      to.set(x * near, y * near, -near)
        .applyQuaternion(s.cam.quaternion)
        .add(s.cam.position);
      q.o.position.copy(q.from).lerp(to, e);
      q.o.position.y += Math.sin(e * Math.PI) * 0.8;
      q.o.setRotationFromEuler(spin.set(turn[0] * e, turn[1] * e, turn[2] * e));
      return true;
    };
  };
  const find = (name, side) =>
    s.flying.find((q) => !q.act && q.kind === "piece" && q.name === name && (!side || q.from.x * side > 0));
  const plan = [
    [find("shoe", -1), 0.02, 1.35, -0.75, -0.7, [4, 1.5, 2], 1],
    [find("glove", 1), 0.1, 1.85, 0.8, 0.35, [-3, 2, 3], 1],
    [find("shoe", 1), 0.05, 2.35, 0.95, -0.85, [5, -2, -1], 1],
    [find("glove", -1), 0.05, 2.7, -0.9, 0.9, [3, 3, -2], 1],
    [find("glasses"), 0.05, 2.2, -0.2, 0.95, [1.2, 2.4, 1], 1],
  ];
  for (const [q, ...o] of plan) if (q) fly(q, ...o);
  const hat = s.flying.find((q) => q.kind === "hat");
  if (hat)
    hat.act = () => {
      const k = clamp(blast.t / COVER);
      hat.o.position.copy(hat.from).add(to.set(-0.5 * k, 3.1 * k ** 0.6, 2.4 * k));
      hat.o.setRotationFromEuler(spin.set(-1.1 * k, 3.4 * k, 0.5 * k));
      return blast.t < COVER;
    };
  const sign = s.flying.find((q) => q.kind === "sign");
  if (sign) {
    const face = new THREE.Quaternion();
    s.sign?.getWorldQuaternion(face).invert();
    sign.act = () => {
      const t = blast.t,
        wide = sign.half.x * 2,
        fit = wide / (2 * Math.tan((s.cam.fov * Math.PI) / 360) * s.cam.aspect), // where it takes the whole width
        come = soft(clamp((t - 0.25) / 1.85)),
        hit = clamp((t - 2.72) / (COVER - 2.72)) ** 2,
        small = mix(1, 0.3, come), // small and close looks the same as big and far, and nothing gets in the way
        away = mix(mix(5.4, fit * 1.12, come), 0.55, hit) * small;
      sign.o.scale.setScalar(small);
      to.set(0.02, mix(-0.18, 0, come) * away, -away)
        .applyQuaternion(s.cam.quaternion)
        .add(s.cam.position);
      sign.o.position.copy(sign.from).lerp(to, clamp(t / 0.9));
      q1.copy(s.cam.quaternion)
        .multiply(q0.setFromEuler(spin.set((1 - come) * -7.2 + 0.05, (1 - come) * 1.2, 0.09 * (1 - hit))))
        .multiply(face);
      sign.o.quaternion.copy(q1);
      return t < COVER + 0.02;
    };
  }
}
