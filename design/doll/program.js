/* The program of the burn: what happens at each second after midnight. It draws nothing, so the 3D, the captions on the
   page and the tests all read the same times. With the same gunpowder it is the same on every phone.
   All the times are in seconds, and 0 is midnight */

/* The fire goes up to him while the whole neighborhood goes off. It is also the time phones have to get the messages */
export const OPENING = 5;
/* Everybody's gunpowder fits in here, no matter how much there is */
export const POWDER_TIME = 44;
/* He swells, light comes out of his seams, and then nothing is heard */
export const SWELL = 1.8;
export const SILENCE = 1.4;
/* From the blast to dawn, while the sky answers and writes the new year, and from dawn to the ashes */
export const SKY = 11;
export const DAWN = 5;
/* The last minute, before midnight: the fuse is already burning */
export const FUSE = 60;

/* The least time a turn lasts: enough to read who it is from, and longer with a message */
const NAME = 2.2;
const MESSAGE = 3.4;
/* When there is too much for one by one, it goes off in this many volleys */
const VOLLEYS = 12;

/* `gifts` is the gunpowder in the order it was added: [{ type, message }]. A message that is still sealed is null, and
   without one there is no field: that is known before midnight, so nobody's times change when the messages open.
   `powder` is POWDER, for the weight and the length of each one.
   Returns `turns`, from the smallest to the biggest: [{ at, long, gifts }], where `gifts` are positions in the list */
export function programOf(gifts, powder) {
  const known = (i) => powder[gifts[i].type] ?? Object.values(powder)[0],
    order = gifts.map((_, i) => i).sort((a, b) => known(a).weight - known(b).weight || a - b),
    lasts = (i) => Math.max(known(i).long + 0.4, gifts[i].message === undefined ? NAME : MESSAGE),
    alone = order.reduce((sum, i) => sum + lasts(i), 0);
  /** @type {{ at: number, long: number, gifts: number[] }[]} */
  let turns;
  if (alone <= POWDER_TIME) {
    let at = OPENING;
    turns = order.map((i) => {
      const turn = { at, long: lasts(i), gifts: [i] };
      at += turn.long;
      return turn;
    });
  } else {
    const n = Math.min(VOLLEYS, order.length),
      long = POWDER_TIME / n;
    turns = Array.from({ length: n }, (_, k) => ({
      at: OPENING + k * long,
      long,
      gifts: order.slice(Math.round((k * order.length) / n), Math.round(((k + 1) * order.length) / n)),
    }));
  }
  const last = turns.at(-1),
    swell = last ? last.at + last.long : OPENING,
    silence = swell + SWELL,
    boom = silence + SILENCE,
    dawn = boom + SKY;
  return { turns, swell, silence, boom, dawn, end: dawn + DAWN };
}

/* The turn that is on at that second, or undefined */
export const turnAt = ({ turns }, second) => turns.findLast(({ at, long }) => second >= at && second < at + long);
