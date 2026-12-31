/* The end of the year, told like an event that happens only once. In the last minute the lanterns count in the sky, and
   he grows with everybody's gunpowder until he sits among the houses like a mountain. Then nothing is heard, and all the
   light of the town goes into him. At midnight sharp, the blow, in slow motion, coming at whoever is looking; it throws
   the camera up, to see the whole town answering, and the lanterns that carry the wishes write the new year.
   Here is the place: the town, the fire, the lanterns and the camera. What happens at each second is in show.js.
   Everything here comes from the time (`t`, in seconds from midnight) and the program, and not from what was there
   before, so whoever arrives late finds the same as the others */
import * as THREE from "three";
import { spotsOf } from "./count.js";
import { Fire } from "./fire.js";
import { chance, Lanterns } from "./lanterns.js";
import { COUNT, SHOW, SILENCE } from "./program.js";
import { V } from "./shapes.js";
import { OTHERS, Street } from "./street.js";

/* Seconds from midnight. The light of the town goes out, and the camera is on his face */
const CLOSE = -1.2;
/* The blow stays still for a moment, and his sign hits the lens */
export const BLOW = 0.1;
export const COVER = 3.05;
/* When the camera has finished going up */
const UP = 5.8;
/* How big he gets, and how big the town looks from above, next to the blast */
const TALLEST = 4.2;
const THROWN = 0.62;
/* Each time he grows takes this long */
const STRETCH = 1.1;
/* He grows with each gunpowder. While there is none, with the clock */
const ALONE = [-50, -40, -30, -20];
const LIGHTING = 0.35;
/* The town comes out of the night of every day, and at dawn it goes away the same way */
const OPEN = 1.8;
const FADE = 3;
/* The lanterns: how many there are, how many write the count, by how many digits it has, and how many the year */
const LANTERNS = 110;
const WRITERS = [40, 54];
const YEARLINGS = 84;

const soft = (k) => k * k * (3 - 2 * k);
const clamp = (k) => Math.max(0, Math.min(1, k));
const mix = (a, b, k) => a + (b - a) * k;

/* Where the camera is: [from, to, where it is, what it looks at, how wide it sees, and the same at the end], and `hand`
   is how much it moves, because someone is holding it. With a 1 at the end, the camera stands in the town, and he grows
   in front of it */
const SHOTS = [
  [-999, -41, [3.2, 2, 16.5], [0, 4, 0], 56, [1.4, 1.7, 13.5], [0, 4, 0], 56, 0.02, 1],
  [-41, -31, [-3, 1.2, 15.5], [0, 3.8, 0], 62, [-2.2, 1.1, 14], [0, 3.8, 0], 62, 0.035, 1],
  [-31, -21, [11.5, 12, 18.5], [0, 3.5, 0], 58, [10, 11, 17], [0, 3.5, 0], 58, 0.02, 1],
  [-21, -11, [-1.8, 1.7, 40], [0, 4, 0], 54, [-0.9, 1.6, 36], [0, 4.1, 0], 56, 0.03, 1],
  [-11, SILENCE, [2.6, 1.5, 41], [0, 4.2, 0], 58, [0.8, 1.3, 34], [0, 4.2, 0], 64, 0.1, 1],
  [SILENCE, CLOSE, [0, 1.7, 44], [0, 4, 0], 55, [0, 1.6, 42], [0, 4, 0], 55, 0.006, 1],
  [CLOSE, 0, [0.08, 2.78, 4.3], [0.02, 2.86, 0], 34, [0.02, 2.75, 3.5], [0, 2.86, 0], 33, 0.008],
  [0, COVER, [0.5, 0.5, 7.2], [0, 2.4, 0], 62, [0.15, 0.75, 8.1], [0, 2.7, 0], 63, 0.02],
  [COVER, UP, [0, 2.4, 9.5], [0, 2.6, -2], 62, [0, 16, 25], [0, 2.5, -12], 56, 0.05],
  [UP, 999, [0, 16, 25], [0, 2.5, -12], 56, [0, 17, 26], [0.3, 2.6, -40], 61, 0.03],
];
/* When each of the other viejos goes off */
export const burstOf = (i) => COVER + 0.55 + 2.7 * (i / OTHERS.length) ** 0.8;
const shotAt = (t) => SHOTS.find(([a, b]) => t >= a && t < b) ?? SHOTS.at(-1);
/* The count goes over his hat: how far up from the middle of the screen, and how tall, both next to the screen, for the
   ten last numbers and for the ones before */
