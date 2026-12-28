/* The New Year wishes: small sealed letters that float around the viejo, each with its own light. Nobody reads them
   before midnight, so here they are only paper: the words never get to this file.
   Use: `const wishes = new Wishes(scene)`, and then `wishes.show(names)` every time the list changes */
import * as THREE from "three";
import { V } from "./shapes.js";

/** What gives the look. The preview of the link draws the same letter with these. */
export const WISH = {
  width: 0.46,
  height: 0.31,
  paper: "#ecdcbc",
  flap: "#fff6e2",
  seal: "#c4553d",
  light: "#ffb45a",
  halo: 0.95,
};
const SPARKS = ["#ffd27a", "#fff0c8", "#ffb45a"];
/** Seconds each one takes to fall into place, and between one and the next when several come together. */
const FALL = 2.4,
  NEXT = 0.45;

/* Where each one floats, in degrees from his right hand and over his head: first his sides, where they show the most,
   and then an arch over the hat. Never in front of his face or his sign */
const SPOTS = [...[17, -9, 43, 4, 30, -22].flatMap((a) => [180 - a, a - 5]), ...[74, 106, 90, 62, 118, 82, 98]];
/** How many fit without hiding him. Past this, each new one takes the place of the oldest. */
export const MOST_WISHES = SPOTS.length;
export const wishSpot = (i) => {
  const a = (SPOTS[i] * Math.PI) / 180,
    tall = 2.05 + 0.42 * Math.max(0, Math.sin(a)) ** 3;
  return V(Math.cos(a) * (1.86 + 0.12 * Math.sin(i * 5.1)), 1.85 + Math.sin(a) * tall, 0.1 + 0.42 * Math.sin(i * 2.7));
};

/* A closed letter: the paper, its flap and the seal */
function letter() {
  const { width, height } = WISH,
    [w, h] = [width / 2, height / 2],
    points = [],
    colors = [];
  const face = (color, ...corners) => {
    const { r, g, b } = new THREE.Color(color);
    for (const c of corners) {
      points.push(...c);
      colors.push(r, g, b);
    }
  };
  for (const z of [0, -0.014]) face(WISH.paper, [-w, -h, z], [w, -h, z], [w, h, z], [-w, -h, z], [w, h, z], [-w, h, z]);
  face(WISH.flap, [-w, h, 0.004], [0, -h * 0.12, 0.022], [w, h, 0.004]);
  for (let i = 0; i < 10; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / 10) * Math.PI * 2),
      r = height * 0.16,
      dot = (q) => [Math.cos(q) * r, Math.sin(q) * r - h * 0.12, 0.03];
    face(WISH.seal, [0, -h * 0.12, 0.03], dot(a), dot(b));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export class Wishes {
  constructor(scene) {
    this.scene = scene;
    this.t = 0;
    this.list = [];
    this.gone = 0;
    this.papers = new THREE.InstancedMesh(
      letter(),
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.85,
        emissive: WISH.light,
        emissiveIntensity: 0.16,
      }),
      MOST_WISHES,
    );
    const lights = new THREE.BufferGeometry();
    for (const name of ["position", "color"])
      lights.setAttribute(name, new THREE.BufferAttribute(new Float32Array(MOST_WISHES * 3), 3));
    this.lights = new THREE.Points(
      lights,
      new THREE.PointsMaterial({
        map: scene.glow.material.map,
        // sizes are for a field of view of 90 degrees, and this camera sees far less
        size: WISH.halo / Math.tan((scene.cam.fov * Math.PI) / 360),
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.papers.count = 0;
    lights.setDrawRange(0, 0);
    for (const o of [this.papers, this.lights]) {
      o.frustumCulled = false; // they move, and three.js only measures them once
      scene.world.add(o);
    }
    this.tint = new THREE.Color(WISH.light);
    this.dummy = new THREE.Object3D();
    this.at = V();
    scene.extras.push(this);
    scene.prepare();
  }
  /* The wishes he has now, each with a name that doesn't change. The first time they are already there, and after that
     each new one falls from above */
  show(names) {
    const falls = Boolean(this.shown);
    this.shown = true;
    const kept = names.slice(-MOST_WISHES);
    this.list = this.list.filter((one) => kept.includes(one.name));
    let wait = 0;
    for (const name of kept) {
      if (this.list.some((one) => one.name === name)) continue;
      const taken = new Set(this.list.map((one) => one.spot));
      let spot = 0;
      while (taken.has(spot)) spot++;
      const since = falls ? this.t + wait : Number.NEGATIVE_INFINITY;
      if (falls) wait += NEXT;
      this.list.push({ name, spot, home: wishSpot(spot), since, landed: !falls });
    }
    this.scene.stir(wait + FALL + 1);
    this.place();
  }
  /* When he bursts they let go and rise into the sky, from 0 (floating around him) to 1 (gone) */
  leave(k) {
    this.gone = k;
  }
  step(dt) {
    this.t += dt;
    if (this.list.length) this.place();
  }
  place() {
    const { dummy: o, at, scene, t } = this,
      still = scene.reduced ? 0 : 1,
      { position: p, color: c } = this.lights.geometry.attributes;
    let n = 0;
    for (const one of this.list) {
      const { home, spot } = one,
        k = Math.min(1, (t - one.since) / FALL);
      if (k < 0) continue;
      const left = still * (1 - k) ** 2, // how much of the fall is left
        beat = t * 0.7 + spot * 2.1;
      at.set(
        home.x * (1 - left * 0.75) + Math.sin(k * 9) * 0.5 * left,
        home.y + 3.1 * left + Math.sin(beat) * 0.07 * still,
        home.z + 2.2 * left,
      );
      // each one lets go at its own moment, pushed out by the blast
      const up = Math.min(1, Math.max(0, this.gone * 1.5 - (spot % 5) * 0.1));
      at.set(at.x * (1 + up * 0.9), at.y + up ** 1.6 * 6.5, at.z);
      o.position.copy(at);
      o.rotation.set(
        Math.sin(beat * 0.8) * 0.14 * still + left * 2.4,
        0.3 + Math.sin(spot * 2.3) * 0.22 + Math.sin(beat * 0.6) * 0.3 * still,
        Math.sin(spot * 1.7) * 0.26 + Math.sin(beat) * 0.08 * still + left * 3,
      );
      // it shines more while it falls and right after it lands
      const fresh = Math.max(0, 1 - Math.max(0, t - one.since - FALL) / 2.5);
      o.scale.setScalar(Math.min(1, k * 5 + (still ? 0 : 1)) * (1 + 0.35 * fresh * still) * (1 - up ** 3));
      o.updateMatrix();
      this.papers.setMatrixAt(n, o.matrix);
      const shine = (0.32 + 0.1 * Math.sin(beat * 1.9) * still + 0.5 * fresh + Math.min(up * 4, 0.4)) * (1 - up ** 4);
      p.setXYZ(n, at.x, at.y, at.z);
      c.setXYZ(n, this.tint.r * shine, this.tint.g * shine, this.tint.b * shine);
      n++;
      if (one.landed) continue;
      scene.world.localToWorld(at);
      if (k === 1) {
        one.landed = true;
        scene.fx.burst(at, 34, 1.1, SPARKS, 0, 6, 0.4);
      } else if (still) scene.fx.spark(at.x, at.y, at.z, 0, -0.1, 0, SPARKS[Math.floor(t * 30) % 3], 4.5, 0.7, 0.5);
    }
    this.papers.count = n;
    this.papers.instanceMatrix.needsUpdate = true;
    this.lights.geometry.setDrawRange(0, n);
    p.needsUpdate = c.needsUpdate = true;
  }
}
