/* The numbers that the lanterns write in the sky: the last minute, and then the year. Each digit is drawn in one go, and
   the lanterns share out the line, so there are never two in the same spot */

/* Lines of each digit, from corner to corner: `x` from 0 to 0.62 and `y` from 0, below, to 1 */
const arc = (cx, cy, rx, ry, from, to, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
const PI = Math.PI;
const DIGITS = {
  0: arc(0.31, 0.5, 0.3, 0.5, PI / 2, PI * 2.5, 26),
  1: [
    [0.1, 0.78],
    [0.36, 1],
    [0.36, 0],
  ],
  2: [...arc(0.31, 0.71, 0.28, 0.29, PI, -0.45), [0, 0], [0.62, 0]],
  3: [...arc(0.29, 0.75, 0.27, 0.25, PI * 0.85, -PI * 0.42), ...arc(0.29, 0.27, 0.32, 0.27, PI * 0.42, -PI * 0.88)],
  4: [
    [0.46, 0],
    [0.46, 1],
    [0, 0.3],
    [0.64, 0.3],
  ],
  5: [[0.56, 1], [0.09, 1], [0.05, 0.56], ...arc(0.29, 0.31, 0.32, 0.31, PI * 0.72, -PI * 0.86)],
  6: [[0.5, 1], ...arc(0.31, 0.3, 0.3, 0.3, PI * 0.86, PI * 2.86, 20)],
  7: [
    [0, 1],
    [0.62, 1],
    [0.2, 0],
  ],
  8: [...arc(0.31, 0.75, 0.24, 0.24, -PI / 2, PI * 1.5, 18), ...arc(0.31, 0.26, 0.3, 0.26, PI / 2, -PI * 1.5, 20)],
  9: [[0.14, 0], ...arc(0.31, 0.7, 0.3, 0.3, -PI * 0.14, PI * 1.86, 20)],
};
const long = (line) =>
  line.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);
const LENGTHS = Object.fromEntries(Object.entries(DIGITS).map(([k, line]) => [k, long(line)]));

/* `n` spots for `text`, as [x, y, ...], in the middle of the line and one unit tall */
export function spotsOf(text, n) {
  const out = new Float32Array(n * 2),
    wide = text.length * 0.62 + (text.length - 1) * 0.24;
  let done = 0;
  for (const [k, d] of [...text].entries()) {
    const line = DIGITS[d],
      left = text.length - k,
      mine = Math.round((n - done) / left), // the same for each one, so a digit that stays doesn't move
      closed = d === "0",
      step = LENGTHS[d] / (closed ? mine : Math.max(1, mine - 1));
    let i = 1,
      past = 0;
    for (let j = 0; j < mine; j++) {
      const want = Math.min(LENGTHS[d] - 1e-6, j * step);
      let piece = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
      while (past + piece < want && i < line.length - 1) {
        past += piece;
        i++;
        piece = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
      }
      const e = piece ? (want - past) / piece : 0;
      out[(done + j) * 2] = k * 0.86 - wide / 2 + line[i - 1][0] + (line[i][0] - line[i - 1][0]) * e;
      out[(done + j) * 2 + 1] = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * e - 0.5;
    }
    done += mine;
  }
  return out;
}