const BOARD = [
  [0.245, 0.25],
  [0.265, 0.185],
];

const written = new Map();
const spots = (text, n) => {
  const key = `${text} ${n}`;
  if (!written.has(key)) written.set(key, spotsOf(text, n));
  return written.get(key);
};

/* When he grows, and how many times his size he is from there on: [[second, size], ...]. It takes the gunpowder there is,
   and between one and the next the clock never leaves him alone for long */
export function growthOf({ turns }) {
  const own = turns.map(({ at }) => at + LIGHTING),
    times = [...own, ...ALONE.filter((t) => own.every((one) => Math.abs(one - t) > 5)), COUNT].sort((a, b) => a - b);
  return times.map((at, i) => [at, TALLEST ** ((i + 1) / times.length)]);
}

/* How big he is next to the town. He overshoots a bit and settles, like something that was pushed out */
export function tallAt(growth, t, calm = false) {
  let tall = 1;
  for (const [at, next] of growth) {
    if (t < at) break;
    const k = (t - at) / STRETCH;
    tall += (next - tall) * (k > 3 ? 1 : 1 - Math.exp(-4.2 * k) * (calm ? 1 + 4.2 * k : Math.cos(7 * k)));
  }
  return tall;
}

/* In which wish each lantern of the year goes up. They are spread out, so the number fills in everywhere at once */
const groupOf = (i, groups) => Math.floor((((i * 37) % YEARLINGS) * groups) / YEARLINGS);

export class Night {
  constructor(scene) {
    this.s = scene;
    this.street = new Street(scene.s);
    this.fire = new Fire(scene.s, scene.level > 1 ? 5 : 7);
    this.lanterns = new Lanterns(scene, LANTERNS);
    this.black = new THREE.MeshBasicMaterial({ color: "#14323a", toneMapped: false });
    this.light = new THREE.MeshBasicMaterial({ color: "#ffe9bd", toneMapped: false });
    this.t = Number.NEGATIVE_INFINITY;
    this.year = 2027;
    this.growth = [];
    this.kick = 0;
    this.was = V();
    this.at = V();
    this.eye = V();
    this.right = V();
    this.up = V();
    this.board = BOARD.map(() => [V(), 1]); // where the numbers are, and how tall
    this.turn = new THREE.Quaternion();
    this.where = (one, i, into) => {
      if (this.t < 0) return this.counting(one, i, into);
      const size = this.answering(one, i, into),
        left = this.t < this.program.dawn ? 0 : 1 - this.deep; // at dawn they go on, higher and farther
      into.y += left * 9;
      return size * (1 - left);
    };
    scene.extras.push(this);
    // everything here gets ready now, and not the first time it shows, in the middle of the show
    scene.prepare();
  }
  get isOn() {
    return this.street.group.visible;
  }
  start(program, year) {
    const { s, street } = this;
    this.program = program;
    this.year = year;
    this.growth = growthOf(program);
    this.kick = 0;
    this.lens = [s.cam.near, s.cam.far, s.cam.fov];
    s.cam.near = 0.15;
    s.cam.far = 260;
    s.shot = (cam) => this.film(cam);
    s.frozen = null;
    s.tempo = 1;
    street.floor.uniforms.burnt.value = 0;
    this.fire.clear();
    this.t = SHOW;
    // before it shows, so nothing is ever where it was the last time
    this.set();
    street.group.visible = this.lanterns.group.visible = true;
  }
  stop() {
    const { s } = this;
    if (!this.isOn) return;
    this.street.group.visible = this.lanterns.group.visible = false;
    this.fire.clear();
    this.t = Number.NEGATIVE_INFINITY;
    s.shot = s.frozen = null;
    s.tempo = 1;
    s.rest = false;
    [s.cam.near, s.cam.far, s.cam.fov] = this.lens;
    s.cam.up.set(0, 1, 0);
    s.cam.clearViewOffset();
    s.grain();
    s.place(1);
  }
  /* How much of the drawing is the night, from 0, the page of every day, to 1 */
  get deep() {
    const { t } = this,
      { dawn } = this.program;
    return t < dawn ? soft(clamp((t - SHOW) / OPEN)) : 1 - soft(clamp((t - dawn - 0.2) / FADE));
  }

