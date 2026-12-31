/* What keeps the viejo alive: he breathes, looks around, plays with his feet, dozes off, and answers when he is tapped.
   Nothing here touches his shapes or his colors. It only moves the groups that scene.js puts together */
import * as THREE from "three";
import { BACK, HEAD } from "./pieces.js";
import { mix, V } from "./shapes.js";

const { sin, cos, PI, max, min, exp } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
/* From 0 to 1 and back: `into` seconds to arrive and `out` seconds to leave, within `long` */
const smooth = (x) => x * x * (3 - 2 * x);
const hold = (t, long, into = 0.3, out = 0.4) => smooth(clamp(t / into)) * smooth(clamp((long - t) / out));
/* A part of a gesture: from 0 to 1 between two moments */
const span = (t, a, b) => clamp((t - a) / (b - a));
/* How much a value gets closer to another in `dt` seconds, the same at any speed */
const near = (dt, speed) => 1 - exp(-dt * speed);

/* ---------- Arms ---------- */

/* `s` is the side: -1 is on the left of whoever looks at him. The arm turns whole, from the shoulder */
const shoulder = (s) => V(s * 0.56, 1.93, BACK);
const wrist = (s) => V(s * 0.8, 0.9, 0.58);
const ankle = (s) => V(s * 0.9, 0.12, 1.56);
const frameOf = (hand, elbow) => {
  const x = hand.clone().normalize(),
    z = hand.clone().cross(elbow).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
};
/* The turn that takes the hand and the elbow from his lap to where they are asked, seen from the shoulder */
const reach = (s, hand, elbow) => {
  const rest = frameOf(V(s * 0.74, 0.86, 0.74).sub(shoulder(s)), V(s * 1.08, 1.3, -0.22).sub(shoulder(s)));
  return frameOf(V(s * hand[0], hand[1], hand[2]), V(s * elbow[0], elbow[1], elbow[2])).multiply(rest.invert());
};
const ARMS = {
  hat: [
    [0.02, 1.36, 0.95],
    [1, 0.3, 0.4],
  ],
  wave: [
    [0.72, 1.3, 0.5],
    [1, 0.1, 0.3],
  ],
};
const POSES = {};
for (const k in ARMS) POSES[k] = { "-1": reach(-1, ...ARMS[k]), 1: reach(1, ...ARMS[k]) };

/* Turns a group around a point that isn't its own */
const at = V(0, 0, 0);
const turn = (g, pivot, q) => {
  g.quaternion.copy(q);
  g.position.copy(pivot).sub(at.copy(pivot).applyQuaternion(q));
};

/* ---------- Gestures ---------- */

/* Each one lasts `long` seconds and writes on the pose `p` where everything should be at second `t`.
   `m` is 1, and less when the phone asks for less motion */
