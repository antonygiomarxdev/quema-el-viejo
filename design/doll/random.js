/* Chance that repeats. With the same seed, every phone sees the same sparks in the same place */
let roll = Math.random;

/* A number from 0 to 1. Outside `seeded` it is pure chance */
export const random = () => roll();
/* A seed for later, taken from the current chance */
export const nextSeed = () => Math.floor(random() * 2 ** 32);
/* Runs `f` with the chance of `seed`, which can be a number or any text */
export function seeded(seed, f) {
  const before = roll;
  let a = typeof seed === "number" ? seed >>> 0 : hash(String(seed));
  roll = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  try {
    return f();
  } finally {
    roll = before;
  }
}
const hash = (text) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
};