  /* ---------- The camera ---------- */
  /* It gets `cam` where it would be on any other day, and takes it from there */
  film(cam) {
    const { t, s, street } = this,
      { dawn } = this.program,
      shot = shotAt(t),
      [a, b, p0, l0, f0, p1, l1, f1, hand, board] = shot,
      from = Math.max(a, SHOW),
      calm = s.reduced,
      k = b > 900 ? soft(clamp((t - a) / 2.6)) : clamp((t - from) / (b - from)),
      e = calm ? 1 : t >= COVER ? 1 - (1 - k) ** (b > 900 ? 1 : 2.8) : k,
      w = calm ? 0 : hand + this.kick,
      n = (i) => Math.sin(t * 9.1 + i * 5) * 0.5 + Math.sin(t * 17.3 + i * 11) * 0.3 + Math.sin(t * 31 + i * 3) * 0.3,
      spot = p0.map((x, i) => mix(x, p1[i], e)),
      // how much of the shot there is, coming from the camera of every day and going back to it
      own = t < dawn ? soft(clamp((t - SHOW) / 2.4)) : 1 - soft(clamp((t - dawn) / 4.2)),
      [width, height] = s.size;
    if (board) {
      const size = street.shared.size.value;
      for (const i of [0, 1, 2]) spot[i] = i === 1 ? -0.345 + (spot[i] + 0.345) * size : spot[i] * size;
    }
    this.eye.copy(cam.position);
    this.turn.copy(cam.quaternion);
    // the words go below: he and the sky get a bit smaller and move up
    const room = 1 - s.below * 0.7,
      wide = (2 * Math.atan(Math.tan((mix(f0, f1, e) * Math.PI) / 360) / room) * 180) / Math.PI;
    cam.position.set(...spot.map((x, i) => x + n(i) * w));
    cam.up.set(calm ? 0 : Math.sin(t * 1.7) * hand * 0.3 + n(4) * w * 0.12, 1, 0);
    cam.lookAt(...l0.map((x, i) => mix(x, l1[i], e) + n(i + 3) * w * 0.5));
    cam.position.lerp(this.eye, 1 - own);
    cam.quaternion.slerp(this.turn, 1 - own);
    cam.fov = mix(this.lens[2], wide, own);
    cam.setViewOffset(width, height, 0, height * s.below * 0.35 * own, width, height);
    const e2 = height * s.size[2];
    street.bulbs.uniforms.e.value = e2;
    // the sparks were made for a camera that is far and sees little
    s.fx.dots.material.uniforms.e.value = (e2 * 0.0125) / Math.tan((cam.fov * Math.PI) / 360);
  }
  /* The blow: for a moment there is only his shape, against a flat color */
  still(k) {
    const { s } = this,
      hide = [this.street.group, this.lanterns.group, this.fire.mesh, s.floor, ...s.fx.all],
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

  /* ---------- The lanterns ---------- */
  /* Where one hangs when it has nothing to write. The first ones are paper, and near; the rest only a light, far away */
  loose(i, into) {
    const near = i < 44,
      deep = near ? 6 - 34 * chance(i, 11) : -34 - 24 * chance(i, 11);
    return into.set(
      (i % 2 ? 1 : -1) * (3.4 + (near ? 9 : 19) * chance(i, 12)),
      (near ? 8.4 : 9) + (near ? 12 : 22) * chance(i, 13),
      deep,
    );
  }
  /* Its spot in a number, or null if that number doesn't need it. The numbers are behind him, and always in the same
     place of the screen */
  writes(i, text, into) {
    const n = WRITERS[text.length - 1];
    if (i >= n) return null;
    const list = spots(text, n),
      tall = this.board[text.length - 1][1];
    return into
      .copy(this.board[text.length - 1][0])
      .addScaledVector(this.right, list[i * 2] * tall)
      .addScaledVector(this.up, list[i * 2 + 1] * tall);
  }
  /* Where the numbers go with the camera as it is now */
  hang() {
    const { cam } = this.s,
      deep = cam.position.length() * 1.7 + 2;
    cam.updateMatrixWorld();
    this.right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    this.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    this.board.forEach((one, i) => {
      const [high, tall] = BOARD[i];
      one[0]
        .set(0, high * 2, 0.5)
        .unproject(cam)
        .sub(cam.position)
        .normalize()
        .multiplyScalar(deep)
        .add(cam.position);
      one[1] = tall * 2 * deep * Math.tan((cam.fov * Math.PI) / 360);
    });
  }
  /* Before midnight they write the seconds that are left, and then he swallows them */
  counting(one, i, into) {
    const { t, street, was } = this,
      // the last ones are for the people to say
      n = Math.max(Math.ceil(-t), Math.ceil(-SILENCE) + 1),
      fresh = clamp((n + t) / 0.42), // since this number began
      gather = soft(clamp((t - SHOW - 0.3 - (i % 7) * 0.06) / 1.7)),
      now = this.writes(i, String(n), into);
    // the ones that hang loose belong to the town, and the ones that write, to the screen
    const hang = (to) => {
      this.loose(i, to);
      street.place(to.x, to.y, to.z, to);
      return one.size * street.shared.size.value;
    };
    let size = now ? one.size * 0.105 * this.board[String(n).length - 1][1] : hang(into);
    if (gather < 1) {
      // from the rooftops
      street.place(into.x * 1.2, 2.5, -14 * chance(i, 14), was);
      into.lerpVectors(was, into, gather);
      size *= gather;
    } else if (fresh < 1) {
      const before = String(n + 1),
        old = this.writes(i, before, was) ? one.size * 0.105 * this.board[before.length - 1][1] : hang(was);
      into.lerpVectors(was, into, soft(fresh));
      size = mix(old, size, soft(fresh));
    }
    // all the light goes into him: first the ones that weren't writing
    const from = SILENCE + (now ? 0.42 + (i % 9) * 0.02 : 0.05 + (i % 23) * 0.022),
      pulled = clamp((t - from) / 0.55) ** 2.4;
    if (!pulled) return size;
    into.lerp(was.set(0, 1.9, 0.2), pulled);
    return pulled < 1 ? size * (1 - 0.85 * pulled) : 0;
  }
  /* After it they come out of him, and with each wish that is read some more go to their spot in the year */
  answering(one, i, into) {
    const { t, was } = this,
      { wishes, year } = this.program,
      out = t - COVER;
    if (out < 0) return 0;
    const a = i * 2.39996,
      far = 5 + 15 * one.put[0],
      open = 1 - Math.exp(-out * (0.9 + one.put[1] * 0.5));
    into.set(Math.cos(a) * far * open, 1 + (9 + 17 * one.put[1]) * open, Math.sin(a) * far * 0.8 * open - 8 * open);
    let size = one.size * 0.88 * open ** 0.3;
    if (i >= YEARLINGS) return size;
    const list = spots(String(this.year), YEARLINGS),
      group = wishes.length ? groupOf(i, wishes.length) : 0,
      turn = wishes[group],
      speaks = turn && i === this.speaker(group),
      // the one that carries the wish waits in front until it has been read
      leaves = !turn ? year - 1.9 + one.put[0] * 0.5 : turn.at + (speaks ? turn.long - 1 : 0.5 + one.put[0] * 0.9),
      k = soft(clamp((t - leaves) / (speaks ? 1 : 1.4)));
    if (speaks) {
      const near = soft(clamp((t - turn.at + 0.2) / 0.9));
      was.set(0, 0.35, -4.6).applyQuaternion(this.s.cam.quaternion).add(this.s.cam.position);
      into.lerp(was, near);
      size = mix(size, 1.05, near);
    }
    into.lerp(was.set(list[i * 2] * 7.5, 21 + list[i * 2 + 1] * 8.8, -26), k);
    return mix(size, one.size * 1.12, k);
  }
  /* The lantern that carries the wish of a group: one of those made of paper */
  speaker(group) {
    const { wishes } = this.program;
    for (let i = 0; i < YEARLINGS; i++) if (groupOf(i, wishes.length) === group) return i;
    return -1;
  }

  /* ---------- Each frame ---------- */
  step(dt) {
    if (!this.isOn) return;
    const { s } = this;
    this.t = s.burning ? s.burning.at : this.t + dt;
    this.fire.step(dt);
    // with so much fire nobody looks at the shadows: an old one will do
    s.rest = this.t >= 0 && this.t < this.program.dawn;
    this.kick *= Math.exp(-dt * 7);
    for (const o of this.street.lights.slice(1)) o.w *= Math.exp(-dt * 0.45);
    if (s.burning?.quiet) return;
    this.set();
  }
  /* The town as it is at this second */
  set() {
    const { s, t, street, fire, growth } = this,
      { fx } = s,
      { year } = this.program,
      u = street.shared,
      [main] = street.lights;
    street.resize(t < COVER ? 1 / tallAt(growth, t, s.reduced) : THROWN);
    u.veil.value.set(s.mood.page).convertLinearToSRGB();
    u.deep.value = this.deep;
    u.awake.value =
      t < SILENCE ? soft(clamp((t - SHOW) / 2.6)) : t < 0 ? 1 - soft(clamp((t - SILENCE) / 1.1)) : t < COVER ? 0.8 : 1;
    if (t < 0) {
      const { position: p, intensity } = fx.lamp.intensity > fx.steady.intensity ? fx.lamp : fx.steady;
      main.set(p.x, p.y + 0.6, p.z, intensity * 0.05);
      // each time he grows the ground lights up around him, and more people wake up
      const i = growth.findLastIndex(([at]) => t >= at),
        since = i < 0 ? 0 : t - growth[i][0],
        reach = 45 / growth.length;
      u.wave.value = (i + 1) * reach - reach * Math.exp(-since * 2.2);
      u.ring.value = i < 0 ? 0 : 1.6 * Math.exp(-since * 2.4);
      u.fallen.value = u.glow.value = 0;
      u.clear.value = i < 0 ? 0 : 1;
      if (i < 0) u.wave.value = 0;
    } else {
      const slow = t < COVER,
        after = Math.max(0, t - COVER),
        flick = 1 + (s.reduced ? 0 : Math.sin(t * 23) * 0.07 + Math.sin(t * 37) * 0.05),
        power = slow ? mix(3.4, 2.5, t / COVER) : 1.0 + 2.6 * Math.exp(-after * 1.1);
      main.set(0, slow ? 2.2 : 3, 0.2, power * flick);
      u.wave.value = slow ? 1 + t * 2.2 : 7.6 + after * 15;
      u.ring.value = 1;
      u.glow.value = slow ? 0.5 : 0.35 + 0.2 * Math.min(1, after / 3);
      u.fallen.value = slow ? 0 : OTHERS.findLastIndex((_, i) => t >= burstOf(i)) + 1;
      u.clear.value = slow ? 1 : 0;
      street.floor.uniforms.burnt.value = clamp(after);
      fire.material.uniforms.under.value = slow ? 1.2 : 1.4 * flick;
      fire.material.uniforms.heart.value.set(0, 1, 0);
      const glare = slow ? 0.5 - t * 0.1 : (0.5 * Math.exp(-after * 0.8) + 0.1 * flick) * this.deep;
      if (after < 12) {
        fx.lamp.position.set(0, 2, 1.4);
        fx.lamp.intensity = power * 9 * this.deep;
        // the glare of the fire, over everything
        fx.halo.visible = true;
        fx.halo.position.set(0, slow ? 2 : 1.6, 0);
        fx.halo.scale.setScalar(slow ? 13 + t * 3 : 15);
        fx.halo.material.opacity = glare * (1 - clamp(after - 11));
      }
    }
    if (t < 0) {
      s.place(0);
      this.hang();
    }
    // when the year is complete it lights up all at once
    const done = t - year;
    this.lanterns.update(t, this.where, done > 0 ? 1 + 0.45 * Math.exp(-done * 1.3) : 1);
  }
}

/* What comes at the lens while everything goes slow: a shoe, a glove, his glasses and his hat go by, and at the end his
   sign stays in front, to be read, and covers everything */
export function lens(night) {
  const { s } = night,
    q0 = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    to = V(0, 0, 0),
    spin = new THREE.Euler();
  const fly = (q, from, long, x, y, turn, near = 0.4) => {
    q.act = () => {
      const k = (night.t - from) / long;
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
  /* From there on they are free: they fall from the sky and end up on the ashes, as on any other day */
  const drop = (q, x, y) => {
    q.act = null;
    q.t = 0;
    q.from.set(x, y, 1);
    q.o.scale.setScalar(1);
    return true;
  };
  const hat = s.flying.find((q) => q.kind === "hat");
  if (hat)
    hat.act = () => {
      if (night.t >= COVER) return drop(hat, 1.5, 15);
      const k = clamp(night.t / COVER);
      hat.o.position.copy(hat.from).add(to.set(-0.5 * k, 3.1 * k ** 0.6, 2.4 * k));
      hat.o.setRotationFromEuler(spin.set(-1.1 * k, 3.4 * k, 0.5 * k));
      return true;
    };
  const sign = s.flying.find((q) => q.kind === "sign");
  if (sign) {
    const face = new THREE.Quaternion();
    s.sign?.getWorldQuaternion(face).invert();
    sign.act = () => {
      if (night.t >= COVER) return drop(sign, -2.5, 11);
      const t = night.t,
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
      return true;
    };
  }
}