export const GESTURES = {
  /* Lifts his hat with his hand */
  hat: {
    long: 2.3,
    play(p, t, m) {
      const up = hold(t, 2.05, 0.42, 0.5),
        lift = hold(t - 0.42, 1.15, 0.3, 0.32);
      p.arm[-1] = ["hat", up];
      p.lift = lift;
      p.hat = lift;
      p.nod += lift * 0.17;
      p.roll += up * 0.05;
      p.lean += up * 0.03 * m;
      p.smile = lift * 0.6;
      p.watch = 1;
    },
  },
  /* Waves */
  wave: {
    long: 2.5,
    play(p, t, m) {
      const up = hold(t, 2.4, 0.4, 0.5);
      p.arm[-1] = ["wave", up];
      p.wave = sin((t - 0.3) * 11) * up * hold(t - 0.3, 1.75, 0.2, 0.3) * m;
      p.roll -= up * 0.09;
      p.lean -= up * 0.03 * m;
      p.smile = up * 0.5;
      p.watch = 1;
    },
  },
  /* Laughs out loud, with his whole body */
  laugh: {
    long: 2.2,
    play(p, t, m) {
      const on = hold(t, 2.1, 0.25, 0.45),
        shake = sin(t * 21) * on * m;
      p.nod -= on * 0.2;
      p.lean += sin(t * 5) * 0.03 * on * m;
      p.sign = on * 0.12 + max(0, shake) * 0.12;
      p.roll += sin(t * 5) * 0.05 * on;
      p.rise += max(0, shake) * 0.035;
      p.puff += shake * 0.018;
      p.hat = max(0, shake) * 0.18;
      p.beard += sin(t * 21) * 0.06 * on * m;
      p.smile = on;
      p.toes[-1] += on * 0.1;
      p.toes[1] += on * 0.1;
    },
  },
  /* Jumps in his seat, with his eyes wide open */
  jump: {
    long: 1.7,
    play(p, t, m) {
      const get = t < 0.13 ? t / 0.13 : 0,
        air = span(t, 0.13, 0.55),
        land = t > 0.55 ? exp(-(t - 0.55) * 7) * cos((t - 0.55) * 19) : 0;
      p.quick = 1;
      p.rise += sin(air * PI) * 0.34 * m;
      p.squash += (get * 0.05 + land * 0.06 - sin(air * PI) * 0.045) * m;
      p.hat = sin(span(t, 0.2, 0.75) * PI) * 0.9 * m;
      p.wide = hold(t - 0.08, 1.2, 0.1, 0.35);
      p.toes[-1] -= sin(air * PI) * 0.35;
      p.toes[1] -= sin(air * PI) * 0.35;
      p.nod -= hold(t, 1.2, 0.12, 0.4) * 0.08;
      p.watch = 1;
    },
  },
  /* Shows his sign */
  show: {
    long: 3,
    play(p, t, m) {
      const up = hold(t, 2.9, 0.45, 0.6);
      p.sign = up;
      p.tilt = sin(t * 5.5) * 0.05 * up * m;
      p.nod += up * 0.1 * (1 - span(t, 0.9, 1.3));
      p.roll += up * 0.07;
      p.smile = up * 0.3;
      p.watch = span(t, 0.9, 1.3);
    },
  },
  /* Plays with the tips of his feet, to a song only he hears */
  feet: {
    long: 4,
    calm: true,
    play(p, t, m) {
      const on = hold(t, 3.9, 0.4, 0.5) * m,
        beat = t * 6.4;
      p.toes[-1] += max(0, sin(beat)) * 0.55 * on;
      p.toes[1] += max(0, -sin(beat)) * 0.55 * on;
      p.roll += sin(beat) * 0.055 * on;
      p.lean += sin(beat) * 0.016 * on;
      p.rise += Math.abs(sin(beat)) * 0.016 * on;
      p.smile = on * 0.25;
    },
  },
  /* Nods off, and wakes with a start */
  doze: {
    long: 5.6,
    calm: true,
    play(p, t, m) {
      const down = smooth(span(t, 0.3, 3.6)) * (1 - span(t, 3.9, 4.05)),
        up = hold(t - 3.95, 1.1, 0.08, 0.7);
      p.nod += down * 0.3 - up * 0.08;
      p.roll += down * 0.12;
      p.shut = smooth(span(t, 0.2, 1.7)) * (1 - span(t, 3.9, 3.98));
      p.wide = up * 0.8;
      p.rise += up * 0.05 * m;
      p.hat = up * 0.25 * m;
      p.look = down;
    },
  },
};
/* What each tap gets, in turns, and what he does on his own */
export const ANSWERS = ["hat", "jump", "wave", "laugh", "show"];
export const HABITS = ["feet", "show", "doze", "wave", "laugh"];
/* With less motion: no jumps and nothing that repeats fast */
const GENTLE = ["hat", "wave", "show"];

