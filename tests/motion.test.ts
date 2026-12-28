import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("document", { createElement: () => ({ getContext: () => null }) });
const { Motion, ANSWERS, GESTURES, HABITS } = await import("../design/doll/motion.js");
const THREE = await import("three");

const group = () => new THREE.Group();
/** The groups the motion moves, without anything to draw. */
function makeDoll() {
  const eyes = group().add(group(), group());
  const hat = group();
  hat.userData.y = 0.97;
  const side = () => ({ "-1": [group()], 1: [group()] });
  return {
    ...{ body: group(), torso: group(), head: group(), beard: group(), sign: group(), hat, eyes: eyes.children },
    limbs: { sleeve: side(), glove: side(), shoe: side() },
  };
}
type Doll = ReturnType<typeof makeDoll>;
const run = (motion: InstanceType<typeof Motion>, doll: Doll, seconds: number, each = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    motion.step(doll, 1 / 60, 0, false);
    each();
  }
};
const heights = (doll: Doll) => doll.eyes.map((eye) => eye.scale.y);

describe("how he moves", () => {
  it("never stays still, not even with nobody touching him", () => {
    const motion = new Motion(false);
    const doll = makeDoll();
    const seen: number[] = [];
    run(motion, doll, 3, () => seen.push(doll.torso.scale.y));
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.01);
  });

  it("gives a different answer to each tap", () => {
    const motion = new Motion(false);
    const given = ANSWERS.map(() => {
      motion.answer();
      return motion.last;
    });
    expect(new Set(given).size).toBe(ANSWERS.length);
  });

  it("has nothing to lift or show without a hat and a sign", () => {
    const motion = new Motion(false);
    motion.has = { hat: false, show: false };
    for (let i = 0; i < 12; i++) {
      motion.answer();
      expect(["hat", "show"]).not.toContain(motion.last);
    }
  });

  it("only blinks for an instant when he is tapped", () => {
    for (const name of ANSWERS) {
      const motion = new Motion(false);
      const doll = makeDoll();
      motion.do(name);
      let closed = 0;
      let longest = 0;
      run(motion, doll, GESTURES[name as keyof typeof GESTURES].long, () => {
        closed = Math.min(...heights(doll)) < 0.35 ? closed + 1 : 0;
        longest = Math.max(longest, closed);
      });
      expect(longest / 60, name).toBeLessThan(0.25);
    }
  });

  it("goes back to his place after each gesture", () => {
    for (const name of new Set([...ANSWERS, ...HABITS])) {
      const motion = new Motion(false);
      const doll = makeDoll();
      motion.do(name);
      motion.wait = 99;
      run(motion, doll, GESTURES[name as keyof typeof GESTURES].long + 1.5, () => {
        motion.wait = 99;
      });
      for (const arm of [...doll.limbs.sleeve[1], ...doll.limbs.sleeve["-1"]])
        expect(arm.position.length(), name).toBeLessThan(0.02);
      expect(Math.abs(doll.body.position.y), name).toBeLessThan(0.01);
    }
  });

  it("doesn't jump when the phone asks for less motion", () => {
    const motion = new Motion(true);
    const doll = makeDoll();
    let highest = 0;
    for (let i = 0; i < 6; i++) {
      motion.answer();
      run(motion, doll, 2, () => {
        highest = Math.max(highest, doll.body.position.y);
      });
    }
    expect(highest).toBeLessThan(0.03);
  });
});