const still = () => ({
  arm: { "-1": null, 1: null },
  wave: 0,
  lift: 0,
  hat: 0,
  nod: 0,
  roll: 0,
  lean: 0,
  rise: 0,
  puff: 0,
  squash: 0,
  beard: 0,
  sign: 0,
  tilt: 0,
  toes: { "-1": 0, 1: 0 },
  smile: 0,
  wide: 0,
  shut: 0,
  look: 0, // 1 keeps his gaze down
  watch: 0, // 1 looks at whoever is in front
  quick: 0, // 1 follows the gesture with no delay
});
const FOLLOWED = [
  "lift",
  "hat",
  "nod",
  "roll",
  "lean",
  "rise",
  "puff",
  "beard",
  "sign",
  "tilt",
  "smile",
  "wide",
  "shut",
];

const X = V(1, 0, 0);
const Y = V(0, 1, 0);
const Z = V(0, 0, 1);
const UP = V(0, 0, 0);

export class Motion {
  constructor(reduced) {
    this.reduced = reduced;
    this.much = reduced ? 0.4 : 1;
    this.reset();
  }
  reset() {
    this.t = 0;
    this.gesture = null;
    this.pose = still();
    this.arms = { "-1": new THREE.Quaternion(), 1: new THREE.Quaternion() };
    this.hands = { "-1": 0, 1: 0 }; // how far each hand is from his lap
    this.gaze = { x: 0, y: 0 };
    this.goal = { x: 0, y: 0 };
    this.glance = 1.6;
    this.blink = 2;
    this.wait = 3.4;
    this.taps = 0;
    this.last = "";
    this.has = {}; // whether he wears a hat and a sign: without them there is nothing to lift or show
    this.settling = 0;
    this.seen = 0; // seconds left following the finger
    this.stare = 0; // 1 keeps his eyes wide open
    this.clutch = 0; // 1 holds on to his hat
    this.start = { t: 9, side: 0, k: 0 }; // the last noise that made him jump
    this.drag = 0;
  }
  /* A gesture that needs every frame. Breathing and swaying look the same with half of them */
  get busy() {
    return Boolean(this.gesture && !GESTURES[this.gesture.name].calm) || this.settling > 0;
  }
  do(name) {
    this.gesture = { name, t: 0 };
    this.wait = 3.5 + Math.random() * 3.5;
    this.last = name;
  }
  /* The answer to a tap, in turns */
  answer() {
    const list = this.can(this.reduced ? GENTLE : ANSWERS);
    this.do(list[this.taps++ % list.length]);
  }
  can(list) {
    return list.filter((k) => this.has[k] !== false);
  }
  /* Follows a finger or the mouse for a moment. `x` and `y` go from -1 to 1 */
  follow(x, y) {
    this.goal.x = x * 0.75;
    this.goal.y = y * 0.8;
    this.seen = 1.8;
  }
  /* A noise makes him start: he jumps in his seat, shrinks away from it and looks. `side` is -1, 0 or 1 */
  jolt(side, k) {
    this.start = { t: 0, side, k };
  }
  /* Before he bursts: whatever he was doing ends */
  hush() {
    this.gesture = null;
  }
  think(dt, quiet) {
    this.seen -= dt;
    this.glance -= dt;
    if (this.seen <= 0 && this.glance <= 0) {
      // most of the time he looks at whoever is there; sometimes to the sides, at his gunpowder or at the sign
      const [x, y] = [
        [0, 0],
        [0.15, 0.05],
        [-0.85, 0.12],
        [0.9, 0.1],
        [-0.7, -0.7],
        [0.75, -0.65],
        [0, -0.85],
        [0.3, 0.55],
      ][Math.floor(Math.random() * 8)];
      this.goal = { x, y };
      this.glance = 1.1 + Math.random() * 2.4;
    }
    this.blink -= dt;
    if (this.blink < -0.16) this.blink = Math.random() < 0.18 ? 0.12 : 1.8 + Math.random() * 3.2;
    if (quiet || this.gesture || this.reduced) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const list = this.can(HABITS).filter((k) => k !== this.last);
    this.do(list[Math.floor(Math.random() * list.length)]);
  }
  /* Moves him `dt` seconds. `sway` is how much the gunpowder shakes him, and `quiet` leaves him without ideas */
  step(o, dt, sway, quiet) {
    this.t += dt;
    this.think(dt, quiet);
    const t = this.t,
      m = this.much,
      want = still(),
      p = this.pose,
      g = this.gesture;
    if (g) {
      g.t += dt;
      GESTURES[g.name].play(want, g.t, m);
      if (g.t >= GESTURES[g.name].long) {
        this.gesture = null;
        this.settling = 0.5;
      }
    }
    this.settling = max(0, this.settling - dt);
    if (this.clutch) {
      want.arm[-1] = ["hat", this.clutch];
      want.nod += this.clutch * 0.1;
    }
    this.start.t += dt;
    if (this.start.t < 1.4) {
      const { t: s, side, k } = this.start,
        up = sin(span(s, 0.02, 0.34) * PI),
        away = hold(s, 1.3, 0.07, 0.8);
      want.rise += up * 0.16 * k * m;
      want.squash += (exp(-s * 8) * sin(s * 26) * 0.05 - up * 0.02) * k * m;
      want.hat += sin(span(s, 0.06, 0.55) * PI) * 0.7 * k * m;
      want.lean += side * away * 0.09 * k;
      want.roll += side * away * 0.12 * k;
      want.nod += away * 0.06 * k;
      want.wide = max(want.wide, away * 0.8);
      for (const f of [-1, 1]) want.toes[f] -= up * 0.35 * k;
      want.quick = 1;
    }
    if (this.stare) want.wide = max(want.wide, this.stare);

    // everything follows the gesture with a little weight, so one can cut another short without a jump
    const k = near(dt, want.quick ? 60 : 16);
    for (const key of FOLLOWED) p[key] += (want[key] - p[key]) * k;
    p.squash += (want.squash - p.squash) * near(dt, 60);
    for (const s of [-1, 1]) {
      p.toes[s] += (want.toes[s] - p.toes[s]) * near(dt, 20);
      const [name, w] = want.arm[s] || ["", 0],
        q = Q.identity();
      if (name) q.slerp(POSES[name][s], w);
      this.arms[s].slerp(q, near(dt, 18));
      this.hands[s] += (w - this.hands[s]) * near(dt, 18);
    }
    p.wave += (want.wave - p.wave) * near(dt, 30);

    // his gaze: the eyes get there first and the head comes after
    const down = want.look,
      tx = mix(this.goal.x, 0, max(want.watch, down)),
      ty = mix(mix(this.goal.y, 0, want.watch), -0.6, down);
    this.gaze.x += (tx - this.gaze.x) * near(dt, 4.5);
    this.gaze.y += (ty - this.gaze.y) * near(dt, 4.5);

    // breathing: the chest fills and the shoulders and the head go up with it
    const air = (0.5 - 0.5 * cos(t * 1.75)) * (this.reduced ? 0.6 : 1),
      drift = sin(t * 0.62) * m,
      { body, torso, head, hat, beard, eyes, sign, limbs } = o;
    torso.scale.set(1 + air * 0.012 + p.puff, 1 + air * 0.013 - p.puff * 0.5, 1 + air * 0.03 + p.puff);
    const lean = -0.045 + p.lean + drift * 0.02 + sin(t * 2.6) * 0.05 * sway * m,
      bend = sin(t * 0.41) * 0.012 * m;
    torso.rotation.set(bend, 0, lean);
    // the head sits on the chest, wherever the chest goes
    at.set(...HEAD).applyAxisAngle(Z, -0.045);
    UP.set(HEAD[0], HEAD[1] * torso.scale.y, HEAD[2])
      .applyAxisAngle(Z, lean)
      .applyAxisAngle(X, bend);
    head.position.set(HEAD[0] + UP.x - at.x, HEAD[1] + UP.y - at.y, HEAD[2] + UP.z - at.z);
    head.rotation.set(
      0.04 + p.nod - this.gaze.y * 0.2 - air * 0.02,
      this.gaze.x * 0.42,
      0.07 + p.roll + drift * 0.03 - this.gaze.x * 0.05,
    );
    body.position.y = p.rise;
    body.scale.set(1 + p.squash, 1 - p.squash, 1 + p.squash);

    // the hat and the beard are loose: they get there late
    const swing = head.rotation.x + head.rotation.z * 0.6 - p.rise;
    this.drag += (swing - this.drag) * near(dt, 7);
    const late = clamp(this.drag - swing, -0.3, 0.3) * m;
    if (hat) {
      hat.position.y = hat.userData.y + p.hat * 0.3 + max(0, late) * 0.12;
      hat.rotation.set(-0.06 - p.lift * 0.32 + late * 0.35, 0.12, -0.05 - p.lift * 0.08);
    }
    if (beard) beard.rotation.set(late * 0.22, 0, p.beard + late * 0.12);

    // eyes: they slide towards what he looks at, blink fast, and close halfway when he smiles
    const closing = this.blink < 0 ? sin(clamp(-this.blink / 0.16) * PI) : 0,
      open = 1.25 * (1 + p.wide * 0.35) * (1 - p.smile * 0.5) * (1 - max(closing, p.shut) * 0.9);
    for (const e of eyes) {
      e.scale.y = max(0.12, open);
      e.scale.x = 1 + p.wide * 0.25 + p.smile * 0.12;
    }
    if (eyes.length) {
      const both = eyes[0].parent;
      both.position.set((tx * 0.6 + this.gaze.x * 0.4) * 0.028 * (1 - p.shut), this.gaze.y * 0.022, 0);
    }

    // arms: each one with its glove, which also bends at the wrist
    for (const s of [-1, 1]) {
      const from = SHOULDER[s],
        q = Q.setFromAxisAngle(X, -p.sign * 0.34).multiply(this.arms[s]);
      Q3.setFromAxisAngle(Z, p.wave * 0.16 * (s < 0 ? 1 : 0));
      q.premultiply(Q3);
      for (const g of limbs.sleeve[s]) turn(g, from, q);
      for (const g of limbs.glove[s]) {
        turn(g, from, q);
        // the wrist
        Q2.setFromAxisAngle(Y, (s < 0 ? p.wave * 0.5 : 0) - this.hands[s] * s * 0.25);
        const w = WRIST[s];
        at.copy(w).applyQuaternion(Q2);
        UP.copy(w).sub(at).applyQuaternion(q);
        // away from his lap nothing hides the gap with the sleeve, so the hand goes into it
        UP.addScaledVector(at.copy(FOREARM[s]).applyQuaternion(q), -0.17 * this.hands[s]);
        g.position.add(UP);
        g.quaternion.multiply(Q2);
      }
      for (const g of limbs.shoe[s])
        turn(g, ANKLE[s], Q2.setFromAxisAngle(X, -p.toes[s] * 0.5).multiply(Q3.setFromAxisAngle(Y, s * p.toes[s])));
    }
    // the sign goes up with both hands, and hangs from the one that is left when the other lets go
    if (sign) {
      const s = this.hands[1] > this.hands[-1] ? -1 : 1,
        loose = max(this.hands[1], this.hands[-1]);
      turn(sign, SHOULDER[1], Q.setFromAxisAngle(X, -p.sign * 0.34));
      Q2.setFromAxisAngle(Z, p.tilt + s * loose * 0.1);
      at.set(s * 0.6, 0.9, 0.72);
      UP.copy(at).sub(at.clone().applyQuaternion(Q2)).applyQuaternion(Q);
      sign.position.add(UP);
      sign.quaternion.multiply(Q2);
    }
  }
}
const Q = new THREE.Quaternion();
const Q2 = new THREE.Quaternion();
const Q3 = new THREE.Quaternion();
const SHOULDER = { "-1": shoulder(-1), 1: shoulder(1) };
const WRIST = { "-1": wrist(-1), 1: wrist(1) };
const FOREARM = { "-1": V(0.18, -0.07, 0.32).normalize(), 1: V(-0.18, -0.07, 0.32).normalize() };
const ANKLE = { "-1": ankle(-1), 1: ankle(1) };
